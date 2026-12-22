


import {
    collection,
    addDoc,
    getDocs,
    doc,
    getDoc,
    onSnapshot,
    setDoc,
    updateDoc,
    deleteDoc,
    serverTimestamp,
    runTransaction
} from "firebase/firestore";

import { db } from "../firebase";

const LEADS_COLLECTION = "leads";



async function generateLeadId() {

    const counterRef =
        doc(
            db,
            "counters",
            "leadId"
        );

    /*
     * Read existing Leads BEFORE starting the
     * transaction.
     *
     * This is only used when the counter document
     * does not exist yet.
     */
    let existingMaxNumber = 0;

    try {

        const leadsSnapshot =
            await getDocs(
                collection(
                    db,
                    LEADS_COLLECTION
                )
            );

        leadsSnapshot.forEach(
            leadDoc => {

                const existingLeadId =
                    String(
                        leadDoc.data()
                            ?.leadId || ""
                    );

                const match =
                    existingLeadId.match(
                        /^ORB-LD-(\d+)$/
                    );

                if (!match) {
                    return;
                }

                const number =
                    Number(
                        match[1]
                    );

                /*
                 * Recognize only the new short
                 * sequential numbering range.
                 *
                 * Old timestamp-style IDs such as
                 * ORB-LD-1789980490283 are ignored.
                 */
                if (
                    Number.isFinite(number) &&
                    number <= 999999 &&
                    number > existingMaxNumber
                ) {

                    existingMaxNumber =
                        number;

                }

            }
        );

    } catch (error) {

        console.error(
            "Unable to inspect existing Lead IDs:",
            error
        );

        throw error;
    }


    /*
     * Atomically reserve the next Lead number.
     */
    const nextNumber =
        await runTransaction(
            db,
            async (transaction) => {

                const counterSnapshot =
                    await transaction.get(
                        counterRef
                    );

                let currentNumber =
                    existingMaxNumber;

                if (
                    counterSnapshot.exists()
                ) {

                    currentNumber =
                        Number(
                            counterSnapshot
                                .data()
                                ?.currentNumber || 0
                        );

                }

                const nextNumber =
                    currentNumber + 1;

                transaction.set(
                    counterRef,
                    {
                        currentNumber:
                            nextNumber,

                        updatedAt:
                            serverTimestamp()
                    },
                    {
                        merge: true
                    }
                );

                return nextNumber;

            }
        );

    return (
        "ORB-LD-" +
        String(nextNumber)
            .padStart(4, "0")
    );
}





/*
=====================================================
LEAD LIFECYCLE EVENT HISTORY
=====================================================
Each event is stored as a separate Firestore document
under the Lead. Existing events are never overwritten.
*/

export async function appendLeadLifecycleEvent(
    leadId,
    eventData = {}
) {
    if (!leadId) {
        throw new Error("Lead ID is required to record lifecycle history.");
    }

    // Explicit null is reserved for historical events whose original
    // timestamp was never stored. Do not replace it with today's date.
    const occurredAt = Object.prototype.hasOwnProperty.call(eventData, "occurredAt")
        ? eventData.occurredAt
        : new Date().toISOString();

    const event = {
        eventType: eventData.eventType || "activity",
        title: eventData.title || "Lead Activity",
        details: eventData.details || "",
        previousValue: eventData.previousValue ?? null,
        newValue: eventData.newValue ?? null,
        quotationNo: eventData.quotationNo || "",
        actorUid: eventData.actorUid || "",
        actorUsername: eventData.actorUsername || "",
        actorName: eventData.actorUsername || eventData.actorName || "Original user unavailable",
        occurredAt,
        createdAt: serverTimestamp()
    };

    const eventRef = await addDoc(
        collection(db, LEADS_COLLECTION, leadId, "lifecycleEvents"),
        event
    );

    return { id: eventRef.id, ...event };
}



/**
 * Record a Proposal Library Delivery Status transition to Sent. The Lead
 * status and lifecycle event are committed together. eventId makes retries
 * idempotent while distinct send transitions receive distinct IDs.
 */
