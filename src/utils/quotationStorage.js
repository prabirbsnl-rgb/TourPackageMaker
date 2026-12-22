
import { db, auth } from "../firebase";

import {
    collection,
    getDocs,
    getDoc,
    doc,
    setDoc,
    deleteDoc,
    query,
    where
} from "firebase/firestore";


import { updateLead, appendLeadLifecycleEvent } from "./leadStorage";





const STORAGE_KEY = "orbitzQuotationDrafts";

const WORKING_COPY_KEY =
    "orbitzWorkingCopy";

// Resolve the Firestore Lead document ID even for older quotations that only
// retained the human-readable Lead ID. This keeps future status events linked.
async function resolveLinkedLeadDocId(draft = {}) {
    if (draft.leadDocId) return draft.leadDocId;
    if (!draft.leadId) return "";
    const leadsQuery = query(collection(db, "leads"), where("leadId", "==", draft.leadId));
    const snapshot = await getDocs(leadsQuery);
    return snapshot.docs[0]?.id || "";
}



export function getDrafts() {

    const saved =
        localStorage.getItem(STORAGE_KEY);

    return saved
        ? JSON.parse(saved)
        : [];

}

export function getLatestDraft() {

    const drafts = getDrafts();

    return drafts.length
        ? drafts[0]
        : null;

}

export async function getAllUserProfiles() {

    try {

        const snapshot =
            await getDocs(
                collection(
                    db,
                    "users"
                )
            );

        return snapshot.docs.map(
            docSnapshot => ({
                uid: docSnapshot.id,
                ...docSnapshot.data()
            })
        );

    } catch (error) {

        console.error(
            "🔥 USER PROFILES LOAD FAILED:",
            error
        );

        return null;

    }

}

export async function updateUserStatus(uid, status) {

    try {

        await setDoc(
            doc(
                db,
                "users",
                uid
            ),
            {
                status
            },
            {
                merge: true
            }
        );

        console.log(
            "🔥 USER STATUS UPDATED:",
            uid,
            status
        );

        return true;

    } catch (error) {

        console.error(
            "🔥 USER STATUS UPDATE FAILED:",
            error
        );

        return false;

    }

}


export async function getUserProfile(uid) {

    try {

        const userRef =
            doc(
                db,
                "users",
                uid
            );

        const snapshot =
            await getDoc(userRef);


            



        if (!snapshot.exists()) {

            console.warn(
                "USER PROFILE NOT FOUND:",
                uid
            );

            return null;
        }

        return snapshot.data();

    } catch (error) {

        console.error(
            "🔥 USER PROFILE LOAD FAILED:",
            error
        );

        return null;
    }

}


function getDraftActor(draft = {}) {
    const actorUsername =
        draft.createdByUsername || draft.username || draft.userName ||
        draft.createdByName || draft.createdBy || "";
    return {
        actorUid: draft.createdByUid || draft.updatedByUid || draft.lastSavedByUid || "",
        actorUsername,
        actorName: actorUsername || draft.createdByEmail || draft.updatedByEmail ||
            draft.lastSavedByEmail || draft.updatedByName || draft.lastSavedByName ||
            "Original user unavailable"
    };
}

function appendRevisionEntry(history, entry) {
    const safeHistory = Array.isArray(history) ? history : [];
    return [...safeHistory, entry];
}

