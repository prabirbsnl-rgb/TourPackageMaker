import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  where,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";

const SUPPLIERS = "hotelSuppliers";
const HISTORY = "hotelSupplierChangeHistory";
const LINKS = "hotelSupplierPropertyLinks";
const COUNTERS = "systemCounters";
const COUNTER_ID = "hotelSupplierId";
const ID_PREFIX = "ORB-HSUP-";
const formatSupplierId = (n) => `${ID_PREFIX}${String(n).padStart(4, "0")}`;

function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, clean(v)])
    );
  }
  return value;
}

function historyRef() {
  return doc(collection(db, HISTORY));
}

/** Initialize the independent Hotel Supplier ID counter once. */
export async function initializeHotelSupplierIdCounter() {
  const snapshot = await getDocs(collection(db, SUPPLIERS));
  let highest = 0;
  snapshot.forEach((item) => {
    const id = item.data().supplierId || "";
    if (id.startsWith(ID_PREFIX)) {
      const n = Number.parseInt(id.slice(ID_PREFIX.length), 10);
      if (Number.isInteger(n) && n > highest) highest = n;
    }
  });

  const counter = doc(db, COUNTERS, COUNTER_ID);
  return runTransaction(db, async (tx) => {
    const current = await tx.get(counter);
    if (current.exists()) {
      return { success: true, alreadyInitialized: true, lastNumber: current.data().lastNumber };
    }
    const now = new Date().toISOString();
    tx.set(counter, { lastNumber: highest, createdAt: now, updatedAt: now });
    return { success: true, alreadyInitialized: false, lastNumber: highest };
  });
}

export async function getHotelSuppliers() {
  const q = query(collection(db, SUPPLIERS), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
}

export async function getHotelSupplierChangeHistory() {
  const q = query(collection(db, HISTORY), orderBy("changedAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
}

export async function createHotelSupplier(supplierData, createdBy = null) {
  if (!supplierData || typeof supplierData !== "object") throw new Error("Hotel Supplier details are required.");
  const companyName = String(supplierData.companyName || "").trim();
  const supplierType = String(supplierData.supplierType || "").trim();
  if (!companyName) throw new Error("Company Name is required.");
  if (!supplierType) throw new Error("Supplier Type is required.");

  const supplier = doc(collection(db, SUPPLIERS));
  const counter = doc(db, COUNTERS, COUNTER_ID);
  const audit = historyRef();

  return runTransaction(db, async (tx) => {
    const counterSnapshot = await tx.get(counter);
    if (!counterSnapshot.exists()) throw new Error("HOTEL_SUPPLIER_ID_COUNTER_NOT_INITIALIZED");
    const next = (Number(counterSnapshot.data().lastNumber) || 0) + 1;
    const supplierId = formatSupplierId(next);
    const now = new Date().toISOString();
    const data = {
      ...clean(supplierData), companyName, supplierType, supplierId,
      // Internal relationship revision; never supplied by the form.
      linkRevision: 0,
      isActive: true, createdAt: now, updatedAt: now,
      createdBy: createdBy || null, updatedBy: createdBy || null,
    };
    tx.update(counter, { lastNumber: next, updatedAt: now });
    tx.set(supplier, data);
    tx.set(audit, {
      action: "CREATE", supplierDocId: supplier.id, supplierId, companyName,
      changedBy: createdBy || null, changedAt: serverTimestamp(),
    });
    return { ...data, id: supplier.id };
  });
}

export async function updateHotelSupplier(firestoreId, supplierData, changedBy = null) {
  if (!firestoreId) throw new Error("Hotel Supplier document ID is required.");
  const ref = doc(db, SUPPLIERS, firestoreId);
  const audit = historyRef();

  return runTransaction(db, async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists()) throw new Error("Hotel Supplier not found.");
    const previous = snapshot.data();
    const updates = clean({ ...(supplierData || {}) });
    // linkRevision is internal concurrency metadata. Never accept it from
    // ordinary supplier form updates.
    ["id", "supplierId", "createdAt", "createdBy", "isActive", "updatedAt", "updatedBy", "linkRevision"]
      .forEach((key) => delete updates[key]);
    if (updates.companyName !== undefined && !String(updates.companyName).trim()) {
      throw new Error("Company Name cannot be empty.");
    }
    if (updates.supplierType !== undefined && !String(updates.supplierType).trim()) {
      throw new Error("Supplier Type cannot be empty.");
    }
    const changedFields = Object.keys(updates)
      .filter((key) => JSON.stringify(previous[key] ?? null) !== JSON.stringify(updates[key] ?? null))
      .map((field) => ({ field, oldValue: previous[field] ?? null, newValue: updates[field] ?? null }));
    if (!changedFields.length) return { success: true, changedFields: [] };
    const now = new Date().toISOString();
    tx.update(ref, { ...updates, updatedAt: now, updatedBy: changedBy || null });
    tx.set(audit, {
      action: "UPDATE", supplierDocId: firestoreId, supplierId: previous.supplierId || null,
      companyName: previous.companyName || null, changedFields,
      changedBy: changedBy || null, changedAt: serverTimestamp(),
    });
    return { success: true, changedFields };
  });
}

export async function setHotelSupplierActiveStatus(firestoreId, isActive, changedBy = null) {
  if (!firestoreId) throw new Error("Hotel Supplier document ID is required.");
  if (typeof isActive !== "boolean") throw new Error("A valid supplier status is required.");
  const ref = doc(db, SUPPLIERS, firestoreId);
  const audit = historyRef();
  return runTransaction(db, async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists()) throw new Error("Hotel Supplier not found.");
    const previous = snapshot.data();
    const now = new Date().toISOString();
    tx.update(ref, { isActive, updatedAt: now, updatedBy: changedBy || null });
    tx.set(audit, {
      action: isActive ? "ACTIVATE" : "DEACTIVATE", supplierDocId: firestoreId,
      supplierId: previous.supplierId || null,
      changedFields: [{ field: "isActive", oldValue: previous.isActive ?? true, newValue: isActive }],
      changedBy: changedBy || null, changedAt: serverTimestamp(),
    });
    return { success: true, isActive };
  });
}