export async function recordAIProposalSent(leadDocId, options = {}) {
    if (!leadDocId) throw new Error("Lead document ID is required for AI proposal history.");
    const occurredAt = options.occurredAt || new Date().toISOString();
    const proposalId = String(options.proposalId || "proposal").replace(/[^a-zA-Z0-9_-]/g, "_");
    const transitionKey = options.eventKey || String(new Date(occurredAt).getTime());
    const eventId = options.eventId || `ai_proposal_sent_${proposalId}_${transitionKey}`;
    const leadRef = doc(db, LEADS_COLLECTION, leadDocId);
    const eventRef = doc(db, LEADS_COLLECTION, leadDocId, "lifecycleEvents", eventId);
    const actorUid = options.actorUid || "";
    const actorUsername = options.actorUsername || "";
    const actorName = options.actorName || actorUsername || "Original user unavailable";
    const historical = options.isHistoricalBackfill === true;

    await runTransaction(db, async transaction => {
        const [leadSnapshot, eventSnapshot] = await Promise.all([
            transaction.get(leadRef),
            transaction.get(eventRef)
        ]);
        if (!leadSnapshot.exists()) {
            throw new Error(`Lead document ${leadDocId} was not found.`);
        }
        if (String(leadSnapshot.data()?.status || "").trim() !== "AI proposal sent") {
            transaction.update(leadRef, {
                status: "AI proposal sent",
                updatedAt: serverTimestamp()
            });
        }
        if (!eventSnapshot.exists()) {
            transaction.set(eventRef, {
                eventType: "ai_proposal_sent",
                title: "AI proposal sent",
                details: options.details || "Delivery Status changed to Sent in Proposal Library. This records the status transition and does not confirm actual WhatsApp delivery.",
                proposalId: options.proposalId || "",
                proposalTitle: options.proposalTitle || "",
                deliveryChannel: options.deliveryChannel || "",
                actorUid,
                actorUsername,
                actorName,
                occurredAt,
                timestampSource: options.timestampSource || (historical ? "verified_proposal_updatedAt" : "proposal_library_sent_transition"),
                isHistoricalBackfill: historical,
                createdAt: serverTimestamp()
            });
        }
    });
    return { eventId, occurredAt };
}

/** Convert only explicit stored date values; unknown dates remain null. */
function lifecycleDateValue(value) {
    if (value == null || value === "") return null;
    if (typeof value?.toDate === "function") {
        const date = value.toDate();
        return Number.isNaN(date.getTime()) ? null : date.toISOString();
    }
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
    if (typeof value === "number" || typeof value === "string") {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? null : date.toISOString();
    }
    return null;
}

function stableLegacyEventId(eventType, reference) {
    const safeReference = String(reference || "legacy").trim()
        .replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 100);
    return `legacy_${eventType}_${safeReference}`;
}

async function writeLegacyEventOnce(leadId, event) {
    const eventId = stableLegacyEventId(event.eventType, event.reference);
    const eventRef = doc(db, LEADS_COLLECTION, leadId, "lifecycleEvents", eventId);
    const existing = await getDoc(eventRef);
    const { reference, ...eventData } = event;
    const discoveredTimestamp = lifecycleDateValue(eventData.occurredAt);

    if (existing.exists()) {
        const existingData = existing.data() || {};
        // Backfill may discover a timestamp after an earlier run created a
        // timestamp-unavailable placeholder. Enrich only missing fields;
        // never replace an already recorded transition timestamp.
        const patch = {};
        if (discoveredTimestamp && (
            !lifecycleDateValue(existingData.occurredAt) ||
            (eventData.authoritativeTimestamp === true &&
                lifecycleDateValue(existingData.occurredAt) !== discoveredTimestamp)
        )) {
            // An explicitly authoritative source (e.g. originalData.originalSavedAt)
            // may correct an earlier backfill that mistakenly used a revision date.
            patch.occurredAt = discoveredTimestamp;
            if (eventData.authoritativeTimestamp === true) {
                patch.timestampSource = eventData.timestampSource || "authoritative_stored_event";
            }
        }
        const existingActorLabel = String(existingData.actorName || "").trim().toLowerCase();
        const discoveredActorName = String(eventData.actorName || "").trim();
        if ((!existingActorLabel || ["staff member", "original user unavailable", "unknown", "user"].includes(existingActorLabel)) &&
            discoveredActorName && !["staff member", "original user unavailable", "unknown", "user"].includes(discoveredActorName.toLowerCase())) {
            patch.actorName = discoveredActorName;
        }
        if (!existingData.actorUid && eventData.actorUid) patch.actorUid = eventData.actorUid;
        if (!existingData.quotationNo && eventData.quotationNo) patch.quotationNo = eventData.quotationNo;
        if (Object.keys(patch).length) await updateDoc(eventRef, patch);
        return false;
    }

    await setDoc(eventRef, {
        ...eventData,
        occurredAt: discoveredTimestamp,
        timestampSource: eventData.timestampSource || null,
        isHistoricalBackfill: true,
        createdAt: serverTimestamp()
    });
    return true;
}