export async function saveDraft(draft) {
    const now = new Date().toISOString();
    let isFirstSave = false;
    let savedDraft = { ...draft };

    try {
        const draftRef = doc(db, "drafts", draft.quotationNo);
        const existingSnapshot = await getDoc(draftRef);
        isFirstSave = !existingSnapshot.exists();

        if (isFirstSave && !savedDraft.createdAtISO) {
            savedDraft.createdAtISO = now;
        }

        // Preserve the first-save timestamp on every later edit.
        const existingDraftData = existingSnapshot.exists() ? (existingSnapshot.data() || {}) : {};

        // Keep the original creator immutable when an existing Draft is edited.
        if (!isFirstSave) {
            savedDraft.createdByUid = existingDraftData.createdByUid || savedDraft.createdByUid || "";
            savedDraft.createdByEmail = existingDraftData.createdByEmail || savedDraft.createdByEmail || "";
            savedDraft.createdByUsername = existingDraftData.createdByUsername || savedDraft.createdByUsername || "";
            savedDraft.createdByName = existingDraftData.createdByName || savedDraft.createdByName || "";
        }

        if (!isFirstSave && !savedDraft.createdAtISO) {
            savedDraft.createdAtISO = existingDraftData.createdAtISO || "";
        }

        const actor = getDraftActor(savedDraft);
        const priorRevisionHistory = Array.isArray(existingDraftData.revisionHistory)
            ? existingDraftData.revisionHistory : [];
        const revisionNo = Math.max(
            Number(existingDraftData.revisionNo || 0),
            Number(savedDraft.revisionNo || 0),
            priorRevisionHistory.length
        ) + 1;
        const revisionEntry = {
            revisionNo,
            action: "draft_saved",
            type: "draft_saved",
            status: savedDraft.status || existingDraftData.status || "Draft",
            savedAtISO: now,
            timestamp: now,
            actorUid: actor.actorUid,
            actorUsername: actor.actorUsername,
            actorName: actor.actorName
        };
        savedDraft = {
            ...savedDraft,
            revisionNo,
            createdAtISO: savedDraft.createdAtISO || (isFirstSave ? now : existingDraftData.createdAtISO || ""),
            lastDraftSavedAtISO: now,
            lastSavedAtISO: now,
            updatedAtISO: now,
            revisionHistory: appendRevisionEntry(priorRevisionHistory, revisionEntry)
        };

        const drafts = getDrafts();
        const index = drafts.findIndex(
            item => item.quotationNo === savedDraft.quotationNo
        );

        if (index >= 0) drafts[index] = savedDraft;
        else drafts.unshift(savedDraft);

        localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));

        await setDoc(draftRef, {
            ...existingDraftData,
            ...savedDraft,
            revisionHistory: savedDraft.revisionHistory
        });

        // A previously Sent / Confirmed quotation becomes Draft only when
        // the edited quotation is actually saved. Reset its linked Lead once.
        // Opening the editor, saving an existing Draft, or editing another
        // quotation does not enter this branch.
        const previousQuotationStatus = String(existingDraftData.status || "").trim().toLowerCase();
        const nextQuotationStatus = String(savedDraft.status || "").trim().toLowerCase();
        const wasSentOrConfirmed =
            previousQuotationStatus === "sent" ||
            previousQuotationStatus.includes("sent to client") ||
            previousQuotationStatus === "confirmed" ||
            previousQuotationStatus === "booking confirmed";
        const isNowDraft = nextQuotationStatus === "draft";

        if (!isFirstSave && wasSentOrConfirmed && isNowDraft) {
            try {
                const linkedLeadDocId = await resolveLinkedLeadDocId({
                    ...existingDraftData,
                    ...savedDraft
                });

                if (linkedLeadDocId) {
                    const leadRef = doc(db, "leads", linkedLeadDocId);
                    const leadSnapshot = await getDoc(leadRef);
                    const linkedLead = leadSnapshot.exists() ? (leadSnapshot.data() || {}) : {};

                    const priorClientId =
                        linkedLead.clientId ||
                        existingDraftData.clientId ||
                        savedDraft.clientId ||
                        "";
                    const priorClientDocId = linkedLead.clientDocId || "";
                    const priorRelationshipType = linkedLead.clientRelationshipType || "";

                    await updateLead(linkedLeadDocId, {
                        status: "Quotation Prepared",
                        followUpStatus: "",
                        nextFollowUp: "",
                        clientId: null,
                        clientDocId: null,
                        clientRelationshipType: null,
                        ...(priorClientId ? { previouslyLinkedClientId: priorClientId } : {}),
                        ...(priorClientDocId ? { previouslyLinkedClientDocId: priorClientDocId } : {}),
                        ...(priorRelationshipType ? { previouslyLinkedClientRelationshipType: priorRelationshipType } : {}),
                        temporarilyUnlinkedFromClientAtISO: now,
                        quotationResetAtISO: now,
                        quotationResetNo: savedDraft.quotationNo
                    });

                    await appendLeadLifecycleEvent(linkedLeadDocId, {
                        eventType: "quotation_reopened_as_draft",
                        title: "Quotation Reopened – Status Reset",
                        details: `Quotation ${savedDraft.quotationNo} changed from ${existingDraftData.status} to Draft. Lead status remains at Quotation Prepared (the quotation has previously been created), follow-up was reset to its default state, and its active Client link was temporarily removed. The previous Client reference was retained for manual relinking.`,
                        previousValue: existingDraftData.status || "",
                        newValue: "Draft",
                        quotationNo: savedDraft.quotationNo,
                        actorUid: actor.actorUid,
                        actorUsername: actor.actorUsername,
                        actorName: actor.actorName,
                        occurredAt: now
                    });
                }
            } catch (leadResetError) {
                console.error(
                    "Unable to reset the linked Lead after quotation returned to Draft:",
                    leadResetError
                );
                // Keep the quotation save successful, but surface the failed
                // related Lead update for debugging rather than altering Client data.
            }
        }

        if (isFirstSave) {
            try {
                const linkedLeadDocId = await resolveLinkedLeadDocId(savedDraft);
                if (linkedLeadDocId) await appendLeadLifecycleEvent(linkedLeadDocId, {
                    eventType: "quotation_created",
                    title: "Quotation Created – Saved as Draft",
                    details: "Quotation saved for the first time in Draft Library.",
                    quotationNo: savedDraft.quotationNo || "",
                    actorUid: actor.actorUid,
                    actorUsername: actor.actorUsername,
                    actorName: actor.actorName,
                    occurredAt: savedDraft.createdAtISO || now
                });
            } catch (eventError) {
                console.error("Unable to record quotation-created lifecycle event:", eventError);
            }
        }

        console.log("🔥 DRAFT SAVED TO FIRESTORE:", savedDraft.quotationNo);
        return savedDraft;
    } catch (error) {
        console.error("🔥 FIRESTORE DRAFT SAVE FAILED:", error);
        // Keep the local quotation available even if Firestore is temporarily unavailable.
        const drafts = getDrafts();
        const index = drafts.findIndex(
            item => item.quotationNo === savedDraft.quotationNo
        );
        if (index >= 0) drafts[index] = savedDraft;
        else drafts.unshift(savedDraft);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
        return savedDraft;
    }
}

