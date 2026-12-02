import {
  addDoc,
  collection,
  doc,
  deleteDoc,
  getDocs,
  query,
  updateDoc,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";

const SUPPLIER_REPLY_COLLECTION = "hotelSupplierReplies";

function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value)
      .filter(([, item]) => item !== undefined)
      .map(([key, item]) => [key, clean(item)]));
  }
  return value;
}

// Supplier replies are stored independently from the original enquiry history.
// Each record retains query and supplier references; editing a reply never
// changes the original query, its communication log, or its revision history.
export async function createHotelSupplierReply(payload = {}) {
  if (!payload.queryId) throw new Error("Original supplier query reference is required.");
  if (!payload.supplierDocId && !payload.supplierId && !payload.supplierName) {
    throw new Error("Supplier reference is required.");
  }
  const now = new Date().toISOString();
  const safePayload = {
    ...clean({
      queryId: payload.queryId,
      queryType: payload.queryType || "",
      supplierDocId: payload.supplierDocId || "",
      supplierId: payload.supplierId || "",
      supplierName: payload.supplierName || "",
      details: payload.details || {},
      createdBy: payload.createdBy || null,
      createdAt: now,
      updatedAt: now,
    }),
    createdAtServer: serverTimestamp(),
  };
  const ref = await addDoc(collection(db, SUPPLIER_REPLY_COLLECTION), safePayload);
  return { id: ref.id, ...safePayload };
}

// Fetch reply counts for a set of Query History records in one Firestore read.
// This lets Query History show the correct button/count before a workspace is opened.
export async function getHotelSupplierReplyCounts(queryIds = []) {
  const requestedIds = new Set((Array.isArray(queryIds) ? queryIds : []).filter(Boolean));
  if (!requestedIds.size) return {};

  const snapshot = await getDocs(collection(db, SUPPLIER_REPLY_COLLECTION));
  const counts = {};
  requestedIds.forEach((queryId) => { counts[queryId] = 0; });
  snapshot.docs.forEach((item) => {
    const queryId = item.data()?.queryId;
    if (requestedIds.has(queryId)) counts[queryId] += 1;
  });
  return counts;
}

export async function getHotelSupplierReplies(queryId) {
  if (!queryId) throw new Error("Original supplier query reference is required.");
  const snapshot = await getDocs(query(
    collection(db, SUPPLIER_REPLY_COLLECTION),
    where("queryId", "==", queryId),
  ));
  return snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
}

export async function updateHotelSupplierReply(replyId, updates = {}) {
  if (!replyId) throw new Error("Supplier reply record ID is required.");
  const safeUpdates = {
    ...clean({
      details: updates.details || {},
      updatedAt: new Date().toISOString(),
    }),
    updatedAtServer: serverTimestamp(),
  };
  // Query/supplier identity and original creation metadata are immutable.
  await updateDoc(doc(db, SUPPLIER_REPLY_COLLECTION, replyId), safeUpdates);
}


// Permanent deletion is exposed to the UI for Admin users only.
// Firestore security rules remain the authoritative permission check.
export async function deleteHotelSupplierReply(replyId) {
  if (!replyId) throw new Error("Supplier reply record ID is required.");
  await deleteDoc(doc(db, SUPPLIER_REPLY_COLLECTION, replyId));
}