function historyEntryDate(entry) {
    if (!entry || typeof entry !== "object") return null;
    // Support the timestamp keys used by Draft Library, Lead Management,
    // older status logs, and Firestore Timestamp values.
    const candidates = [
        entry.occurredAt, entry.changedAtISO, entry.changedAt, entry.statusChangedAtISO,
        entry.statusChangedAt, entry.transitionAtISO, entry.transitionAt, entry.actionAtISO,
        entry.actionAt, entry.sentAtISO, entry.sentAt, entry.confirmedAtISO,
        entry.confirmedAt, entry.savedAtISO, entry.savedAt, entry.lastSavedAtISO,
        entry.lastSavedAt, entry.createdAtISO, entry.createdAt, entry.updatedAtISO,
        entry.updatedAt, entry.modifiedAtISO, entry.modifiedAt, entry.dateTime,
        entry.date, entry.at, entry.time, entry.timestamp,
        entry.originalSavedAt, entry.firstSavedAt, entry.revisionSavedAt,
        entry.created, entry.updated, entry.serverTimestamp
    ];
    for (const candidate of candidates) {
        const parsed = lifecycleDateValue(candidate);
        if (parsed) return parsed;
    }
    return null;
}

function normalizedHistoryStatus(entry) {
    return String(
        entry?.newStatus || entry?.toStatus || entry?.to || entry?.status ||
        entry?.newValue || entry?.value || entry?.toState || entry?.currentStatus || entry?.action || entry?.type || entry?.eventType || ""
    ).trim().toLowerCase().replace(/[_-]+/g, " ");
}

function historyEntryActor(history, predicate, direction = "latest") {
    if (!Array.isArray(history)) return {};
    const matches = history.filter(predicate);
    const selected = direction === "earliest" ? (matches[0] || {}) : (matches[matches.length - 1] || {});
    const actorUsername = selected.actorUsername || selected.changedByUsername || selected.username ||
        selected.user?.username || selected.actor?.username || "";
    const actorName = actorUsername || selected.actorName || selected.changedByName || selected.userName ||
        selected.displayName || selected.actor?.name || selected.actor?.displayName ||
        selected.user?.name || selected.user?.displayName || selected.createdByName || "";
    return {
        actorUid: selected.actorUid || selected.changedByUid || selected.userId || selected.uid ||
            selected.actor?.uid || selected.user?.uid || "",
        actorUsername,
        actorName
    };
}

function draftSavePredicate(entry) {
    const action = String(entry?.action || entry?.type || entry?.eventType || entry?.changeType || "").toLowerCase();
    const status = normalizedHistoryStatus(entry);
    return (action.includes("save") || action.includes("revision")) &&
        !action.includes("status") && !action.includes("sent") && !action.includes("confirm") &&
        !status.includes("sent") && !status.includes("confirm");
}

function eventActorName(primary = {}, secondary = {}) {
    return primary.actorUsername || primary.actorName || primary.changedByName || primary.userName ||
        secondary.actorUsername || secondary.actorName || secondary.changedByName || secondary.userName ||
        "Original user unavailable";
}

function latestHistoryDate(history, predicate) {
    if (!Array.isArray(history)) return null;
    const matches = history
        .filter(entry => predicate(entry))
        .map(historyEntryDate)
        .filter(Boolean)
        .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    return matches[0] || null;
}