export async function getHotelSupplierPropertyLinks(supplierDocId) {
  if (!supplierDocId) throw new Error("Hotel Supplier document ID is required.");
  const q = query(collection(db, LINKS), where("supplierDocId", "==", supplierDocId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
}

/** Create a unique many-to-many link. Commercial terms belong in relationshipData. */
export async function linkHotelSupplierToProperty({
  supplierDocId, propertyDocId, linkedBy = null, relationshipData = {},
} = {}) {
  if (!supplierDocId || !propertyDocId) throw new Error("Both Supplier and Property are required.");
  const supplierRef = doc(db, SUPPLIERS, supplierDocId);
  const propertyRef = doc(db, "hotelProperties", propertyDocId);
  const linkId = `${supplierDocId}__${propertyDocId}`;
  const linkRef = doc(db, LINKS, linkId);
  const audit = historyRef();

  return runTransaction(db, async (tx) => {
    const supplierSnapshot = await tx.get(supplierRef);
    const propertySnapshot = await tx.get(propertyRef);
    const existing = await tx.get(linkRef);
    if (!supplierSnapshot.exists()) throw new Error("Hotel Supplier not found.");
    if (!propertySnapshot.exists()) throw new Error("Hotel Property not found.");
    if (existing.exists()) throw new Error("This supplier is already linked to this property.");
    const supplier = supplierSnapshot.data();
    const property = propertySnapshot.data();
    const now = new Date().toISOString();
    const link = {
      supplierDocId, supplierId: supplier.supplierId || null,
      supplierName: supplier.companyName || null,
      propertyDocId, propertyId: property.propertyId || null,
      propertyName: property.propertyName || null,
      propertyCategoryId: property.categoryId || null,
      propertyCategoryLabel: property.categoryLabel || null,
      propertyCity: property.city || null, propertyCountry: property.country || null,
      relationshipData: clean(relationshipData), isActive: true,
      createdAt: now, updatedAt: now, linkedBy: linkedBy || null, updatedBy: linkedBy || null,
    };
    tx.set(linkRef, link);
    // Increment a supplier-side revision so permanent deletion can detect
    // links created concurrently with its pre-transaction query.
    tx.update(supplierRef, {
      linkRevision: (Number(supplier.linkRevision) || 0) + 1,
      updatedAt: now,
    });
    tx.set(audit, {
      action: "LINK_PROPERTY", supplierDocId, supplierId: supplier.supplierId || null,
      propertyDocId, propertyId: property.propertyId || null,
      propertyName: property.propertyName || null,
      changedBy: linkedBy || null, changedAt: serverTimestamp(),
    });
    return { ...link, id: linkId };
  });
}

export async function updateHotelSupplierPropertyLink(linkId, relationshipData, changedBy = null) {
  if (!linkId) throw new Error("Supplier-property link ID is required.");
  const ref = doc(db, LINKS, linkId);
  const audit = historyRef();
  return runTransaction(db, async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists()) throw new Error("Supplier-property link not found.");
    const previous = snapshot.data();
    tx.update(ref, {
      relationshipData: clean(relationshipData || {}),
      updatedAt: new Date().toISOString(), updatedBy: changedBy || null,
    });
    tx.set(audit, {
      action: "UPDATE_PROPERTY_LINK", supplierDocId: previous.supplierDocId,
      supplierId: previous.supplierId || null, propertyDocId: previous.propertyDocId,
      propertyId: previous.propertyId || null,
      changedBy: changedBy || null, changedAt: serverTimestamp(),
    });
    return { success: true };
  });
}

