import {
  addDoc,
  collection,
  doc,
  deleteDoc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";

// Query history is deliberately stored independently of supplier master records.
// Deleting or editing a supplier therefore cannot remove historical enquiries.
const QUERY_HISTORY_COLLECTION = "hotelSupplierQueries";

function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value)
      .filter(([, item]) => item !== undefined)
      .map(([key, item]) => [key, clean(item)]));
  }
  return value;
}

export async function createHotelSupplierQueryHistory({
  queryType,
  queryDraft,
  requirements,
  composition = null,
  supplierSnapshots = [],
  createdBy = null,
} = {}) {
  if (!["INDIVIDUAL", "COMMON"].includes(queryType)) {
    throw new Error("Query type must be INDIVIDUAL or COMMON.");
  }
  if (!queryDraft || typeof queryDraft !== "object") {
    throw new Error("Query details are required to save history.");
  }
  const now = new Date().toISOString();
  const payload = clean({
    queryType,
    queryDraft,
    requirements: requirements || {},
    ...(composition ? { composition } : {}),
    supplierSnapshots: supplierSnapshots.map((supplier) => ({
      supplierDocId: supplier.supplierDocId || supplier.id || null,
      supplierId: supplier.supplierId || null,
      companyName: supplier.companyName || "Unnamed supplier",
      contactPerson: supplier.contactPerson || "",
      mobile: supplier.mobile || "",
      whatsapp: supplier.whatsapp || "",
      email: supplier.email || "",
      matchedServices: supplier.matchedServices || [],
      generatedMessage: supplier.generatedMessage || "",
      communications: [],
    })),
    createdBy,
    createdAt: now,
    createdAtServer: serverTimestamp(),
    updatedAt: now,
  });
  const ref = await addDoc(collection(db, QUERY_HISTORY_COLLECTION), payload);
  return { id: ref.id, ...payload };
}

export async function getHotelSupplierQueryHistory() {
  const historyQuery = query(
    collection(db, QUERY_HISTORY_COLLECTION),
    orderBy("createdAt", "desc"),
  );
  const snapshot = await getDocs(historyQuery);
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function updateHotelSupplierQueryHistory(queryId, updates = {}) {
  if (!queryId) throw new Error("Query history ID is required.");
  const safeUpdates = clean({ ...updates, updatedAt: new Date().toISOString() });
  delete safeUpdates.id;
  delete safeUpdates.queryType;
  delete safeUpdates.createdAt;
  delete safeUpdates.createdAtServer;
  delete safeUpdates.createdBy;
  await updateDoc(doc(db, QUERY_HISTORY_COLLECTION, queryId), safeUpdates);
}

export async function deleteHotelSupplierQueryHistory(queryId) {
  if (!queryId) throw new Error("Query history ID is required.");
  await deleteDoc(doc(db, QUERY_HISTORY_COLLECTION, queryId));
}

export async function appendHotelSupplierQueryCommunication(queryId, supplierDocId, communication) {
  if (!queryId || !supplierDocId) throw new Error("Query and supplier references are required.");
  if (!communication || !["WHATSAPP", "EMAIL"].includes(communication.channel)) {
    throw new Error("A valid communication channel is required.");
  }
  const records = await getHotelSupplierQueryHistory();
  const record = records.find((item) => item.id === queryId);
  if (!record) throw new Error("Query history record was not found.");
  const suppliers = [...(record.supplierSnapshots || [])];
  const index = suppliers.findIndex((item) => item.supplierDocId === supplierDocId);
  if (index < 0) throw new Error("Supplier is not part of this query history record.");
  const target = { ...suppliers[index] };
  target.communications = [...(target.communications || []), {
    channel: communication.channel,
    status: communication.status || "PREPARED",
    message: communication.message || target.generatedMessage || "",
    actedBy: communication.actedBy || null,
    actedAt: new Date().toISOString(),
  }];
  suppliers[index] = target;
  await updateHotelSupplierQueryHistory(queryId, { supplierSnapshots: suppliers });
  return target;
}

export async function markHotelSupplierCommunicationSent(queryId, supplierDocId, communicationIndex, actedBy = null) {
  if (!queryId || !supplierDocId || !Number.isInteger(communicationIndex)) {
    throw new Error("Query, supplier and communication references are required.");
  }
  const records = await getHotelSupplierQueryHistory();
  const record = records.find((item) => item.id === queryId);
  if (!record) throw new Error("Query history record was not found.");
  const suppliers = [...(record.supplierSnapshots || [])];
  const supplierIndex = suppliers.findIndex((item) => item.supplierDocId === supplierDocId);
  if (supplierIndex < 0) throw new Error("Supplier is not part of this query history record.");
  const supplier = { ...suppliers[supplierIndex] };
  const communications = [...(supplier.communications || [])];
  if (!communications[communicationIndex]) throw new Error("Communication record was not found.");
  communications[communicationIndex] = {
    ...communications[communicationIndex],
    status: "SENT",
    markedSentAt: new Date().toISOString(),
    markedSentBy: actedBy,
  };
  supplier.communications = communications;
  suppliers[supplierIndex] = supplier;
  await updateHotelSupplierQueryHistory(queryId, { supplierSnapshots: suppliers });
  return supplier;
}