export async function saveTaxInvoice(invoice) {

    // ==========================================
    // LOCAL STORAGE BACKUP
    // ==========================================

    const invoices =
        JSON.parse(
            localStorage.getItem("taxInvoices") || "[]"
        );

    const index =
        invoices.findIndex(
            item =>
                item.invoiceNo === invoice.invoiceNo
        );

    if (index >= 0) {

        invoices[index] = invoice;

    } else {

        invoices.unshift(invoice);

    }

    localStorage.setItem(
        "taxInvoices",
        JSON.stringify(invoices)
    );


    // ==========================================
    // FIRESTORE SHARED STORAGE
    // ==========================================

    try {

        console.log(
    "===== FIRESTORE TAX INVOICE SAVE CHECK =====",
    {
        dbExists:
            Boolean(db),

        invoiceNo:
            invoice?.invoiceNo,

        invoiceStatus:
            invoice?.status,

        paymentStatus:
            invoice?.paymentStatus
    }
);

        await setDoc(
            doc(
                db,
                "taxInvoices",
                invoice.invoiceNo
            ),
            invoice
        );

        console.log(
            "🔥 TAX INVOICE SAVED TO FIRESTORE:",
            invoice.invoiceNo
        );

    } catch (error) {

        console.error(
            "🔥 TAX INVOICE FIRESTORE SAVE FAILED:",
            error
        );

        /*
         * LocalStorage has already been updated.
         *
         * Therefore a Firestore failure does NOT
         * destroy the user's local tax invoice.
         */
    }

}


export function getTaxInvoices() {

    return JSON.parse(
        localStorage.getItem("taxInvoices") || "[]"
    );

}