function earliestDraftSaveDate(draft) {
    const history = Array.isArray(draft.revisionHistory) ? draft.revisionHistory : [];
    const revisionDates = history
        .filter(entry => {
            const action = String(entry?.action || entry?.type || entry?.eventType || entry?.changeType || "").toLowerCase();
            const status = normalizedHistoryStatus(entry);
            return !action.includes("status") && !action.includes("sent") && !action.includes("confirm") &&
                (action.includes("save") || action.includes("revision") || !status);
        })
        .map(historyEntryDate)
        .filter(Boolean)
        .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
    // Only original-save metadata or an actual revision save can establish
    // Draft Created. General update/modified timestamps are deliberately excluded.
    return revisionDates[0] || null;
}

/** Idempotently seeds existing Lead timelines from verifiable stored facts. */
export async function backfillLeadLifecycleHistory(leadId) {
    if (!leadId) return { added: 0 };
    const leadSnapshot = await getDoc(doc(db, LEADS_COLLECTION, leadId));
    if (!leadSnapshot.exists()) return { added: 0 };
    const lead = { id: leadSnapshot.id, ...leadSnapshot.data() };
    let added = 0;

    // Original Lead creation is a historical fact; use its original date if saved.
    added += Number(await writeLegacyEventOnce(leadId, {
        reference: "lead_created", eventType: "lead_created", title: "Lead Created",
        details: "Historical Lead record found. Original creation date is shown when stored.",
        occurredAt: lifecycleDateValue(lead.createdAtISO) || lifecycleDateValue(lead.createdAt),
        actorUid: lead.createdBy || "", actorUsername: lead.createdByUsername || "",
        actorName: lead.createdByUsername || lead.createdByName || "Original user unavailable"
    }));

    // Match quotations using either the Lead document ID or visible Lead ID.
    const draftsSnapshot = await getDocs(collection(db, "drafts"));
    const matchingDrafts = draftsSnapshot.docs.map(item => ({ id: item.id, ...item.data() }))
        .filter(draft => draft.leadDocId === leadId || (lead.leadId && draft.leadId === lead.leadId));

    for (const draft of matchingDrafts) {
        const quotationNo = draft.quotationNo || draft.id;
        const revisionHistory = Array.isArray(draft.revisionHistory) ? draft.revisionHistory : [];
        // The lifecycle phase is the FIRST save, never the latest revision.
        // Later edits belong to quotation revision history, not Draft Created.
        const originalSavedAt = lifecycleDateValue(draft.originalData?.originalSavedAtISO) ||
            lifecycleDateValue(draft.originalData?.originalSavedAt);
        const createdAt = originalSavedAt || lifecycleDateValue(draft.originalSavedAtISO) ||
            lifecycleDateValue(draft.originalSavedAt) || lifecycleDateValue(draft.createdAtISO) ||
            lifecycleDateValue(draft.createdAt) || earliestDraftSaveDate(draft);
        const draftSaveActor = historyEntryActor(revisionHistory, draftSavePredicate, "earliest");
        const draftCreatorName = draft.createdByUsername || draft.originalData?.createdByUsername ||
            draft.createdByName || draft.originalData?.createdByName || draft.createdBy ||
            draftSaveActor.actorUsername || draftSaveActor.actorName || "Original user unavailable";
        added += Number(await writeLegacyEventOnce(leadId, {
            reference: `quotation_created_${quotationNo}`, eventType: "quotation_created",
            title: "Quotation Created – Saved as Draft",
            details: `Draft Library quotation ${quotationNo} was first saved.`,
            quotationNo, occurredAt: createdAt,
            authoritativeTimestamp: Boolean(originalSavedAt),
            timestampSource: draft.originalData?.originalSavedAtISO != null
                ? "originalData.originalSavedAtISO"
                : draft.originalData?.originalSavedAt != null
                    ? "originalData.originalSavedAt"
                    : "earliest_stored_draft_save",
            actorUid: draft.createdByUid || draft.originalData?.createdByUid || draftSaveActor.actorUid || "",
            actorName: draftCreatorName,
            actorUsername: draft.createdByUsername || draft.originalData?.createdByUsername ||
                draftSaveActor.actorUsername || ""
        }));

        const normalizedStatus = String(draft.status || "").trim().toLowerCase().replace(/[_-]+/g, " ");
        const statusHistoryCandidates = [
            ...(Array.isArray(draft.statusHistory) ? draft.statusHistory : []),
            ...(Array.isArray(draft.statusChangeHistory) ? draft.statusChangeHistory : []),
            ...(Array.isArray(draft.statusTransitions) ? draft.statusTransitions : []),
            ...revisionHistory.filter(entry => {
                const action = String(entry?.action || entry?.type || entry?.eventType || entry?.changeType || "").toLowerCase();
                return action.includes("status_changed") || action.includes("status changed") ||
                    action.includes("sent") || action.includes("confirm");
            })
        ];
        const statusHistory = statusHistoryCandidates.filter((entry, index, all) =>
            all.findIndex(candidate => JSON.stringify(candidate) === JSON.stringify(entry)) === index
        );
        const sentPredicate = entry => {
            const status = normalizedHistoryStatus(entry);
            const action = String(entry?.action || entry?.type || "").toLowerCase();
            return status === "sent" || status.includes("sent to client") || action.includes("sent");
        };
        const confirmedPredicate = entry => {
            const status = normalizedHistoryStatus(entry);
            const action = String(entry?.action || entry?.type || "").toLowerCase();
            return status === "confirmed" || status === "booking confirmed" || action.includes("confirm");
        };

        // Reconcile EVERY saved Sent/Confirmed transition, not just the current
        // Draft status. Each transition gets a deterministic ID derived from its
        // original timestamp, so reloads do not duplicate it and repeated cycles
        // remain distinct. Existing live events are consolidated in the UI.
        const transitionEntries = statusHistory.map((entry, index) => ({ entry, index }));
        const timestampForEntry = entry => historyEntryDate(entry) || null;
        for (const { entry, index } of transitionEntries) {
            const isSentEntry = sentPredicate(entry);
            const isConfirmedEntry = confirmedPredicate(entry);
            if (!isSentEntry && !isConfirmedEntry) continue;
            const occurredAt = timestampForEntry(entry);
            const statusTitle = isSentEntry ? "Quotation Sent" : "Quotation Confirmed";
            const eventType = isSentEntry ? "quotation_sent" : "quotation_confirmed";
            const timestampKey = occurredAt || `untimed_${index}`;
            const entryActor = historyEntryActor([entry], () => true);
            const actorUid = entryActor.actorUid || (isSentEntry
                ? (draft.sentByUid || draft.sentBy?.uid || "")
                : (draft.confirmedByUid || draft.confirmedBy?.uid || ""));
            const actorName = eventActorName(entryActor, isSentEntry
                ? { actorUsername: draft.sentByUsername, actorName: draft.sentByName }
                : { actorUsername: draft.confirmedByUsername, actorName: draft.confirmedByName });
            added += Number(await writeLegacyEventOnce(leadId, {
                reference: `${eventType}_${quotationNo}_${timestampKey}`,
                eventType,
                title: statusTitle,
                details: `Quotation ${quotationNo} changed to ${isSentEntry ? "Sent" : "Confirmed"} in Draft Library.`,
                quotationNo,
                occurredAt,
                actorUid,
                actorName,
                actorUsername: entryActor.actorUsername || (isSentEntry ? draft.sentByUsername : draft.confirmedByUsername) || ""
            }));
        }

        // Backward compatibility for records whose statusHistory was not
        // introduced yet but which have a dedicated transition timestamp.
        const sentAt = latestHistoryDate(statusHistory, sentPredicate) ||
            lifecycleDateValue(draft.sentAtISO) || lifecycleDateValue(draft.sentAt) ||
            lifecycleDateValue(draft.lastSentAtISO) || lifecycleDateValue(draft.quotationSentAtISO) ||
            lifecycleDateValue(draft.sentOn) || lifecycleDateValue(draft.sentDate);
        const confirmedAt = latestHistoryDate(statusHistory, confirmedPredicate) ||
            lifecycleDateValue(draft.confirmedAtISO) || lifecycleDateValue(draft.confirmedAt) ||
            lifecycleDateValue(draft.lastConfirmedAtISO) || lifecycleDateValue(draft.quotationConfirmedAtISO) ||
            lifecycleDateValue(draft.confirmedOn) || lifecycleDateValue(draft.confirmedDate);
        if (!statusHistory.some(sentPredicate) && (sentAt || normalizedStatus === "sent" || normalizedStatus.includes("sent to client"))) {
            added += Number(await writeLegacyEventOnce(leadId, {
                reference: `quotation_sent_${quotationNo}`, eventType: "quotation_sent",
                title: "Quotation Sent", details: `Quotation ${quotationNo} reached Sent status in Draft Library.`,
                quotationNo, occurredAt: sentAt,
                actorUid: draft.sentByUid || "", actorName: draft.sentByUsername || draft.sentByName || "Original user unavailable", actorUsername: draft.sentByUsername || ""
            }));
        }
        if (!statusHistory.some(confirmedPredicate) && (confirmedAt || normalizedStatus === "confirmed" || normalizedStatus === "booking confirmed")) {
            added += Number(await writeLegacyEventOnce(leadId, {
                reference: `quotation_confirmed_${quotationNo}`, eventType: "quotation_confirmed",
                title: "Quotation Confirmed", details: `Quotation ${quotationNo} reached Confirmed status in Draft Library.`,
                quotationNo, occurredAt: confirmedAt,
                actorUid: draft.confirmedByUid || "", actorName: draft.confirmedByUsername || draft.confirmedByName || "Original user unavailable", actorUsername: draft.confirmedByUsername || ""
            }));
        }

    }

    // Distinguish a newly created Client conversion from association to a Client
    // that already existed. Existing associations are never labelled as conversions.
    if (lead.clientRelationshipType === "created" || lead.convertedToClient === true) {
        added += Number(await writeLegacyEventOnce(leadId, {
            reference: "converted_to_client", eventType: "converted_to_client",
            title: "Converted to Client",
            details: "A new Client record was created from this Lead.",
            occurredAt: lifecycleDateValue(lead.convertedToClientAtISO) ||
                lifecycleDateValue(lead.convertedToClientAt) || lifecycleDateValue(lead.convertedAtISO) ||
                lifecycleDateValue(lead.convertedAt) || lifecycleDateValue(lead.clientConvertedAtISO) ||
                lifecycleDateValue(lead.clientConvertedAt),
            actorUid: lead.convertedByUid || lead.clientConvertedByUid || "",
            actorUsername: lead.convertedByUsername || lead.clientConvertedByUsername || "",
            actorName: lead.convertedByUsername || lead.convertedByName || lead.clientConvertedByUsername || lead.clientConvertedByName || "Original user unavailable"
        }));
    } else if (lead.clientRelationshipType === "existing") {
        added += Number(await writeLegacyEventOnce(leadId, {
            reference: "linked_to_existing_client", eventType: "linked_to_existing_client",
            title: "Linked to Existing Client",
            details: lead.clientId ? `Linked to existing Client ${lead.clientId}.` : "This Lead was linked to an existing Client.",
            // Older LeadManagement versions wrote convertedAt at the exact
            // moment either relationship type was linked. For existing links,
            // these legacy dedicated fields are valid linkage evidence.
            occurredAt: lifecycleDateValue(lead.clientLinkedAtISO) || lifecycleDateValue(lead.clientLinkedAt) ||
                lifecycleDateValue(lead.linkedToClientAtISO) || lifecycleDateValue(lead.linkedToClientAt) ||
                lifecycleDateValue(lead.convertedAtISO) || lifecycleDateValue(lead.convertedAt) ||
                lifecycleDateValue(lead.clientConvertedAtISO) || lifecycleDateValue(lead.clientConvertedAt),
            actorUid: lead.clientLinkedByUid || lead.linkedByUid || lead.convertedByUid || lead.clientConvertedByUid || "",
            actorUsername: lead.clientLinkedByUsername || lead.linkedByUsername || lead.convertedByUsername || lead.clientConvertedByUsername || "",
            actorName: lead.clientLinkedByUsername || lead.clientLinkedByName || lead.linkedByUsername || lead.linkedByName ||
                lead.convertedByUsername || lead.convertedByName || lead.clientConvertedByUsername || lead.clientConvertedByName || "Original user unavailable"
        }));
    }

    // Do not synthesize a Service Completed lifecycle event from the Lead's
    // current FOLLOW-UP status or general updatedAt. The live Edit Lead
    // transition handler writes the authoritative event with the authenticated
    // actor and exact transition timestamp. Historical recovery must rely on
    // dedicated completion metadata or an explicitly completed service record.
    const explicitCompletionDate = lifecycleDateValue(
        lead.serviceCompletedAtISO || lead.serviceCompletedAt || lead.tourCompletedAtISO || lead.tourCompletedAt ||
        lead.completedAtISO || lead.completedAt || lead.completionDate || lead.completedOn
    );
    if (explicitCompletionDate) {
        added += Number(await writeLegacyEventOnce(leadId, {
            reference: "service_completed_lead_status", eventType: "service_completed",
            title: "Service Completed",
            details: "Lead contains a dedicated service-completion timestamp.",
            occurredAt: explicitCompletionDate,
            actorUid: lead.serviceCompletedByUid || lead.completedByUid || lead.tourCompletedByUid || "",
            actorName: lead.serviceCompletedByUsername || lead.serviceCompletedByName || lead.completedByUsername || lead.completedByName || lead.tourCompletedByUsername || lead.tourCompletedByName || "Original user unavailable"
        }));
    }

    // Completed service records are used only when their stored status explicitly says completed.
    const clientIds = new Set([lead.clientId, lead.clientDocId].filter(Boolean));
    if (clientIds.size) {
        const serviceSnapshot = await getDocs(collection(db, "clientServiceRecords"));
        const matchingServices = serviceSnapshot.docs.map(item => ({ id: item.id, ...item.data() }))
            .filter(record => clientIds.has(record.clientId) || clientIds.has(record.clientDocId) ||
                record.leadDocId === leadId || (lead.leadId && record.leadId === lead.leadId));
        for (const record of matchingServices) {
            const status = [record.status, record.serviceStatus, record.bookingStatus, record.tourStatus, record.completionStatus]
                .map(value => String(value || "").trim().toLowerCase())
                .find(value => ["completed", "service completed", "tour completed"].includes(value));
            const hasCompletionDate = Boolean(lifecycleDateValue(record.completedAt || record.serviceCompletedAt || record.tourCompletedAt));
            if (!status && !hasCompletionDate) continue;
            const serviceRef = record.serviceRecordId || record.id;
            added += Number(await writeLegacyEventOnce(leadId, {
                reference: `service_completed_${serviceRef}`, eventType: "service_completed",
                title: "Service Completed", details: `Service record ${serviceRef} is marked completed.`,
                quotationNo: record.quotationNo || "",
                occurredAt: lifecycleDateValue(record.completedAtISO) || lifecycleDateValue(record.completedAt) ||
                    lifecycleDateValue(record.serviceCompletedAtISO) || lifecycleDateValue(record.serviceCompletedAt) ||
                    lifecycleDateValue(record.tourCompletedAtISO) || lifecycleDateValue(record.tourCompletedAt) ||
                    lifecycleDateValue(record.completionDate) || lifecycleDateValue(record.completedOn),
                actorUid: record.completedByUid || record.serviceCompletedByUid || "",
                actorName: record.completedByUsername || record.completedByName || record.serviceCompletedByUsername || record.serviceCompletedByName || "Original user unavailable"
            }));
        }
    }
    return { added };
}

