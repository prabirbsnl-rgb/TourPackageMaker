import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";

const HOTEL_SUPPLIERS = "hotelSuppliers";
const SUPPLIER_MASTER = "suppliers";
const LINK_COLLECTION = "hotelSupplierDmcLinks";
const HOTEL_HISTORY = "hotelSupplierChangeHistory";

function auditRef() {
  return doc(collection(db, HOTEL_HISTORY));
}

function linkDocumentId(hotelSupplierDocId, supplierMasterDocId) {
  return `${hotelSupplierDocId}__${supplierMasterDocId}`;
}

function hasDmcCategory(supplier) {
  return Array.isArray(supplier?.categories)
    && supplier.categories.some((category) =>
      String(category || "").trim().toLocaleLowerCase() === "dmc"
    );
}

/**
 * Returns active individual Supplier Master records eligible for linking.
 * Any record whose categories include DMC is excluded, even if it also
 * contains Transport, Activities, or Other.
 */
export async function getEligibleSupplierMasterRecords() {
  const snapshot = await getDocs(collection(db, SUPPLIER_MASTER));
  return snapshot.docs
    .map((item) => ({ ...item.data(), id: item.id }))
    .filter((supplier) =>
      supplier.isActive !== false
      && Array.isArray(supplier.categories)
      && supplier.categories.length > 0
      && !hasDmcCategory(supplier)
    )
    .sort((a, b) =>
      String(a.companyName || "").localeCompare(String(b.companyName || ""))
    );
}

/** Return active and inactive mappings for one Hotel Supplier. */
export async function getHotelSupplierSupplierMasterLinks(hotelSupplierDocId) {
  if (!hotelSupplierDocId) throw new Error("Hotel Supplier document ID is required.");
  const q = query(
    collection(db, LINK_COLLECTION),
    where("hotelSupplierDocId", "==", hotelSupplierDocId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
}

/** Return currently linked, existing and eligible Supplier Master records. */
export async function getLinkedSupplierMasterRecords(hotelSupplierDocId) {
  const links = await getHotelSupplierSupplierMasterLinks(hotelSupplierDocId);
  const activeLinks = links.filter((item) => item.isActive !== false);
  const results = await Promise.all(activeLinks.map(async (link) => {
    const ref = doc(db, SUPPLIER_MASTER, link.supplierMasterDocId);
    const snapshot = await getDoc(ref);
    if (!snapshot.exists()) return { ...link, missingSupplierMasterRecord: true };
    const supplier = { ...snapshot.data(), id: snapshot.id, linkId: link.id };
    return hasDmcCategory(supplier)
      ? { ...supplier, ineligibleSupplierMasterRecord: true }
      : supplier;
  }));
  return results;
}

/**
 * Link one Hotel Supplier to one eligible individual Supplier Master record.
 * Any supplier with DMC in its categories is rejected, even if it also has
 * Transport, Activities, or Other. Neither master record is modified.
 */
export async function linkHotelSupplierToSupplierMaster({
  hotelSupplierDocId,
  supplierMasterDocId,
  linkedBy = null,
} = {}) {
  if (!hotelSupplierDocId || !supplierMasterDocId) {
    throw new Error("Select both a Hotel Supplier and a Supplier Master record.");
  }

  const hotelRef = doc(db, HOTEL_SUPPLIERS, hotelSupplierDocId);
  const supplierRef = doc(db, SUPPLIER_MASTER, supplierMasterDocId);
  const linkId = linkDocumentId(hotelSupplierDocId, supplierMasterDocId);
  const linkRef = doc(db, LINK_COLLECTION, linkId);
  const audit = auditRef();

  return runTransaction(db, async (tx) => {
    const [hotelSnapshot, supplierSnapshot, linkSnapshot] = await Promise.all([
      tx.get(hotelRef),
      tx.get(supplierRef),
      tx.get(linkRef),
    ]);

    if (!hotelSnapshot.exists()) throw new Error("Hotel Supplier record was not found.");
    if (!supplierSnapshot.exists()) throw new Error("Supplier Master record was not found.");

    const hotel = hotelSnapshot.data();
    const supplier = supplierSnapshot.data();

    if (hotel.isActive === false) throw new Error("Activate the Hotel Supplier before linking.");
    if (supplier.isActive === false) throw new Error("The selected Supplier Master record is inactive.");
    if (!Array.isArray(supplier.categories) || supplier.categories.length === 0) {
      throw new Error("The selected Supplier Master record has no registered categories.");
    }
    if (hasDmcCategory(supplier)) {
      throw new Error("DMC-category suppliers cannot be linked to Hotel Suppliers. Select an individual non-DMC Supplier Master record.");
    }

    if (linkSnapshot.exists() && linkSnapshot.data().isActive !== false) {
      throw new Error("These two supplier records are already linked.");
    }

    const now = new Date().toISOString();
    const mapping = {
      hotelSupplierDocId,
      hotelSupplierId: hotel.supplierId || null,
      hotelSupplierName: hotel.companyName || null,
      supplierMasterDocId,
      supplierMasterId: supplier.supplierId || null,
      supplierMasterName: supplier.companyName || null,
      supplierMasterCategories: supplier.categories,
      isActive: true,
      linkedBy: linkedBy || null,
      linkedAt: linkSnapshot.exists() ? (linkSnapshot.data().linkedAt || now) : now,
      updatedBy: linkedBy || null,
      updatedAt: now,
    };

    tx.set(linkRef, mapping);
    tx.set(audit, {
      action: "LINK_SUPPLIER_MASTER_RECORD",
      supplierDocId: hotelSupplierDocId,
      supplierId: hotel.supplierId || null,
      companyName: hotel.companyName || null,
      linkedSupplierMasterDocId: supplierMasterDocId,
      linkedSupplierMasterId: supplier.supplierId || null,
      linkedSupplierMasterName: supplier.companyName || null,
      linkedSupplierMasterCategories: supplier.categories,
      changedBy: linkedBy || null,
      changedAt: serverTimestamp(),
    });

    return { ...mapping, id: linkId };
  });
}

/** Soft-unlink only; never deletes either supplier master record. */
export async function unlinkHotelSupplierFromSupplierMaster(linkId, unlinkedBy = null) {
  if (!linkId) throw new Error("Supplier link ID is required.");

  const linkRef = doc(db, LINK_COLLECTION, linkId);
  const audit = auditRef();

  return runTransaction(db, async (tx) => {
    const linkSnapshot = await tx.get(linkRef);
    if (!linkSnapshot.exists()) throw new Error("Supplier link was not found.");

    const previous = linkSnapshot.data();
    if (previous.isActive === false) return { success: true, alreadyUnlinked: true };

    const now = new Date().toISOString();
    tx.update(linkRef, {
      isActive: false,
      unlinkedBy: unlinkedBy || null,
      unlinkedAt: now,
      updatedBy: unlinkedBy || null,
      updatedAt: now,
    });

    tx.set(audit, {
      action: "UNLINK_SUPPLIER_MASTER_RECORD",
      supplierDocId: previous.hotelSupplierDocId,
      supplierId: previous.hotelSupplierId || null,
      companyName: previous.hotelSupplierName || null,
      unlinkedSupplierMasterDocId: previous.supplierMasterDocId,
      unlinkedSupplierMasterId: previous.supplierMasterId || null,
      unlinkedSupplierMasterName: previous.supplierMasterName || null,
      previousLinkSnapshot: previous,
      changedBy: unlinkedBy || null,
      changedAt: serverTimestamp(),
    });

    return { success: true };
  });
}
