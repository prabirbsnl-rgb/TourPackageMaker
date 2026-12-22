



import {
    collection,
    doc,
    getDocs,
    getDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    query,
    where,
    serverTimestamp,
    runTransaction
} from "firebase/firestore";

import { db, auth } from "../firebase";
import { appendLeadLifecycleEvent } from "./leadStorage";

const SERVICE_RECORDS_COLLECTION =
    "clientServiceRecords";

const SERVICE_RECORD_COUNTER =
    "serviceRecordId";

const SERVICE_RECORD_ID_PREFIX =
    "ORB-SR-";


/*
=====================================================
SERVICE RECORD ID
=====================================================
*/

async function generateServiceRecordId() {

    const counterRef = doc(
        db,
        "counters",
        SERVICE_RECORD_COUNTER
    );

    const nextNumber = await runTransaction(
        db,
        async (transaction) => {

            const counterSnapshot =
                await transaction.get(counterRef);

            const currentNumber =
                Number(
                    counterSnapshot.data()
                        ?.currentNumber || 0
                );

            const nextNumber =
                currentNumber + 1;

            transaction.set(
                counterRef,
                {
                    currentNumber: nextNumber,
                    updatedAt: serverTimestamp()
                },
                {
                    merge: true
                }
            );

            return nextNumber;
        }
    );

    return (
        SERVICE_RECORD_ID_PREFIX +
        String(nextNumber).padStart(4, "0")
    );
}


/*
=====================================================
SORT SERVICE RECORDS
=====================================================
*/

function sortServiceRecords(records) {

    return records.sort((a, b) => {

        const aTime =
            a.createdAt?.toMillis?.() || 0;

        const bTime =
            b.createdAt?.toMillis?.() || 0;

        return bTime - aTime;
    });
}


function isCompletedStatus(value) {
    return ["completed", "service completed", "tour completed"].includes(
        String(value || "").trim().toLowerCase()
    );
}

function currentServiceActor() {
    return {
        actorUid: auth?.currentUser?.uid || "",
        actorName: auth?.currentUser?.displayName || auth?.currentUser?.email || "Staff member"
    };
}

async function appendLinkedLeadCompletionEvent(record, completionAt, actor) {
    let leadDocId = record?.leadDocId || "";
    if (!leadDocId && record?.leadId) {
        const leadsQuery = query(collection(db, "leads"), where("leadId", "==", record.leadId));
        const leadsSnapshot = await getDocs(leadsQuery);
        leadDocId = leadsSnapshot.docs[0]?.id || "";
    }
    if (!leadDocId) return;
    await appendLeadLifecycleEvent(leadDocId, {
        eventType: "service_completed",
        title: "Service Completed",
        details: `Service record ${record.serviceRecordId || record.id || ""} marked as completed.`,
        quotationNo: record.quotationNo || "",
        newValue: record.serviceRecordId || record.id || "Completed",
        occurredAt: completionAt,
        ...actor
    });
}

/*
=====================================================
CREATE SERVICE RECORD
=====================================================
*/