export async function loadTaxInvoicesFromFirestore() {

    try {

        const snapshot =
            await getDocs(
                collection(
                    db,
                    "taxInvoices"
                )
            );

        const invoices =
            snapshot.docs.map(
                docSnap => docSnap.data()
            );

        console.log(
            "🔥 TAX INVOICES LOADED FROM FIRESTORE:",
            invoices.length
        );

        /*
         * Keep Firestore as the shared source,
         * while maintaining a local cache.
         */
        localStorage.setItem(
            "taxInvoices",
            JSON.stringify(invoices)
        );

        return invoices;

    } catch (error) {

        console.error(
            "🔥 TAX INVOICES FIRESTORE LOAD FAILED:",
            error
        );

        /*
         * If Firestore is temporarily unavailable,
         * retain the existing local invoices.
         */
        return getTaxInvoices();

    }

}



export async function deleteTaxInvoice(invoiceId) {

    // ==========================================
    // GET CURRENT INVOICE BEFORE DELETION
    // ==========================================

    const invoices = getTaxInvoices();

    const invoiceToDelete =
        invoices.find(
            invoice =>
                invoice?.invoiceNo === invoiceId
        );


    // ==========================================
    // REMEMBER DELETED TAX INVOICE
    // ==========================================

    if (invoiceToDelete) {

        const deletedInvoices =
            JSON.parse(
                localStorage.getItem(
                    "deletedTaxInvoices"
                ) || "[]"
            );

        const alreadyTracked =
            deletedInvoices.some(
                invoice =>
                    invoice?.invoiceNo ===
                    invoiceId
            );

        if (!alreadyTracked) {

            deletedInvoices.unshift({

                invoiceNo:
                    invoiceToDelete.invoiceNo,

                quotationNo:
                    invoiceToDelete.quotationNo ||
                    "",

                sourceDraftQuotationNo:
                    invoiceToDelete.sourceDraftQuotationNo ||
                    invoiceToDelete.quotationNo ||
                    "",

                displayQuotationNo:
                    invoiceToDelete.displayQuotationNo ||
                    "",

                deletedAt:
                    new Date().toISOString(),

                status:
                    invoiceToDelete.status ||
                    "Pending"

            });

            localStorage.setItem(
                "deletedTaxInvoices",
                JSON.stringify(
                    deletedInvoices
                )
            );

        }

    }


    // ==========================================
    // LOCAL STORAGE
    // ==========================================

    const updatedInvoices =
        invoices.filter(
            invoice =>
                invoice?.invoiceNo !== invoiceId
        );

    localStorage.setItem(
        "taxInvoices",
        JSON.stringify(updatedInvoices)
    );


    // ==========================================
    // FIRESTORE
    // ==========================================

    try {

        await deleteDoc(
            doc(
                db,
                "taxInvoices",
                invoiceId
            )
        );

        console.log(
            "🔥 TAX INVOICE DELETED FROM FIRESTORE:",
            invoiceId
        );

    } catch (error) {

        console.error(
            "🔥 TAX INVOICE FIRESTORE DELETE FAILED:",
            error
        );

    }

}


export function getAllDrafts() {

    const drafts = getDrafts();

    drafts.sort((a, b) => {

        return new Date(b.savedAt) - new Date(a.savedAt);

    });

    return drafts;

}

export async function getAllDraftsFromFirestore() {

    try {

        const snapshot =
            await getDocs(
                collection(
                    db,
                    "drafts"
                )
            );

        const drafts =
            snapshot.docs.map(
                docSnapshot =>
                    docSnapshot.data()
            );


            console.log(
    "🔥 SAVED QUOTATION FIRESTORE CHECK:",
    drafts.find(
        draft =>
            draft.quotationNo ===
            "ORB-1790498920959"
    )
);



        drafts.sort((a, b) => {

            return (
                new Date(b.savedAt) -
                new Date(a.savedAt)
            );

        });

        console.log(
            "🔥 DRAFTS LOADED FROM FIRESTORE:",
            drafts.length
        );

        return drafts;

    } catch (error) {

        console.error(
            "🔥 FIRESTORE DRAFT LOAD FAILED:",
            error
        );

        return null;

    }

}