function sortLeadLifecycleEvents(events = []) {
    const phaseOrder = {
        lead_created: 0,
        quotation_created: 1,
        quotation_sent: 2,
        quotation_confirmed: 3,
        converted_to_client: 4,
        linked_to_existing_client: 4,
        service_completed: 5
    };

    return [...events].sort((a, b) => {
        const aPhase = phaseOrder[a.eventType] ?? 6;
        const bPhase = phaseOrder[b.eventType] ?? 6;
        if (aPhase !== bPhase) return aPhase - bPhase;
        const aTime = lifecycleDateValue(a.occurredAt);
        const bTime = lifecycleDateValue(b.occurredAt);
        if (!aTime && !bTime) return String(a.id).localeCompare(String(b.id));
        if (!aTime) return 1;
        if (!bTime) return -1;
        return new Date(aTime).getTime() - new Date(bTime).getTime();
    });
}

export async function getLeadLifecycleEvents(leadId) {
    if (!leadId) return [];

    const snapshot = await getDocs(
        collection(db, LEADS_COLLECTION, leadId, "lifecycleEvents")
    );

    return sortLeadLifecycleEvents(
        snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }))
    );
}

// Real-time lifecycle feed used by LeadLifecycleHistory. Returns the Firestore
// unsubscribe function so the component can clean up when the Lead changes.
export function subscribeLeadLifecycleEvents(leadId, onEvents, onError) {
    if (!leadId) return () => {};

    const eventsRef = collection(db, LEADS_COLLECTION, leadId, "lifecycleEvents");
    return onSnapshot(
        eventsRef,
        snapshot => {
            const events = snapshot.docs.map(docSnap => ({
                id: docSnap.id,
                ...docSnap.data()
            }));
            onEvents?.(sortLeadLifecycleEvents(events));
        },
        error => {
            onError?.(error);
        }
    );
}