export async function createServiceRecord(
    recordData
) {

    if (!recordData.clientId) {
        throw new Error(
            "Client ID is required."
        );
    }

    if (!recordData.clientDocId) {
        throw new Error(
            "Client document ID is required."
        );
    }

    if (!recordData.serviceType) {
        throw new Error(
            "Service type is required."
        );
    }

    const serviceRecordId =
        await generateServiceRecordId();

    const createdAtISO = new Date().toISOString();
    const actor = currentServiceActor();
    const startsCompleted = [recordData.status, recordData.serviceStatus, recordData.bookingStatus,
        recordData.tourStatus, recordData.completionStatus].some(isCompletedStatus);
    const record = {
        ...recordData,
        serviceRecordId,
        ...(startsCompleted ? {
            completedAtISO: recordData.completedAtISO || createdAtISO,
            serviceCompletedAtISO: recordData.serviceCompletedAtISO || createdAtISO,
            completedByUid: recordData.completedByUid || actor.actorUid,
            completedByName: recordData.completedByName || actor.actorName
        } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
    };

    const docRef = await addDoc(
        collection(
            db,
            SERVICE_RECORDS_COLLECTION
        ),
        record
    );

    const savedRecord = {
        ...record,
        id: docRef.id,
        serviceRecordId
    };
    if (startsCompleted) {
        await appendLinkedLeadCompletionEvent(savedRecord, record.completedAtISO || createdAtISO, {
            actorUid: record.completedByUid || actor.actorUid,
            actorName: record.completedByName || actor.actorName
        });
    }
    return savedRecord;
}


/*
=====================================================
GET ALL SERVICE RECORDS
=====================================================
*/

export async function getAllServiceRecords() {

    const snapshot = await getDocs(
        collection(
            db,
            SERVICE_RECORDS_COLLECTION
        )
    );

    const records = snapshot.docs.map(
        docSnap => ({
            ...docSnap.data(),
            id: docSnap.id
        })
    );

    return sortServiceRecords(records);
}


/*
=====================================================
GET SERVICE RECORDS BY CLIENT
=====================================================
*/

export async function getServiceRecordsByClient(
    clientId
) {

    if (!clientId) {
        return [];
    }

    const recordsQuery = query(
        collection(
            db,
            SERVICE_RECORDS_COLLECTION
        ),
        where("clientId", "==", clientId)
    );

    const snapshot = await getDocs(
        recordsQuery
    );

    const records = snapshot.docs.map(
        docSnap => ({
            ...docSnap.data(),
            id: docSnap.id
        })
    );

    return sortServiceRecords(records);
}


/*
=====================================================
GET SERVICE RECORDS BY TYPE
=====================================================
*/

export async function getServiceRecordsByType(
    serviceType
) {

    if (!serviceType) {
        return [];
    }

    const recordsQuery = query(
        collection(
            db,
            SERVICE_RECORDS_COLLECTION
        ),
        where("serviceType", "==", serviceType)
    );

    const snapshot = await getDocs(
        recordsQuery
    );

    const records = snapshot.docs.map(
        docSnap => ({
            ...docSnap.data(),
            id: docSnap.id
        })
    );

    return sortServiceRecords(records);
}


/*
=====================================================
UPDATE SERVICE RECORD
=====================================================
*/

export async function updateServiceRecord(
    firestoreId,
    updates
) {

    if (!firestoreId) {
        throw new Error(
            "Service record document ID is required."
        );
    }

    // Keep the original customer and record identity.
    const {
    id,
    serviceRecordId,
    clientId,
    clientDocId,
    serviceType,
    createdAt,
    createdBy,
    ...safeUpdates
} = updates;

    const recordRef = doc(
        db,
        SERVICE_RECORDS_COLLECTION,
        firestoreId
    );

    const existingSnapshot = await getDoc(recordRef);
    if (!existingSnapshot.exists()) {
        throw new Error("Service record not found.");
    }
    const existingRecord = { id: existingSnapshot.id, ...existingSnapshot.data() };
    const statusKeys = ["status", "serviceStatus", "bookingStatus", "tourStatus", "completionStatus"];
    const wasCompleted = statusKeys.some(key => isCompletedStatus(existingRecord[key]));
    const isNowCompleted = statusKeys.some(key => isCompletedStatus(safeUpdates[key] ?? existingRecord[key]));
    const completionTransition = !wasCompleted && isNowCompleted;
    const completionAtISO = completionTransition ? new Date().toISOString() :
        (existingRecord.completedAtISO || existingRecord.serviceCompletedAtISO || existingRecord.completedAt || "");
    const actor = currentServiceActor();
    const completionFields = completionTransition ? {
        completedAtISO: completionAtISO,
        serviceCompletedAtISO: completionAtISO,
        completedByUid: safeUpdates.completedByUid || actor.actorUid,
        completedByName: safeUpdates.completedByName || actor.actorName
    } : {};

    await updateDoc(recordRef, {
        ...safeUpdates,
        ...completionFields,
        updatedAt: serverTimestamp()
    });

    if (completionTransition) {
        await appendLinkedLeadCompletionEvent(
            { ...existingRecord, ...safeUpdates, ...completionFields },
            completionAtISO,
            { actorUid: completionFields.completedByUid, actorName: completionFields.completedByName }
        );
    }
}


/*
=====================================================
DELETE SERVICE RECORD
=====================================================
*/

export async function deleteServiceRecord(
    firestoreId
) {

    if (!firestoreId) {
        throw new Error(
            "Service record document ID is required."
        );
    }

    const recordRef = doc(
        db,
        SERVICE_RECORDS_COLLECTION,
        firestoreId
    );

    await deleteDoc(recordRef);
}