export async function migrateLocalDraftsToFirestore() {

    const migrationKey =
        "orbitzDraftsFirestoreMigrationV1";

    // This browser/profile has already completed
    // its initial migration.
    if (
        localStorage.getItem(
            migrationKey
        ) === "done"
    ) {
        return;
    }

    const localDrafts =
        getDrafts();

    if (!localDrafts.length) {

        localStorage.setItem(
            migrationKey,
            "done"
        );

        return;
    }

    try {

        const snapshot =
            await getDocs(
                collection(
                    db,
                    "drafts"
                )
            );

        const firestoreDrafts =
            new Map();

        snapshot.docs.forEach(
            docSnapshot => {

                const data =
                    docSnapshot.data();

                if (data?.quotationNo) {

                    firestoreDrafts.set(
                        data.quotationNo,
                        data
                    );

                }

            }
        );


        for (
            const localDraft
            of localDrafts
        ) {

            if (
                !localDraft?.quotationNo
            ) {
                continue;
            }

            const existing =
                firestoreDrafts.get(
                    localDraft.quotationNo
                );


            // If Firestore doesn't have this
            // quotation, migrate it.
            if (!existing) {

                await setDoc(
                    doc(
                        db,
                        "drafts",
                        localDraft.quotationNo
                    ),
                    localDraft
                );

                continue;
            }


            // If both locations have the same
            // quotation, keep the newer version.
            const localTime =
                new Date(
                    localDraft.savedAt || 0
                ).getTime();

            const firestoreTime =
                new Date(
                    existing.savedAt || 0
                ).getTime();


            if (
                localTime >
                firestoreTime
            ) {

                await setDoc(
                    doc(
                        db,
                        "drafts",
                        localDraft.quotationNo
                    ),
                    localDraft
                );

            }

        }


        localStorage.setItem(
            migrationKey,
            "done"
        );


        console.log(
            "🔥 LOCAL DRAFT MIGRATION COMPLETE:",
            localDrafts.length
        );


    } catch (error) {

        console.error(
            "🔥 LOCAL DRAFT MIGRATION FAILED:",
            error
        );

        /*
         * Do NOT mark the migration complete.
         *
         * This allows us to retry next time if
         * Firestore was temporarily unavailable.
         */
    }

}



export async function getDraftByLeadDocId(
    leadDocId
) {

    if (!leadDocId) {
        return null;
    }

    // ==========================================
    // FIRESTORE SHARED DATA
    // ==========================================

    try {

        const drafts =
            await getAllDraftsFromFirestore();

        if (
            Array.isArray(drafts)
        ) {

            const matchingDraft =
                drafts.find(
                    draft =>
                        draft?.leadDocId ===
                        leadDocId
                );

            if (matchingDraft) {
                return matchingDraft;
            }

        }

    } catch (error) {

        console.error(
            "Unable to find draft for Lead:",
            error
        );

    }

    // ==========================================
    // LOCAL STORAGE FALLBACK
    // ==========================================

    const drafts =
        getDrafts();

    return (
        drafts.find(
            draft =>
                draft?.leadDocId ===
                leadDocId
        ) || null
    );

}





export async function unlinkDraftFromLead(
    quotationNo
) {

    // ==========================================
    // LOCAL STORAGE BACKUP
    // ==========================================

    const drafts = getDrafts();

    const index =
        drafts.findIndex(
            draft =>
                draft.quotationNo ===
                quotationNo
        );

    if (index >= 0) {

        drafts[index] = {
            ...drafts[index],

            leadId: "",
            leadDocId: ""
        };

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(drafts)
        );

    }


    // ==========================================
    // FIRESTORE SHARED UPDATE
    // ==========================================

    try {

        const draftRef =
            doc(
                db,
                "drafts",
                quotationNo
            );

        const snapshot =
            await getDoc(draftRef);

        if (!snapshot.exists()) {

            console.warn(
                "🔥 FIRESTORE DRAFT NOT FOUND:",
                quotationNo
            );

            return;

        }

        const firestoreDraft =
            snapshot.data();

        await setDoc(
            draftRef,
            {
                ...firestoreDraft,

                leadId: "",
                leadDocId: ""
            }
        );

        console.log(
            "🔥 DRAFT UNLINKED FROM LEAD:",
            quotationNo
        );

    } catch (error) {

        console.error(
            "🔥 FIRESTORE DRAFT LEAD UNLINK FAILED:",
            error
        );

        throw error;

    }

}