/*
=====================================================
CREATE LEAD
=====================================================
*/

export async function createLead(leadData) {

    const generatedLeadId =
        await generateLeadId();

    const lead = {
        leadId:
            generatedLeadId,
        
        source: leadData.source || "Other",
sourceDetail: leadData.sourceDetail || "",

createdFrom:
    leadData.createdFrom ||
    "lead-management",

leadTitle: leadData.leadTitle || "",


        name: leadData.name || "",
        mobile: leadData.mobile || "",
        email: leadData.email || "",

        destination: leadData.destination || "",
        // Persist the New Lead Explorer snapshot (selected place, origin, route and airport estimates).
        destinationExplorerSnapshot: leadData.destinationExplorerSnapshot || null,
        preferredMonth: leadData.preferredMonth || "",
        travelFrom: leadData.travelFrom || "",
        travelTo: leadData.travelTo || "",

        adults: Number(leadData.adults || 0),
        children: Number(leadData.children || 0),

        budget: leadData.budget || "",
        requirement: leadData.requirement || "",

        campaign: leadData.campaign || "",
        utmSource: leadData.utmSource || "",
        utmMedium: leadData.utmMedium || "",
        utmCampaign: leadData.utmCampaign || "",

        assignedTo: leadData.assignedTo || "",

        status: leadData.status || "New",

        nextFollowUp: leadData.nextFollowUp || "",

        notes: leadData.notes || "",

        clientId: leadData.clientId || "",
        enquiryId: leadData.enquiryId || "",

        createdBy: leadData.createdBy || "",
        createdByName: leadData.createdByName || "",

        createdAt: serverTimestamp(),
        createdAtISO: new Date().toISOString(),
        updatedAt: serverTimestamp()
    };

    const docRef = await addDoc(
        collection(db, LEADS_COLLECTION),
        lead
    );

    try {
        await appendLeadLifecycleEvent(docRef.id, {
            eventType: "lead_created",
            title: "Lead Created",
            details: "Lead record created in Lead Management.",
            actorUid: leadData.createdBy || "",
            actorName: leadData.createdByName || "Staff member",
            occurredAt: lead.createdAtISO
        });
    } catch (error) {
        console.error("Unable to record Lead Created lifecycle event:", error);
    }

    return {
        id: docRef.id,
        ...lead
    };
}


/*
=====================================================
GET ALL LEADS
=====================================================
*/

export async function getAllLeads() {

    const snapshot = await getDocs(
        collection(db, LEADS_COLLECTION)
    );

    const leads = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
    }));

    return leads.sort((a, b) => {

        const aTime =
            a.createdAt?.toMillis?.() || 0;

        const bTime =
            b.createdAt?.toMillis?.() || 0;

        return bTime - aTime;
    });
}


/*
=====================================================
UPDATE LEAD
=====================================================
*/

export async function updateLead(
    leadId,
    updates
) {

    const leadRef =
        doc(db, LEADS_COLLECTION, leadId);

    await updateDoc(
        leadRef,
        {
            ...updates,
            updatedAt: serverTimestamp()
        }
    );
}


/*
=====================================================
DELETE LEAD
=====================================================
*/

export async function deleteLead(
    leadId
) {

    const leadRef =
        doc(db, LEADS_COLLECTION, leadId);

    await deleteDoc(leadRef);
}