/** Remove only the link record; neither master record is touched. */
export async function unlinkHotelSupplierFromProperty(linkId, unlinkedBy = null) {
  if (!linkId) throw new Error("Supplier-property link ID is required.");
  const ref = doc(db, LINKS, linkId);
  const audit = historyRef();
  return runTransaction(db, async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists()) throw new Error("Supplier-property link not found.");
    const previous = snapshot.data();
    const supplierRef = previous.supplierDocId
      ? doc(db, SUPPLIERS, previous.supplierDocId)
      : null;
    const supplierSnapshot = supplierRef ? await tx.get(supplierRef) : null;
    const now = new Date().toISOString();

    tx.delete(ref);
    if (supplierSnapshot?.exists()) {
      const supplier = supplierSnapshot.data();
      tx.update(supplierRef, {
        linkRevision: (Number(supplier.linkRevision) || 0) + 1,
        updatedAt: now,
      });
    }
    tx.set(audit, {
      action: "UNLINK_PROPERTY", supplierDocId: previous.supplierDocId,
      supplierId: previous.supplierId || null, propertyDocId: previous.propertyDocId,
      propertyId: previous.propertyId || null, propertyName: previous.propertyName || null,
      deletedLinkSnapshot: previous, changedBy: unlinkedBy || null,
      changedAt: serverTimestamp(),
    });
    return { success: true };
  });
}

/**
 * Permanent deletion requires explicit confirmation and the exact Supplier ID.
 * If links exist, a second explicit confirmation is required. Property records
 * are never deleted. Firestore transactions support at most 500 writes.
 *
 * Firestore Web SDK transactions cannot query collections. We therefore query
 * links before the transaction, then transactionally read every discovered link
 * and compare a supplier-side linkRevision. Link/unlink operations increment
 * that revision, allowing concurrent relationship changes to abort deletion.
 */
export async function deleteHotelSupplier(firestoreId, deletedBy = null, confirmation = {}) {
  if (!firestoreId) throw new Error("Hotel Supplier document ID is required.");

  const supplierRef = doc(db, SUPPLIERS, firestoreId);
  const linksQuery = query(collection(db, LINKS), where("supplierDocId", "==", firestoreId));

  // Collection queries are performed outside Firestore transactions.
  const initialSupplierSnapshot = await getDoc(supplierRef);
  if (!initialSupplierSnapshot.exists()) throw new Error("Hotel Supplier not found.");
  const initialSupplier = initialSupplierSnapshot.data();
  const initialLinkRevision = Number(initialSupplier.linkRevision) || 0;
  const linksSnapshot = await getDocs(linksQuery);
  const linkRefs = linksSnapshot.docs.map((item) => item.ref);

  if (linkRefs.length > 498) {
    throw new Error("TOO_MANY_LINKED_PROPERTIES_FOR_SINGLE_DELETE");
  }

  return runTransaction(db, async (tx) => {
    // All transaction reads must finish before any writes.
    const supplierSnapshot = await tx.get(supplierRef);
    if (!supplierSnapshot.exists()) throw new Error("Hotel Supplier not found.");
    const supplier = supplierSnapshot.data();

    const currentLinkRevision = Number(supplier.linkRevision) || 0;
    if (currentLinkRevision !== initialLinkRevision) {
      throw new Error("SUPPLIER_LINKS_CHANGED_RETRY");
    }

    const currentLinkSnapshots = await Promise.all(linkRefs.map((ref) => tx.get(ref)));
    const linkedPropertySnapshots = [];
    for (let index = 0; index < currentLinkSnapshots.length; index += 1) {
      const linkSnapshot = currentLinkSnapshots[index];
      if (!linkSnapshot.exists()) {
        throw new Error("SUPPLIER_LINKS_CHANGED_RETRY");
      }
      const link = linkSnapshot.data();
      if (link.supplierDocId !== firestoreId) {
        throw new Error("SUPPLIER_LINKS_CHANGED_RETRY");
      }
      linkedPropertySnapshots.push({ linkDocId: linkSnapshot.id, ...link });
    }

    if (confirmation.confirmPermanentDelete !== true) {
      throw new Error("PERMANENT_DELETE_CONFIRMATION_REQUIRED");
    }
    if (!supplier.supplierId || confirmation.confirmationSupplierId !== supplier.supplierId) {
      throw new Error("SUPPLIER_ID_CONFIRMATION_MISMATCH");
    }
    if (linkedPropertySnapshots.length > 0 && confirmation.confirmLinkedPropertyRemoval !== true) {
      throw new Error("LINKED_PROPERTY_REMOVAL_CONFIRMATION_REQUIRED");
    }

    const audit = historyRef();
    linkRefs.forEach((ref) => tx.delete(ref));
    tx.delete(supplierRef);
    tx.set(audit, {
      action: "DELETE", supplierDocId: firestoreId,
      supplierId: supplier.supplierId || null, companyName: supplier.companyName || null,
      deletedSupplierSnapshot: supplier, deletedPropertyLinks: linkedPropertySnapshots,
      deletedLinkCount: linkedPropertySnapshots.length, changedBy: deletedBy || null,
      changedAt: serverTimestamp(),
    });
    return {
      success: true,
      supplierId: supplier.supplierId || null,
      deletedLinkCount: linkedPropertySnapshots.length,
      propertyRecordsDeleted: 0,
    };
  });
}