export async function deleteDraft(quotationNo) {

    // ==========================================
    // LOCAL STORAGE BACKUP
    // ==========================================

    const drafts = getDrafts();

    const updated = drafts.filter(
        draft =>
            draft.quotationNo !== quotationNo
    );

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updated)
    );


    // ==========================================
    // FIRESTORE DELETE
    // ==========================================

    try {

        await deleteDoc(
            doc(
                db,
                "drafts",
                quotationNo
            )
        );

        console.log(
            "🔥 DRAFT DELETED FROM FIRESTORE:",
            quotationNo
        );

    } catch (error) {

        console.error(
            "🔥 FIRESTORE DRAFT DELETE FAILED:",
            error
        );

    }

}



export async function getAllTemplatesFromFirestore() {

    try {

        const snapshot =
            await getDocs(
                collection(
                    db,
                    "templates"
                )
            );

        const templates =
    snapshot.docs.map(
        docSnapshot =>
            docSnapshot.data()
    );

templates.sort((a, b) => {

    return (
        new Date(
            b.updatedAt ||
            b.createdAt ||
            0
        ) -
        new Date(
            a.updatedAt ||
            a.createdAt ||
            0
        )
    );

});

// Keep LocalStorage backup synchronized
localStorage.setItem(
    "orbitz_itinerary_templates",
    JSON.stringify(templates)
);

console.log(
    "🔥 TEMPLATES LOADED FROM FIRESTORE:",
    templates.length
);

return templates;

    } catch (error) {

        console.error(
            "🔥 FIRESTORE TEMPLATE LOAD FAILED:",
            error
        );

        return null;

    }

}


export async function saveTemplateToFirestore(template) {

    try {

        await setDoc(
            doc(
                db,
                "templates",
                template.id
            ),
            template
        );

        console.log(
            "🔥 TEMPLATE SAVED TO FIRESTORE:",
            template.id
        );

        return true;

    } catch (error) {

        console.error(
            "🔥 FIRESTORE TEMPLATE SAVE FAILED:",
            error
        );

        return false;

    }

}

export async function deleteTemplateFromFirestore(id) {

    try {

        await deleteDoc(
            doc(
                db,
                "templates",
                id
            )
        );

        console.log(
            "🔥 TEMPLATE DELETED FROM FIRESTORE:",
            id
        );

        return true;

    } catch (error) {

        console.error(
            "🔥 FIRESTORE TEMPLATE DELETE FAILED:",
            error
        );

        return false;

    }

}

export async function migrateLocalTemplatesToFirestore() {

    const saved =
        localStorage.getItem(
            "orbitz_itinerary_templates"
        );

    const templates =
        saved
            ? JSON.parse(saved)
            : [];

    if (
        !Array.isArray(templates) ||
        templates.length === 0
    ) {

        console.log(
            "🔥 NO LOCAL TEMPLATES TO MIGRATE"
        );

        return 0;
    }

    let migratedCount = 0;

    for (const template of templates) {

        if (!template?.id) {
            continue;
        }

        const success =
            await saveTemplateToFirestore(
                template
            );

        if (success) {
            migratedCount++;
        }

    }

    console.log(
        "🔥 LOCAL TEMPLATE MIGRATION COMPLETE:",
        migratedCount
    );

    return migratedCount;

}






export function saveWorkingCopy(data) {

    

    localStorage.setItem(
        WORKING_COPY_KEY,
        JSON.stringify(data)
    );

}

export function getWorkingCopy() {

    const saved = localStorage.getItem(
        WORKING_COPY_KEY
    );

    return saved
        ? JSON.parse(saved)
        : null;

}

export function clearWorkingCopy() {

    localStorage.removeItem(
        WORKING_COPY_KEY
    );

}

export async function updateDraftStatus(

    quotationNo,

    status,

    actor = null

) {

    const drafts = getDrafts();

    const index = drafts.findIndex(

        draft =>
            draft.quotationNo === quotationNo

    );


    // ==========================================
    // CONFIRMED DATE
    // ==========================================

    const existingDraft =
        index >= 0
            ? drafts[index]
            : null;

    const isConfirming =
        String(status || "")
            .toLowerCase() === "confirmed";

    const statusChangedAt = new Date().toISOString();
    const isSending = String(status || "").trim().toLowerCase() === "sent" ||
        String(status || "").trim().toLowerCase().includes("sent to client");
    const sentAt = isSending ? statusChangedAt : existingDraft?.sentAt;
    const confirmedAt = isConfirming ? statusChangedAt : existingDraft?.confirmedAt;


    // ==========================================
    // LOCAL STORAGE BACKUP
    // ==========================================

    if (index >= 0) {

        drafts[index] = {

            ...drafts[index],

            status,
            ...(isSending ? { sentAt, sentAtISO: sentAt } : {}),
            ...(isConfirming ? { confirmedAt, confirmedAtISO: confirmedAt } : {}),
            lastStatusChangedAtISO: statusChangedAt

        };

        localStorage.setItem(

            STORAGE_KEY,

            JSON.stringify(drafts)

        );

    }


    // ==========================================
    // FIRESTORE SHARED UPDATE
    // ==========================================

    try {

        const draftRef = doc(

            db,

            "drafts",

            quotationNo

        );


        /*
         * Read the existing Firestore draft first.
         * This makes the status update safe even if
         * the browser's localStorage copy is missing.
         */

        const snapshot =
            await getDoc(draftRef);


        if (!snapshot.exists()) {

            console.warn(

                "🔥 FIRESTORE DRAFT NOT FOUND:",
                quotationNo

            );

            return;

        }


        const firestoreDraft =
            snapshot.data();


            console.log(
    "🔥 QUOTATION → LEAD LINK CHECK:",
    {
        quotationNo,
        status,
        leadId: firestoreDraft?.leadId,
        leadDocId: firestoreDraft?.leadDocId
    }
);




        const previousStatus = String(firestoreDraft?.status || "Draft").trim();
        const nextStatus = String(status || "").trim();
        const hasStatusTransition = previousStatus.toLowerCase() !== nextStatus.toLowerCase();
        const transitionAt = new Date().toISOString();
        const actorUid = actor?.uid || actor?.userId || actor?.id || auth?.currentUser?.uid || "";
        const actorUsername = actor?.username || actor?.userName || actor?.staffUsername || actor?.loginUsername || "";
        const actorName = actorUsername || actor?.displayName || actor?.name || actor?.fullName || actor?.email ||
            auth?.currentUser?.displayName || auth?.currentUser?.email || "Original user unavailable";
        const priorStatusHistory = Array.isArray(firestoreDraft.statusHistory) ? firestoreDraft.statusHistory : [];
        const priorRevisionHistory = Array.isArray(firestoreDraft.revisionHistory) ? firestoreDraft.revisionHistory : [];
        const statusEntry = {
            action: "status_changed",
            type: "status_changed",
            previousStatus,
            newStatus: nextStatus,
            status: nextStatus,
            changedAtISO: transitionAt,
            timestamp: transitionAt,
            actorUid,
            actorName,
            actorUsername
        };
        const revisionEntry = {
            revisionNo: Math.max(Number(firestoreDraft.revisionNo || 0), priorRevisionHistory.length) + 1,
            action: "status_changed",
            type: "status_changed",
            previousStatus,
            newStatus: nextStatus,
            status: nextStatus,
            savedAtISO: transitionAt,
            timestamp: transitionAt,
            actorUid,
            actorName,
            actorUsername
        };
        const statusHistory = hasStatusTransition ? [...priorStatusHistory, statusEntry] : priorStatusHistory;
        const revisionHistory = hasStatusTransition ? [...priorRevisionHistory, revisionEntry] : priorRevisionHistory;
        const firestoreSentAt = isSending && hasStatusTransition ? transitionAt : firestoreDraft?.sentAt;
        const firestoreConfirmedAt = isConfirming && hasStatusTransition ? transitionAt : firestoreDraft?.confirmedAt;

        await setDoc(draftRef, {
            ...firestoreDraft,
            status: nextStatus,
            ...(firestoreSentAt ? { sentAt: firestoreSentAt, sentAtISO: firestoreSentAt } : {}),
            ...(firestoreConfirmedAt ? { confirmedAt: firestoreConfirmedAt, confirmedAtISO: firestoreConfirmedAt } : {}),
            ...(hasStatusTransition ? {
                statusHistory,
                revisionHistory,
                revisionNo: revisionEntry.revisionNo,
                lastStatusChangedAtISO: transitionAt,
                updatedAtISO: transitionAt
            } : {})
        });


        console.log(

            "🔥 DRAFT STATUS UPDATED IN FIRESTORE:",

            quotationNo,

            status

        );


        if (isConfirming) {

            console.log(

                "📅 DRAFT CONFIRMED AT:",

                firestoreConfirmedAt

            );

        }


                // Append immutable lifecycle events for Draft Library transitions.
        if (hasStatusTransition) {
            const linkedLeadDocId = await resolveLinkedLeadDocId(firestoreDraft);
            const isSent = nextStatus === "sent" || nextStatus.includes("sent to client");
            const isConfirmed =
                nextStatus === "confirmed" ||
                nextStatus === "booking confirmed";

            if ((isSent || isConfirmed) && linkedLeadDocId) {
                try {
                    const eventType = isSent ? "quotation_sent" : "quotation_confirmed";
                    const eventId = `draft_${eventType}_${String(quotationNo).replace(/[^a-zA-Z0-9_-]/g, "_")}_${transitionAt.replace(/[^0-9A-Za-z]/g, "_")}`;
                    // Write a deterministic event document for this exact status
                    // transition. The timestamp in the ID makes retries idempotent
                    // while preserving later Sent/Confirmed cycles as separate events.
                    await setDoc(doc(db, "leads", linkedLeadDocId, "lifecycleEvents", eventId), {
                        eventType,
                        title: isSent ? "Quotation Sent" : "Quotation Confirmed",
                        details: `Quotation status changed from ${firestoreDraft.status || "Draft"} to ${status}.`,
                        previousValue: firestoreDraft.status || "Draft",
                        newValue: status,
                        quotationNo,
                        actorUid,
                        actorName,
                        actorUsername,
                        occurredAt: transitionAt,
                        isHistoricalBackfill: false,
                        createdAt: new Date()
                    }, { merge: true });
                } catch (eventError) {
                    console.error("Unable to record Draft Library lifecycle event:", eventError);
                }
            }
        }

        // ==========================================
        // SYNC LINKED LEAD STATUS
        // ==========================================

        if (firestoreDraft?.leadDocId) {

            const normalizedStatus =
                String(status || "")
                    .trim()
                    .toLowerCase();

            let leadStatus = "";


            console.log(
    "🔥 QUOTATION STATUS MAPPING CHECK:",
    {
        rawStatus: status,
        normalizedStatus
    }
);




            if (normalizedStatus === "draft") {

                leadStatus = "Quotation Prepared";

          } else if (
    normalizedStatus === "sent"
) {

    leadStatus = "Quotation Sent";

            } else if (
                normalizedStatus === "confirmed" ||
                normalizedStatus === "booking confirmed"
            ) {

                leadStatus = "Confirmed";

            }

            if (leadStatus) {

                await updateLead(
                    firestoreDraft.leadDocId,
                    {
                        status: leadStatus
                    }
                );


                console.log(
    "🔥 LEAD STATUS UPDATE CALL COMPLETED:",
    {
        leadDocId: firestoreDraft.leadDocId,
        leadStatus
    }
);

                console.log(
                    "🔥 LINKED LEAD STATUS UPDATED:",
                    firestoreDraft.leadDocId,
                    leadStatus
                );

            }

        }


    } catch (error) {

        console.error(

            "🔥 FIRESTORE STATUS UPDATE FAILED:",

            error

        );

    }

}