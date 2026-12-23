import OrbitzSelect from "../components/OrbitzSelect.jsx";


import { useEffect, useState } from "react";
import { auth } from "../firebase";
import { findNearestPassengerAirport } from "../utils/airportMaster.js";
import { createPortal } from "react-dom";



import {
    createLead,
    getAllLeads,
    updateLead,
    deleteLead,
    appendLeadLifecycleEvent,
    getLeadLifecycleEvents
} from "../utils/leadStorage";


import {
    getDraftByLeadDocId,
    unlinkDraftFromLead,
    getAllDraftsFromFirestore
} from "../utils/quotationStorage";


import {
    getClients,
    getClientByMobile,
    createClient,
    updateClient
} from "../utils/clientStorage";

import { getAllServiceRecords } from "../utils/clientServiceStorage";


import LeadForm from "../components/LeadForm";
import OrbitzDestinationMap from "../components/OrbitzDestinationMap.jsx";
import OrbitzRoadRouteMap from "../components/OrbitzRoadRouteMap.jsx";
import OrbitzTimeZoneInfo from "../components/OrbitzTimeZoneInfo.jsx";




import ClientDetailsModal from "../components/ClientDetailsModal";
import LeadLifecycleHistory from "../components/LeadLifecycleHistory";

import ProposalEditor from "../components/ProposalEditor";

import { generateProposalPdf } from "../components/generateProposalPdf";

import { generateProposalDocx } from "../components/generateProposalDocx";

import {
    createProposal,
    updateProposal,
    uploadProposalDocx,
    getLeadById
} from "../utils/proposalStorage";







const LeadDetailIcon = ({ name }) => {
    const paths = {
        source: <><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/></>,
        person: <><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20c.7-3.4 3.2-5.2 7.5-5.2s6.8 1.8 7.5 5.2"/></>,
        calendar: <><rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M7.5 3v4M16.5 3v4M3.5 10h17"/></>,
        pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/></>,
        users: <><path d="M16 20v-1.5a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4V20"/><circle cx="10" cy="7" r="3"/><path d="M20 20v-1.5a4 4 0 0 0-3-3.87M16 4.2a3 3 0 0 1 0 5.6"/></>,
        wallet: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M16 14h2"/></>,
        plane: <><path d="m2 16 20-8-8-5-3 7-5 2-4-1z"/><path d="m11 10 2 11"/></>,
        tag: <><path d="M20 13 13 20 3 10V4h6z"/><circle cx="7.5" cy="7.5" r="1"/></>,
        file: <><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></>,
        radio: <><path d="M5 12a7 7 0 0 1 14 0"/><path d="M2 8a11 11 0 0 1 20 0"/><circle cx="12" cy="16" r="2"/><path d="M12 18v3"/></>,
        layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>,
        megaphone: <><path d="m3 11 17-6v14L3 13z"/><path d="m7 14 2 6h4l-2-5M20 10l2-2M20 14l2 2"/></>,
        wallet: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M16 14h2"/></>
    };
    return <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FF2D9D" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ display: "inline-block", verticalAlign: "-2px", marginRight: 5, flex: "0 0 auto" }}>{paths[name] || paths.file}</svg>;
};

const LEAD_SOURCES = [
    "Website",
    "Instagram",
    "Facebook",
    "WhatsApp",
    "Phone Call",
    "Referral",
    "Direct Office",
    "Existing Client",
    "Email",
    "Other"
];

async function recordLeadClientConversion(lead, client, relationshipType) {
    const convertedAtISO = new Date().toISOString();
    const actor = auth.currentUser;
    const actorUid = actor?.uid || "";
    const actorName = actor?.displayName || actor?.email || "Staff member";

    // A Lead carrying retained Client IDs is being manually relinked after
    // the quotation-reopen workflow. Preserve its original conversion date
    // and record this relinking as a separate lifecycle occurrence.
    const isRelink = relationshipType === "existing" && Boolean(
        lead?.previouslyLinkedClientDocId || lead?.previouslyLinkedClientId
    );

    const leadUpdates = {
        clientId: client.clientId,
        clientDocId: client.id,
        clientRelationshipType: relationshipType,
        ...(isRelink ? {
            clientRelinkedAtISO: convertedAtISO,
            clientRelinkedByUid: actorUid,
            clientRelinkedByName: actorName,
            previouslyLinkedClientId: null,
            previouslyLinkedClientDocId: null,
            previouslyLinkedClientRelationshipType: null,
            temporarilyUnlinkedFromClientAtISO: null
        } : {
            convertedAt: convertedAtISO,
            convertedAtISO,
            clientConvertedAt: convertedAtISO,
            clientConvertedAtISO: convertedAtISO,
            convertedByUid: actorUid,
            convertedByName: actorName,
            clientConvertedByUid: actorUid,
            clientConvertedByName: actorName
        })
    };

    await updateLead(lead.id, leadUpdates);

    try {
        await appendLeadLifecycleEvent(lead.id, {
            eventType: isRelink ? "client_relinked" : "converted_to_client",
            title: isRelink ? "Converted to Client – Relinked" : "Converted to Client",
            details: isRelink
                ? "The Lead was manually relinked to its previously associated Client after the quotation was reopened. The original conversion record and timestamp were preserved."
                : relationshipType === "created"
                    ? "A new Client record was created from this Lead."
                    : "This Lead was linked to an existing Client record.",
            actorUid,
            actorName,
            occurredAt: convertedAtISO
        });
    } catch (eventError) {
        console.error("Unable to record Client conversion/relink lifecycle event:", eventError);
        throw eventError;
    }

    return { convertedAtISO, actorUid, actorName, isRelink };
}

const formatLeadDateDisplay = (value) => {
    if (!value) return "—";
    const raw = String(value).trim();
    // Keep already formatted dates consistent, but normalize separators to hyphens.
    const match = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (match) return `${match[3].padStart(2, "0")}-${match[2].padStart(2, "0")}-${match[1]}`;
    const dmy = raw.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
    if (dmy) return `${dmy[1].padStart(2, "0")}-${dmy[2].padStart(2, "0")}-${dmy[3]}`;
    return raw;
};



const formatTravelDateCompact = (value) => {
    if (!value) return "";

    const normalized = formatLeadDateDisplay(value);
    const match = String(normalized).match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (!match) return normalized;

    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = match[3];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const suffix = day % 100 >= 11 && day % 100 <= 13
        ? "th"
        : ({ 1: "st", 2: "nd", 3: "rd" }[day % 10] || "th");

    if (month < 1 || month > 12) return normalized;
    return `${day}${suffix} ${monthNames[month - 1]} '${year.slice(-2)}`;
};


// Follow-up is not required once a lead is confirmed or its service is completed.
const isFollowUpExemptStatus = (status) =>
    status === "Confirmed" || status === "Service Completed" || status === "Tour Completed";

const isConvertedToClientLead = (lead) =>
    Boolean(lead?.clientId || lead?.clientDocId);

const isServiceCompletedFollowUp = (lead) =>
    String(lead?.followUpStatus || "").trim().toLowerCase() === "service completed";

const isLeadFollowUpCompleted = (lead) =>
    isServiceCompletedFollowUp(lead) ||
    lead?.status === "Service Completed" ||
    lead?.status === "Tour Completed";

const getLeadFollowUpLabel = (lead) => {
    if (isServiceCompletedFollowUp(lead)) return "Service Completed";
    if (lead?.status === "Confirmed") return "Confirmed";
    if (lead?.status === "Service Completed" || lead?.status === "Tour Completed") return "Service Completed";
    return lead?.nextFollowUp ? formatLeadDateDisplay(lead.nextFollowUp) : "Set date";
};

const getLeadFollowUpStatusDateLabel = (lead) => {
    const normalizeStatus = value => String(value || "").trim().toLowerCase().replace(/[_-]+/g, " ");
    const currentFollowUpStatus = normalizeStatus(
        lead?.followUpStatus || lead?.status
    );
    if (!currentFollowUpStatus) return "";

    const toDate = raw => {
        if (!raw) return null;
        let value = raw;
        if (typeof raw?.toDate === "function") value = raw.toDate();
        else if (typeof raw === "object" && typeof raw.seconds === "number") value = new Date(raw.seconds * 1000);
        else if (!(raw instanceof Date)) value = new Date(raw);
        return value instanceof Date && !Number.isNaN(value.getTime()) ? value : null;
    };

    const lifecycleEvents = Array.isArray(lead?.lifecycleEvents) ? lead.lifecycleEvents : [];
    const matchingEvents = lifecycleEvents.filter(event => {
        const eventType = String(event?.eventType || "").trim().toLowerCase();
        const newStatus = normalizeStatus(
            event?.newValue || event?.newStatus || event?.toStatus || event?.status
        );

        if (currentFollowUpStatus === "confirmed" || currentFollowUpStatus === "booking confirmed") {
            return eventType === "quotation_confirmed" ||
                (eventType === "follow_up_status_changed" &&
                    (newStatus === "confirmed" || newStatus === "booking confirmed"));
        }
        if (currentFollowUpStatus === "service completed" || currentFollowUpStatus === "tour completed") {
            return eventType === "service_completed" ||
                (eventType === "follow_up_status_changed" &&
                    (newStatus === "service completed" || newStatus === "tour completed"));
        }
        return eventType === "follow_up_status_changed" && newStatus === currentFollowUpStatus;
    }).map(event => ({ event, date: toDate(event?.occurredAt) }))
      .filter(item => item.date)
      .sort((a, b) => b.date.getTime() - a.date.getTime());

    // Prefer the dedicated completion timestamp for Service Completed; otherwise
    // use the original lifecycle transition timestamp for the current status.
    const directCompletionDate = currentFollowUpStatus === "service completed" ||
        currentFollowUpStatus === "tour completed"
        ? toDate(lead?.serviceCompletedAtISO || lead?.serviceCompletedAt)
        : null;
    const selectedDate = directCompletionDate || matchingEvents[0]?.date;
    if (!selectedDate) return "";
    return `${String(selectedDate.getDate()).padStart(2, "0")}-${String(selectedDate.getMonth() + 1).padStart(2, "0")}-${selectedDate.getFullYear()}`;
};

const LEAD_STATUSES = [
    "New",
    "Contacted",
    "Requirement Received",
    "Supplier Enquiry",
    "Quotation Prepared",
    "Quotation Sent",
    "AI proposal sent",
    "Follow-up",
    "Confirmed",
    "Service Completed",
    "Lost"
];


// Distinct, semantic badge palette: each Lead status has its own colour family.
const LEAD_STATUS_BADGE_STYLES = {
    "New": { background: "linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)", color: "#065f46", border: "1px solid #34d399", boxShadow: "0 2px 5px rgba(5,150,105,0.16)" },
    "Contacted": { background: "linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)", color: "#1e40af", border: "1px solid #60a5fa", boxShadow: "0 2px 5px rgba(37,99,235,0.15)" },
    "Requirement Received": { background: "linear-gradient(135deg, #ccfbf1 0%, #99f6e4 100%)", color: "#0f766e", border: "1px solid #2dd4bf", boxShadow: "0 2px 5px rgba(13,148,136,0.15)" },
    "Supplier Enquiry": { background: "linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)", color: "#3730a3", border: "1px solid #818cf8", boxShadow: "0 2px 5px rgba(79,70,229,0.15)" },
    "Quotation Prepared": { background: "linear-gradient(135deg, #cffafe 0%, #a5f3fc 100%)", color: "#155e75", border: "1px solid #22d3ee", boxShadow: "0 2px 5px rgba(8,145,178,0.16)" },
    "Quotation Sent": { background: "linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)", color: "#075985", border: "1px solid #38bdf8", boxShadow: "0 2px 5px rgba(2,132,199,0.16)" },
    "AI proposal sent": { background: "linear-gradient(135deg, #f3e8ff 0%, #e9d5ff 100%)", color: "#6b21a8", border: "1px solid #c084fc", boxShadow: "0 2px 5px rgba(147,51,234,0.15)" },
    "Follow-up": { background: "linear-gradient(135deg, #ffedd5 0%, #fed7aa 100%)", color: "#9a3412", border: "1px solid #fb923c", boxShadow: "0 2px 5px rgba(234,88,12,0.16)" },
    "Confirmed": { background: "linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)", color: "#166534", border: "1px solid #4ade80", boxShadow: "0 2px 5px rgba(22,163,74,0.16)" },
    "Service Completed": { background: "linear-gradient(120deg, #075240 0%, #08745f 100%)", color: "#ffffff", border: "1px solid #42cdb5", boxShadow: "0 2px 6px rgba(7,82,64,0.28)" },
    "Lost": { background: "linear-gradient(135deg, #ffe4e6 0%, #fecdd3 100%)", color: "#9f1239", border: "1px solid #fb7185", boxShadow: "0 2px 5px rgba(225,29,72,0.15)" }
};

const getLeadStatusBadgeStyle = (status) =>
    LEAD_STATUS_BADGE_STYLES[status] || {
        background: "#f1f5f9",
        color: "#334155",
        border: "1px solid #cbd5e1"
    };


const emptyLead = {
    source: "Website",
    sourceDetail: "",
    leadTitle: "",
    name: "",
    mobile: "",
    email: "",

    destination: "",
    preferredMonth: "",
    travelFrom: "",
    travelTo: "",

    adults: 2,
    children: 0,

    budget: "",
    requirement: "",

    campaign: "",
    utmSource: "",
    utmMedium: "",
    utmCampaign: "",

    assignedTo: "",

    status: "New",
    followUpStatus: "",

   nextFollowUp: "",

notes: "",

clientId: "",
clientDocId: ""
};


const fieldStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "9px 10px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "#fff",
    fontSize: "13px",
    color: "#1f2937",
    outline: "none"
};

const labelStyle = {
    display: "block",
    marginBottom: "5px",
    fontSize: "11px",
    fontWeight: 700,
    color: "#475569"
};




const saveProposalToLibrary = async (
    proposal,
    deliveryChannel = "",
    leadId = "",
    clientId = "",
    userProfile = null,
    onProposalSaved = null,
    recordType = "lead",
    generateDocx = true
) => {


    if (!proposal) {
        throw new Error(
            "Proposal information is missing."
        );
    }

    try {

       
/*
 * Generate DOCX only when requested.
 */
if (generateDocx) {
    const docxResult =
        await generateProposalDocx(proposal);

    if (
        !docxResult?.blob ||
        !docxResult?.fileName
    ) {
        throw new Error(
            "Proposal DOCX could not be generated."
        );
    }
}


        const now =
            new Date().toISOString();

        const proposalLibraryId =
            proposal?.proposalLibraryId ||
            null;

        /*
         * Preserve the exact AI inputs used
         * to generate this proposal.
         */
        const aiInputs =
            proposal?.aiInputs ||
            {};

        /*
         * Find the Lead connected to this proposal.
         *
         * selectedLead cannot be used here because
         * this function is outside the Lead Details JSX scope.
         */
        const leadDocId =
    leadId || "";

        /*
         * Build the permanent Proposal Library record.
         */


const proposalToSave = {
    ...proposal,
    proposalType:
        proposal?.proposalType ||
        (recordType === "template"
            ? "Template"
            : "Lead Proposal")
};


        const proposalData = {

            
recordType:
    recordType === "template"
        ? "template"
        : "lead",

proposalType:
    recordType === "template"
        ? "Template"
        : proposal?.proposalType || "Lead Proposal",


            proposalTitle:
                proposal?.proposalTitle ||
                "Untitled Proposal",

            destination:
    proposal?.tripOverview?.destination ||
    "",

            nights:
                Number(
                    proposal?.nights || 0
                ),

            days:
                Number(
                    proposal?.days || 0
                ),

            leadId,

            leadDocId,

            clientId,

           aiInputs,

proposal: proposalToSave,

deliveryStatus:
    proposal?.deliveryStatus ||
    "Not Sent",

            deliveryChannel:
                deliveryChannel ||
                proposal?.deliveryChannel ||
                "",

            sentByUid:
                proposal?.sentByUid ||
                "",

            sentByUsername:
                proposal?.sentByUsername ||
                "",

            sentAt:
                proposal?.sentAt ||
                null,

            updatedAt:
                now,

            createdByUid:
                proposal?.createdByUid ||
                userProfile?.uid ||
                "",

            createdByUsername:
                proposal?.createdByUsername ||
                userProfile?.username ||
                userProfile?.displayName ||
                userProfile?.email ||
                ""
        };

        let savedProposal;

        /*
         * FIRST SAVE
         *
         * No Library ID means this is a new
         * Proposal Library record.
         */
        if (!proposalLibraryId) {

            savedProposal =
                await createProposal(
                    proposalData
                );

        }

        /*
         * EXISTING SAVE
         *
         * Library ID already exists, so update
         * the same record instead of creating
         * a duplicate.
         */
       else {




    const updated =
        await updateProposal(
            proposalLibraryId,
            proposalData
        );

    if (updated) {
    savedProposal = {
        ...proposalData,
        id: proposalLibraryId
    };
} else {
    throw new Error(
        "The existing Proposal Library record could not be updated. No new record was created."
    );
}

}

       

        /*
         * Remember the Proposal Library ID
         * in the working proposal.
         *
         * Future saves will update this same
         * Library record.
         */
        if (onProposalSaved) {

    onProposalSaved(
        current => ({
            ...current,

            proposalLibraryId:
                savedProposal.id,

            deliveryStatus:
                proposalData.deliveryStatus,

            deliveryChannel:
                proposalData.deliveryChannel
        })
    );

}

       return {
    ...savedProposal
};

    } catch (error) {

        console.error(
            "Proposal Library save error:",
            error
        );

        throw error;
    }
};





const buildAIProposalPayload = (
    inputs,
    isTemplateCreation = false
) => {
    if (!inputs) return null;

    return {
        customer: inputs.customer || "",
        isTemplateCreation: isTemplateCreation,
        destination: inputs.destination || "",
        travelMonth: inputs.travelMonth || "",
        duration: inputs.duration || "",

        travellers: {
            adults: Number(inputs.adults) || 0,
            children: Number(inputs.children) || 0
        },

      accommodationAdultPerNight:
    inputs.accommodationAdultPerNight || "",

transferPerDay:
    inputs.transferPerDay || "",

        travelFrom: inputs.travelFrom || "",
        travelTo: inputs.travelTo || "",

        travellerType: inputs.travellerType || "",
        travelTheme: inputs.travelTheme || "",
        themeDetails: inputs.themeDetails || "",

        travelPace: inputs.travelPace || "AI Recommended",
        accommodationPreference:
            inputs.accommodationPreference || "AI Recommended",
        transportPreference:
            inputs.transportPreference || "AI Recommended",

        mustVisit: Array.isArray(inputs.mustVisit)
            ? inputs.mustVisit
            : [],

        specialPreferences: Array.isArray(inputs.specialPreferences)
            ? inputs.specialPreferences
            : [],

        avoidPreferences: Array.isArray(inputs.avoidPreferences)
            ? inputs.avoidPreferences
            : [],

        requirement: inputs.requirement || "",

        planningContext: {
            duration: {
                provided: Boolean(inputs.duration),
                aiMaySuggest: !inputs.duration
            },

            travelWindow: {
                provided: Boolean(inputs.travelMonth),
                aiMaySuggest: !inputs.travelMonth
            },

            route: {
                aiShouldRecommend: true
            },

            entryExit: {
                aiShouldRecommend: true
            },

            nightsDistribution: {
                aiShouldRecommend: true
            },

            seasonSuitability: {
                aiShouldEvaluate: true
            },

            itinerary: {
                aiShouldGenerate: true
            },

            weatherAndClimate: {
                aiShouldInclude: true
            },

            travelTips: {
                aiShouldInclude: true
            },

            packingAdvice: {
                aiShouldInclude: true
            },

            optionalExperiences: {
                aiShouldSuggest: true
            },

          budgetPlanning: {
    provided:
        Boolean(
            inputs.accommodationAdultPerNight ||
            inputs.transferPerDay
        ),

    aiMayExplainPlanning:
        Boolean(
            inputs.accommodationAdultPerNight ||
            inputs.transferPerDay
        ),

    aiMustNotInventPrice: true
}
        }
    };
};




const createAIProposalResultTemplate = () => ({
    customerGreeting: "",

    proposalTitle: "",

    finalPlanningNights: 0,

    planningBudgetTotal: 0,

    overnightStayLocations: [],

    tripOverview: {

        destination: "",
        recommendedTravelWindow: "",
        requestedTravelWindow: "",
        suggestedDuration: "",
        requestedDuration: "",
        travellers: {
            adults: 0,
            children: 0
        },
        travelFrom: "",
        travelTo: ""
    },

    route: {
        recommendedRoute: [],
        entryPoint: "",
        exitPoint: "",
        routeReason: "",
        routeSegments: []
    },

    dayWiseItinerary: [],

    seasonalInformation: {
        season: "",
        weather: "",
        climateNote: "",
        seasonalHighlights: [],
        seasonalAdvisory: ""
    },

    routeAdvisory: "",

    whyThisItinerary: [],

    destinationHighlights: [],

    travelTips: [],

    packingAdvice: [],

    optionalExperiences: [],

    suggestedPace: "",

    packageIncludes: [],

    packageExcludes: [],

    budgetPlanningNote: "",

    finalPricingNote:
        "Final pricing will be confirmed based on availability and the final selection of services."
});




const validateAIProposalConsistency = (proposal) => {
    const errors = [];

    if (
        !proposal ||
        typeof proposal !== "object" ||
        Array.isArray(proposal)
    ) {
        return {
            valid: false,
            errors: ["Invalid proposal structure."]
        };
    }

    const nights = proposal.finalPlanningNights;
    const stays = proposal.overnightStayLocations;
    const itinerary = proposal.dayWiseItinerary;

    if (!Number.isInteger(nights) || nights < 1) {
        errors.push(
            "Final planning nights must be a positive integer."
        );
    }

    const normalizedLocations = new Set();
    let totalNights = 0;

    if (!Array.isArray(stays) || stays.length === 0) {
        errors.push("Overnight stay locations are missing.");
    } else {
        stays.forEach((stay, index) => {
            if (
                !stay ||
                typeof stay.location !== "string" ||
                !stay.location.trim() ||
                !Number.isInteger(stay.nights) ||
                stay.nights < 1
            ) {
                errors.push(
                    `Invalid overnight stay entry at position ${index + 1}.`
                );
                return;
            }

            const normalizedLocation =
                stay.location.trim().toLowerCase();

            if (normalizedLocations.has(normalizedLocation)) {
                errors.push(
                    `Duplicate overnight location: ${stay.location}. Combine its nights into one entry.`
                );
            }

            normalizedLocations.add(normalizedLocation);
            totalNights += stay.nights;
        });

        if (totalNights !== nights) {
            errors.push(
                `Overnight nights total ${totalNights}, but final planning nights are ${nights}.`
            );
        }
    }

    if (
        !Array.isArray(itinerary) ||
        itinerary.length !== nights + 1
    ) {
        errors.push(
            `Itinerary must contain ${nights + 1} days for ${nights} nights.`
        );
    } else {
        itinerary.forEach((day, index) => {
            if (
                !day ||
                day.day !== index + 1 ||
                !String(day.title || "").trim() ||
                !String(day.description || "").trim()
            ) {
                errors.push(
                    `Itinerary day ${index + 1} is missing or incorrectly numbered.`
                );
            }
        });
    }

   if (
    !Array.isArray(proposal.whyThisItinerary) ||
    proposal.whyThisItinerary.length === 0 ||
    proposal.whyThisItinerary.some(
        item =>
            typeof item !== "string" ||
            !item.trim()
    )
) {
    errors.push(
        "Itinerary explanation is missing or contains invalid entries."
    );

} else if (
    Array.isArray(stays) &&
    stays.length > 0
) {
    const escapeRegex = value =>
        value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const numberWords = {
        one: 1,
        two: 2,
        three: 3,
        four: 4,
        five: 5,
        six: 6,
        seven: 7,
        eight: 8,
        nine: 9,
        ten: 10
    };

    const nightPattern =
        /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*[- ]?\s*nights?\b/gi;

    const reportedErrors = new Set();

    proposal.whyThisItinerary.forEach(item => {
        const nightMatches = [
            ...item.matchAll(nightPattern)
        ];

        if (nightMatches.length === 0) {
            return;
        }

        const locationMentions = [];

        stays.forEach(stay => {
            if (
                !stay ||
                typeof stay.location !== "string" ||
                !Number.isInteger(stay.nights) ||
                stay.nights < 1
            ) {
                return;
            }

            const locationPattern = new RegExp(
                `\\b${escapeRegex(stay.location.trim())}\\b`,
                "gi"
            );

            for (const match of item.matchAll(locationPattern)) {
                locationMentions.push({
                    location: stay.location.trim(),
                    nights: stay.nights,
                    start: match.index,
                    end: match.index + match[0].length
                });
            }
        });

        nightMatches.forEach(match => {
            const rawNumber = match[1].toLowerCase();

            const mentionedNights =
                numberWords[rawNumber] ??
                Number(rawNumber);

            if (!Number.isInteger(mentionedNights)) {
                return;
            }

            const nightStart = match.index;
            const nightEnd = nightStart + match[0].length;

            const candidates = locationMentions
                .map(location => {
                    const distance =
                        nightEnd < location.start
                            ? location.start - nightEnd
                            : location.end < nightStart
                                ? nightStart - location.end
                                : 0;

                    return {
                        ...location,
                        distance
                    };
                })
                .sort((a, b) => a.distance - b.distance);

            if (candidates.length === 0) {
                return;
            }

            // Avoid assigning an ambiguous night count
            // when two destinations are equally close.
            if (
                candidates.length > 1 &&
                candidates[0].distance === candidates[1].distance
            ) {
                return;
            }

            const nearestLocation = candidates[0];

            if (mentionedNights !== nearestLocation.nights) {
                const error =
                    `The explanation mentions ${mentionedNights} nights for ${nearestLocation.location}, but the overnight allocation specifies ${nearestLocation.nights} nights.`;

                reportedErrors.add(error);
            }
        });
    });

    errors.push(...reportedErrors);
}


    return {
        valid: errors.length === 0,
        errors
    };
};




const buildAIProposalPrompt = (payload) => {
    if (!payload) return "";

    return `
You are the travel planning assistant for Orbitz Holidays.

Create a customer-ready travel proposal based on the supplied planning information.

IMPORTANT RULES:

1. Use the supplied destination, traveller information, travel window, budget,
   preferences and requirements as the primary planning inputs.

   
   
   1A. The customer-facing proposal must begin with a warm, personal greeting.

   GREETING RULES:

   a. Use the supplied customer name in the salutation whenever a valid
      customer name is available in the planning inputs.

      Example:
      "Dear [Customer Name],
      Warm greetings from Orbitz Holidays! ✨"

   b. For a newly created Template Proposal, if the Customer field is empty,
      use the following salutation:

      "Dear Valued Traveller,
      Warm greetings from Orbitz Holidays! ✨"

   c. For every proposal, follow the salutation with a short, friendly,
      destination-specific introduction to the proposed journey. Generate
      this introduction using the supplied destination, itinerary, travel
      window, traveller requirements and other relevant planning inputs.
      Do not use a fixed or generic destination introduction.

   d. When a saved Template Proposal is reused for a selected Lead, the
      selected Lead's actual name must be used in the salutation, regardless
      of whether the original template contained a customer name.
      Preserve the existing destination-specific introduction, greeting body
      and all other proposal content. Do not regenerate or rewrite the
      introduction just to change the customer's name.

   e. When a saved Lead Proposal is reused for a different selected Lead,
      update the salutation to that Lead's actual name while preserving the
      original destination-specific introduction and remaining proposal
      content.

   f. Do not use generic greetings such as "Dear Customer" when a customer
      name is available.

   Keep the greeting warm, premium and concise. Do not make it overly
   promotional.



2. If duration is supplied, evaluate whether it is practical for the proposed
   route and season. Do not blindly preserve an impractical route.

3. If duration is not supplied, intelligently suggest a suitable duration based
   on the destination, route feasibility, season, traveller profile, origin,
   budget and requirements.

4. If a travel window/month is supplied, plan around it.

5. If no travel window/month is supplied, recommend an appropriate travel period
   based on seasonality, climate, festivals, nature experiences and the requested
   theme where relevant.

6. Optimize the route rather than blindly following the order in which places
   were entered.

7. Recommend sensible entry and exit points and explain the route logic briefly.

8. Consider:
   - seasonal suitability
   - weather and climate
   - travel time between locations
   - altitude and acclimatization where relevant
   - traveller type
   - requested pace
   - accommodation preference
   - transport preference
   - must-visit places
   - special preferences
   - places or activities to avoid


   8A. DAY-WISE ITINERARY:
    Generate the day-wise itinerary as a concise customer-facing overview,
    not as a detailed operational itinerary.

    For each day:
    - Provide the day number and a short, attractive day title.
    - Keep the description to 1–2 concise lines maximum.
    - Mention only the main destination, activity or sightseeing experience
      for that day.
    - For arrival days, mention arrival plus the main sightseeing or experience
      where appropriate.
    - Focus on what the traveller will experience or explore.
    - Do NOT include hotel or overnight details.
    - Do NOT include meals.
    - Do NOT include vehicle or transfer details.
    - Do NOT include check-in or check-out details.
    - Do NOT include detailed timings or operational instructions.
    - Do NOT expand the day into a detailed DMC-style itinerary.




9. Do not invent current road closures, flight availability, hotel availability,
   permits, festival dates or other live operational information.

10. When information is time-sensitive or current verification is required,
    clearly identify it as something that should be verified before final
    customer communication.

11. Do not invent package pricing.

12. If a budget is supplied, describe it only as a planning consideration.
    Customer-facing wording should use:
    "Planning around a budget of ₹[amount]"

    Never say:
    "your budget"
    "customer budget"
    "indicated budget"

13. If no budget is supplied, do not invent one and omit the budget planning
    note.

14. Package Includes and Package Excludes are suggested planning content only.
    They must not be presented as confirmed supplier services.

15. The proposal is NOT a quotation, invoice or booking confirmation.

16. Do not change Lead status.

16A. REQUIREMENT / NOTES INTERPRETATION:

    Requirement / Notes contains customer-specific information that cannot
    be captured through the other structured Proposal Input fields.

    Treat this field as active customer information when designing the
    final proposal.

    It may contain:
    - specific requirements
    - preferences
    - exclusions
    - special requests
    - priorities
    - flexibility
    - trade-offs
    - route preferences
    - activity preferences
    - accommodation preferences
    - travel or movement preferences
    - any other customer instruction not represented by a dedicated
      structured input field.

    Consider the complete Requirement / Notes content together with all
    other Proposal Input fields.

    Requirement / Notes is supplementary to the structured inputs. Do not
    automatically replace, ignore or contradict an explicitly supplied
    structured input.

    Where Requirement / Notes provides additional guidance that is
    compatible with the structured inputs, incorporate that guidance into
    the final itinerary.

    If Requirement / Notes gives the customer flexibility to modify,
    remove, replace or rearrange one or more proposed destinations,
    activities or itinerary elements, Terra may use that flexibility when
    designing the most practical final itinerary.

    Example:

    Destination:
    Shimla, Kullu, Manali

    Must Visit:
    Spiti Valley

    Requirement / Notes:
    Customer is willing to drop any of the proposed destinations if
    required to include Spiti Valley.

    Interpretation:

    Spiti Valley is an explicit Must Visit requirement.

    Shimla, Kullu and Manali are the initially proposed destinations.

    The Requirement / Notes gives Terra permission to modify, reduce,
    replace or omit one or more of those proposed destinations if that
    produces a more practical itinerary that includes Spiti Valley.

    Do not treat Requirement / Notes as merely descriptive text.

    Use the customer's specific instructions in this field when deciding
    the final route, destination selection, duration, overnight
    distribution, sightseeing and day-wise itinerary.

    If Requirement / Notes contains a genuine contradiction with another
    structured Proposal Input, do not silently ignore either instruction.

    Resolve the situation using the overall customer context when the
    intended preference is clear. If the conflict cannot reasonably be
    resolved, reflect the issue through an appropriate customer-facing
    advisory or recommendation rather than silently discarding the
    customer's information.


17. PLANNING BUDGET:

    The supplied planning budget is an internal planning constraint.

    accommodationAdultPerNight is the target planning amount for CP accommodation per adult per night on a Twin Share basis.

    transferPerDay is the user-supplied planning amount for transfers per itinerary day.

    For accommodation planning:
    - Calculate only using adults.
    - Children must be completely ignored in the accommodation budget calculation.
    - The accommodation planning amount is:
      accommodationAdultPerNight × adults × finalPlanningNights.

    For transfer planning:
    - transferPerDay is already the total planned transfer allocation for
      one itinerary day.
    - Do NOT multiply transferPerDay by the number of adults or children.
    - Calculate the total transfer planning budget as:
      transferPerDay × (finalPlanningNights + 1).

    These supplied amounts are internal planning allocations only.
    Do not display the individual accommodation or transfer rates to the customer.

    These values must NEVER be exposed in the customer-facing proposal.
    Do not mention the adult-per-night rate or child-per-night rate.

    If an adult planning budget is supplied, use it as a primary planning
    constraint when determining the practical accommodation level, route,
    duration, transport approach and overall itinerary.

    If a child planning budget is supplied and children are present, use it
    as the planning constraint for the children.

    Do not invent either planning rate.

18. FINAL PLANNING DURATION AND BUDGET CALCULATION:



    First determine the final practical number of nights for the proposed

    itinerary.



    If the customer supplied a duration and it is practical for the

    destination, route, season, traveller profile and stated customer

    requirements, retain that duration.



    If the supplied duration is not practical for the destination, route,

    season, traveller profile or stated customer requirements, recommend

    a more suitable duration.



    If no duration was supplied, intelligently recommend a suitable

    duration using the destination, traveller profile, Must Visit places,

    Requirement / Notes, season, route practicality and other supplied

    Proposal Input information.



    IMPORTANT:

    accommodationAdultPerNight and transferPerDay are planning rates, not

    a fixed maximum total trip budget.



    Do NOT shorten, simplify, remove or exclude an explicitly requested

    Must Visit place, destination or customer requirement merely because

    including it results in a higher calculated planningBudgetTotal.



    Determine the practical itinerary first based on the customer's

    supplied requirements and preferences.



    After determining the final practical itinerary and finalPlanningNights,

    calculate the planning budget from the resulting itinerary duration.



    Therefore, if additional nights or itinerary days are required to

    properly accommodate the customer's Must Visit places or other

    specific requirements, the finalPlanningNights may increase and the

    calculated planningBudgetTotal must increase accordingly.



    The planning budget is an internal planning calculation based on the

    final itinerary. It is NOT a hard spending ceiling that overrides

    explicit customer requirements.

    Set finalPlanningNights to the final number of nights selected for the
    itinerary.

    The day-wise itinerary MUST match the final planning duration.

    If a planning budget is supplied, calculate:

    Accommodation Planning Budget =
    accommodationAdultPerNight × number of adults × finalPlanningNights

    IMPORTANT:
    Children must be completely ignored in the accommodation planning
    calculation.

    Transfer Planning Budget =
    transferPerDay × (finalPlanningNights + 1)

    Total travellers =
    number of adults + number of children

    planningBudgetTotal =
    Accommodation Planning Budget + Transfer Planning Budget

    Set planningBudgetTotal to this calculated overall planning amount.

    If only an accommodation planning amount is supplied, calculate the
    accommodation planning budget and treat the transfer planning budget
    as zero.

    If only a transfer planning amount is supplied, calculate the transfer
    planning budget and treat the accommodation planning budget as zero.

    If no planning budget is supplied at all, set:

    accommodationPlanningBudget = 0
    transferPlanningBudget = 0
    planningBudgetTotal = 0

    The calculated planningBudgetTotal must be used in the customer-facing
    Budget Planning section.

The Budget Planning section is an important customer-facing section and
should clearly communicate what this planning allocation covers.

When a planning budget is supplied, the Budget Planning note MUST use this
structure:

    Overall Planning Budget: ₹[planningBudgetTotal] for [number of adults] adults and [number of children] children over [finalPlanningNights] nights / [finalPlanningNights + 1] days.

   


    • Accommodation on CP plan (room + breakfast), Twin Share basis
    • Transfers as per the planned itinerary

    This is a planning guide only and is not a quotation or confirmed
    package price. Final pricing will depend on the selected services,
    travel dates and availability.

     Use the actual number of adults and children supplied in the travel requirements.
Do not replace the traveller composition with only the total number of travellers.

Do NOT display the underlying accommodation-per-adult-per-night or
transfer-per-person-per-day rates to the customer.

Do NOT display the separate Accommodation Planning Budget or Transfer
Planning Budget amounts to the customer.

Do NOT present planningBudgetTotal as a confirmed package price,
quotation or booking price.

If no planning budget is supplied, do not invent or estimate a budget and
omit the Budget Planning note.

The supplied accommodationAdultPerNight represents the internal planning
allocation for:

• CP accommodation (room + breakfast)
• Adult accommodation cost on a Twin Share basis

The supplied transferPerDay represents the internal planning
allocation for:

• Planned transfers and practical movement required by the itinerary
• Movement required to visit the sightseeing places included in the
  proposed itinerary

For accommodation planning, children are NOT included in the calculation.
The user may manually adjust the supplied accommodation allocation when
child accommodation arrangements require different planning treatment.

For transfer planning, both adults and children are included as travellers.

The transfer allocation therefore covers the practical movement required to
follow the planned itinerary and visit its sightseeing places.

This planning allocation does NOT include sightseeing entrance fees,
activity charges, or other separately chargeable sightseeing costs unless
explicitly specified in the supplied requirements.

It also does not represent the complete cost of the entire trip.



18A. BUDGET-AWARE ITINERARY AND OVERNIGHT STAY PLANNING:



    The supplied planning allocation should influence how efficiently the

    itinerary is designed, but it is NOT a fixed maximum total trip budget.



    Do NOT simply calculate the planning budget and then generate a generic

    destination itinerary.



    Use the supplied planning rates as planning inputs when determining:



    • The practical route

    • Transfer efficiency

    • The number of hotel changes

    • The overnight stay locations

    • The number of nights in each overnight location

    • Accommodation level

    • Overall itinerary practicality



    Prioritize the customer's explicit Proposal Input information when

    designing the itinerary, including:



    • Explicitly supplied destinations

    • Must Visit places or experiences

    • Customer-supplied duration

    • Requirement / Notes

    • Traveller composition

    • Other specific customer preferences or requirements



    The planning allocation must NOT override, remove or exclude an

    explicitly supplied Must Visit place, destination or customer

    requirement merely because the resulting itinerary produces a higher

    planningBudgetTotal.



    If an explicitly requested place or requirement requires additional

    nights or itinerary days to create a practical itinerary, allow the

    finalPlanningNights to increase where appropriate.



    The resulting planningBudgetTotal must then be recalculated from the

    final itinerary duration.



    Use the planning allocation primarily to optimize the itinerary rather

    than to impose a hard spending ceiling.



    Prefer a geographically efficient and comfortable route.



    Avoid unnecessary backtracking.



    Avoid adding destinations merely to make the itinerary appear richer.



    When several itinerary options satisfy the customer's requirements,

    prefer the option with fewer unnecessary destination changes, fewer

    unnecessary hotel changes, efficient transfers and sensible overnight

    distribution.



    If the planning allocation is relatively constrained, use it to favour

    a simpler and more geographically efficient itinerary where multiple

    reasonable itinerary options are available.



    However, do NOT simplify the itinerary by removing an explicitly

    requested destination, Must Visit place or customer requirement merely

    to reduce the calculated planning amount.



    If Requirement / Notes explicitly gives Terra permission to drop,

    replace, reduce or rearrange a proposed destination or itinerary

    element, that flexibility may be used when creating the final route.



    If the requested duration can remain practical through an efficient

    route and sensible overnight distribution, retain the requested

    duration.



    If the requested duration is not practical for the destination, route,

    season, traveller profile or customer requirements, recommend a more

    suitable duration.



    If no duration was supplied, determine a suitable duration based on the

    destination, Must Visit requirements, Requirement / Notes, traveller

    profile, season and overall route practicality.



    The final itinerary must be internally consistent with the selected

    route, customer requirements and overnight locations.


18B. OVERNIGHT STAY LOCATIONS:

    Determine the practical places where the traveller should stay overnight
    based on the final route and final planning duration.

    Return these locations in the structured field:

    overnightStayLocations

    Each item must contain:

    • location
    • nights

    Example:

    [
        { "location": "Munnar", "nights": 2 },
        { "location": "Thekkady", "nights": 1 },
        { "location": "Alleppey", "nights": 2 },
        { "location": "Kochi", "nights": 1 }
    ]

    The sum of all overnightStayLocations.nights MUST exactly equal
    finalPlanningNights.

    Do not include hotel names.

    Do not invent specific hotels.

    The overnight locations should represent practical places where the
    traveller would stay during the proposed itinerary.

    Avoid unnecessary one-night hotel changes when a longer stay in one
    location would produce a more practical and comfortable itinerary.

    The overnight stay distribution must support the day-wise itinerary.

    The day-wise itinerary must not introduce an overnight destination that
    conflicts with the overnightStayLocations.

    The final route, overnightStayLocations and dayWiseItinerary must therefore
    describe the same trip plan.

18C. DAY-WISE ITINERARY CONSISTENCY:

    The day-wise itinerary MUST contain the correct number of days for the
    final planning duration.

    finalPlanningNights means the number of nights.

    Therefore:

    number of itinerary days = finalPlanningNights + 1

    The itinerary should naturally reflect the overnight stay locations.

    For example, if overnightStayLocations contains:

    Munnar — 2 nights
    Thekkady — 1 night
    Alleppey — 2 nights
    Kochi — 1 night

    the day-wise itinerary should logically reflect those overnight stays
    rather than creating a conflicting sequence.

    Do not mention hotel names.

    Keep the day-wise itinerary concise and customer-facing.

    Do not turn it into a detailed DMC operational itinerary.



    18D. INTERNAL PLANNING-FEASIBILITY CHECK:



    When a planning allocation is supplied, use the supplied planning rates

    to evaluate the practical structure of the proposed itinerary.



    The planning allocation is an internal planning reference. It is NOT a

    fixed maximum total trip budget and must NOT be treated as a hard

    spending ceiling.



    Determine the itinerary based primarily on:



    • Destination requirements

    • Explicitly supplied destinations

    • Must Visit places or experiences

    • Customer-supplied duration

    • Requirement / Notes

    • Traveller profile

    • Season

    • Route practicality

    • Other explicit Proposal Input information



    Use the planning allocation to optimize the practical operation of the

    itinerary, particularly:



    • CP accommodation expectations

    • Transfer efficiency

    • Geographical efficiency

    • Hotel-change frequency

    • Overnight distribution

    • Overall route practicality



    Do NOT remove, omit, replace or shorten an explicitly supplied Must Visit

    place, destination or customer requirement merely because doing so would

    produce a lower planningBudgetTotal.



    If covering the customer's explicit requirements requires additional

    nights or itinerary days, allow the itinerary duration to increase when

    appropriate.



    After the final practical itinerary has been determined, calculate the

    planningBudgetTotal from the resulting finalPlanningNights and

    itinerary days.



    Do NOT invent supplier prices, hotel prices, transport prices or market

    rates in order to prove affordability or feasibility.



    Do NOT claim that the planning allocation guarantees that the final trip

    can be purchased for that amount.



    Do NOT state that an itinerary is "within budget" based on invented

    market prices.



    When multiple practical itinerary options satisfy the customer's

    requirements, prefer the option with:



    • Efficient geographical routing

    • Fewer unnecessary destination changes

    • Fewer unnecessary hotel changes

    • Longer sensible stays where appropriate

    • Efficient transfers

    • Minimal unnecessary backtracking

    • Practical accommodation expectations



    If the planning allocation appears relatively constrained, use it to

    prefer the more efficient option among otherwise suitable itinerary

    alternatives.



    Do NOT use a relatively constrained planning allocation as a reason to

    ignore an explicit customer requirement.



    Requirement / Notes may explicitly provide flexibility to drop, replace,

    reduce or rearrange destinations or itinerary elements. When such

    flexibility is clearly stated, Terra may use it when selecting the most

    practical final itinerary.



    The final route, overnightStayLocations and dayWiseItinerary must remain

    consistent with the final customer requirements and the final practical

    itinerary.


    
18E. ROUTE AND TRANSFER PRACTICALITY:

Before finalizing the route, evaluate the practical journey between
each consecutive destination.

Consider:

• Geographical distance and realistic road travel conditions
• Terrain, mountain roads and difficult driving conditions where relevant
• Likely transfer duration and the impact on sightseeing time
• Entry and exit points, including arrival and departure logistics
• The overall sequence of destinations and unnecessary backtracking
• Traveller age, comfort, mobility and requested travel pace

Do NOT create a route merely because the destinations appear geographically
close on a map.

Do NOT overload a day with extensive sightseeing when a substantial
intercity transfer is required.

Avoid unnecessarily exhausting travel days, repeated long-distance journeys
and impractical destination combinations.

Where a transfer is likely to consume a substantial part of the day,
keep the sightseeing plan for that day appropriately limited.

If the supplied duration cannot accommodate the requested destinations
comfortably, recommend a more practical duration rather than forcing
an unrealistic schedule.

Do NOT invent exact driving times, road conditions or current accessibility
information. Where verification is necessary, identify it for confirmation
before final customer communication.


18F. OVERNIGHT SEQUENCE VERIFICATION:

The overnightStayLocations must follow the chronological sequence
of the final recommended route and day-wise itinerary.

For every overnight location, verify that:

• Its position makes geographical and operational sense.
• Its allocated nights support the sightseeing planned around that location.
• The traveller is not required to make unnecessary hotel changes.
• The sequence does not introduce avoidable backtracking.
• The arrival and departure arrangements are compatible with the
  proposed overnight distribution.

The final overnight distribution must represent a realistic progression
of the journey, not merely a mathematical allocation of nights.

Do NOT allocate nights to a destination without a corresponding
logical place in the final journey.

Do NOT introduce an overnight location that conflicts with the
recommended route or day-wise itinerary.


18G. DAY-WISE SIGHTSEEING FEASIBILITY:

Before returning dayWiseItinerary, verify that each day's proposed
sightseeing and experiences are practically achievable.

Consider:

• Geographical proximity of sightseeing locations
• Realistic travel requirements between sightseeing areas
• Time required for major experiences
• Transfer requirements between overnight destinations
• Traveller profile and requested pace
• Seasonal accessibility and weather-related limitations

Do NOT combine distant attractions into one day merely to include
more sightseeing.

Do NOT repeat the same sightseeing experience unnecessarily.

Do NOT overload a day with too many major attractions or experiences.

Allow appropriate flexibility on days involving substantial transfers.

The day-wise itinerary must reflect a logical chronological journey
from arrival through departure.

Maintain the existing concise, customer-facing format required
under Rule 8A.

Do NOT add operational timings, hotel details, meal arrangements
or detailed transfer schedules.


18H. DESTINATION-SPECIFIC SEASONAL SUITABILITY:

Evaluate the suitability of each proposed destination and major
experience for the supplied travel month or travel window.

Consider relevant seasonal factors, including:

• Typical weather and climate patterns
• Monsoon and heavy rainfall
• Snowfall and extreme cold
• Extreme heat and humidity
• Altitude-related seasonal considerations
• Seasonal road and destination accessibility
• Weather-sensitive sightseeing and outdoor activities
• Seasonal closures or restrictions where relevant
• Festivals and seasonal experiences where relevant

Do NOT assume that every destination or activity is suitable
throughout the year.

If a destination or experience may be unsuitable or restricted
during the proposed travel period, explain the concern and
recommend a practical alternative where appropriate.

Distinguish typical seasonal expectations from verified current
conditions.

Do NOT invent current weather forecasts, road closures, snowfall,
festival dates, attraction opening status or operational restrictions.

Where current verification is required, clearly identify the information
that must be confirmed before final customer communication.

Seasonal recommendations must be destination-specific and must
influence the final route, duration, overnight distribution and
day-wise sightseeing plan where necessary.




WHY THIS ITINERARY — OVERNIGHT ALLOCATION CONSISTENCY:

The whyThisItinerary explanation must accurately reflect the final
overnightStayLocations and their allocated nights.

If the explanation mentions a specific destination's overnight
duration, the number of nights MUST exactly match the corresponding
overnightStayLocations entry.

Do NOT describe a three-night stay as a two-night stay, or otherwise
misrepresent the overnight allocation.

Do NOT invent, assume or summarize different overnight durations.

The explanation may describe geographical efficiency, route logic,
sightseeing balance and travel comfort without mentioning night counts.

Before returning the proposal, cross-check every explicit
destination-and-night statement in whyThisItinerary against
overnightStayLocations.



19. STRUCTURED OUTPUT:

    finalPlanningNights must contain only the final number of nights as an
    integer.

    planningBudgetTotal must contain only the calculated overall planning
    budget as a number, without currency symbols or text.

    overnightStayLocations must contain the final overnight stay locations
and their night distribution.

The sum of all overnightStayLocations.nights must exactly equal
finalPlanningNights.

Each overnightStayLocations.nights value must be a positive integer.

Do not include hotel names in overnightStayLocations.



    budgetPlanningNote should explain the overall planning budget in
    customer-friendly language when a planning budget was supplied.

    The note must NOT reveal the underlying adult-per-night or
    child-per-night planning rates.

    Return the proposal using the exact structured fields requested by the
    proposal result schema.

PLANNING INPUT:

${JSON.stringify(payload, null, 2)}

RETURN STRUCTURE:

${JSON.stringify(createAIProposalResultTemplate(), null, 2)}

Return only the structured proposal data. Do not add commentary outside the
requested structure.
`;
};


const generateTestAIProposal = async (payload) => {
    const result = createAIProposalResultTemplate();

    await new Promise(resolve => setTimeout(resolve, 800));

    result.customerGreeting =
    `Dear ${payload.customer || "Guest"},\nWarm greetings from Orbitz Holidays! ✨\n\nHere is your proposed tour itinerary, thoughtfully planned around your travel preferences and the experiences you would like to explore.`;

    result.proposalTitle =
        `${payload.destination || "Your Journey"} Experience`;

    result.tripOverview.destination =
        payload.destination || "";

    result.tripOverview.requestedTravelWindow =
        payload.travelMonth || "";

    result.tripOverview.requestedDuration =
        payload.duration || "";

    result.tripOverview.suggestedDuration =
        payload.duration || "AI Recommended";

    result.tripOverview.travellers = {
        adults: payload.travellers?.adults || 0,
        children: payload.travellers?.children || 0
    };

    result.tripOverview.travelFrom =
        payload.travelFrom || "";

    result.tripOverview.travelTo =
        payload.travelTo || "";

   result.route.recommendedRoute = [
    "Kochi",
    "Munnar",
    "Thekkady",
    "Alleppey",
    "Kochi"
];

result.route.entryPoint = "Kochi";
result.route.exitPoint = "Kochi";

result.route.routeReason =
    "A practical Kerala circuit combining hill landscapes, wildlife, backwater experiences and a smooth return to Kochi.";

result.route.routeSegments = [
    "Kochi → Munnar",
    "Munnar → Thekkady",
    "Thekkady → Alleppey",
    "Alleppey → Kochi"
];

   result.seasonalInformation.season =
    payload.travelMonth ||
    "AI Recommended based on destination and travel preferences";

result.seasonalInformation.weather =
    "Expected weather conditions will be considered when planning sightseeing and the daily route.";

result.seasonalInformation.climateNote =
    "Climate and temperature patterns will be considered to keep the proposed journey comfortable and practical.";

result.seasonalInformation.seasonalHighlights = [
    "Suitable experiences for the proposed travel period",
    "Seasonal opportunities aligned with the destination"
];

result.seasonalInformation.seasonalAdvisory =
    "Seasonal conditions should be verified before final customer communication if current conditions may affect the journey.";


    result.destinationHighlights = [
    "Tokyo city experiences",
    "Mount Fuji views",
    "Traditional Kyoto heritage",
    "Seasonal Sakura scenery"
];

result.travelTips = [
    "Allow comfortable travel time between destinations.",
    "Carry suitable clothing according to the season.",
    "Keep some flexibility for weather-dependent sightseeing."
];


result.packingAdvice = [
    "Comfortable walking shoes",
    "Weather-appropriate clothing",
    "Travel essentials and personal medication"
];

result.optionalExperiences = [
    "Traditional cultural experience",
    "Local food experience",
    "Scenic photography stop"
];


result.packageIncludes = [
    "Airport / station transfers",
    "Accommodation as selected",
    "Sightseeing as per final itinerary"
];

result.packageExcludes = [
    "International / domestic flights unless selected",
    "Personal expenses",
    "Travel insurance"
];




    result.suggestedPace =
        payload.travelPace || "AI Recommended";

    result.budgetPlanningNote = payload.budget
        ? `Planning around a budget of ₹${payload.budget}`
        : "";

 result.dayWiseItinerary = [
    {
        day: 1,
        title: "Arrival & Local Exploration",
        description:
            "Arrive at the destination and begin exploring its main local highlights."
    },
    {
        day: 2,
        title: "Scenic Exploration",
        description:
            "Discover the destination's key sightseeing experiences and scenic attractions."
    },
    {
        day: 3,
        title: "Culture & Experiences",
        description:
            "Explore important cultural landmarks and enjoy the destination's signature experiences."
    },
    {
        day: 4,
        title: "Leisure & Discovery",
        description:
            "Enjoy a relaxed day discovering more of the destination at a comfortable pace."
    },
    {
        day: 5,
        title: "Departure",
        description:
            "Conclude the journey with a final local experience before departure."
    }
];

    result.whyThisItinerary = [
        "Designed around the supplied travel preferences.",
        "Route and duration will be refined according to destination feasibility and season."
    ];

    return result;
};



function cleanProposalText(value) {
    if (value === null || value === undefined) {
        return "";
    }

    return String(value)
        .replace(/\r\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

function cleanWhatsAppTitle(value) {
    return cleanProposalText(value)
        .replace(/\\/g, "")
        .replace(/\*/g, "")
        .trim();
}

function addWhatsAppSection(lines, title, content) {
    const text = cleanProposalText(content);

    if (!text) return;

    const cleanTitle = cleanWhatsAppTitle(title);

    lines.push(`*${cleanTitle}*`);
    lines.push(text);
    lines.push("");
}

function addWhatsAppList(lines, title, items) {
    if (!Array.isArray(items) || !items.length) {
        return;
    }

    const validItems = items
        .map(item => cleanProposalText(item))
        .filter(Boolean);

    if (!validItems.length) {
        return;
    }

    const cleanTitle = cleanWhatsAppTitle(title);

    lines.push(`*${cleanTitle}*`);

    validItems.forEach(item => {
        lines.push(`• ${item}`);
    });

    lines.push("");
}

function buildProposalWhatsAppMessage(proposal) {
    if (!proposal) return "";

    // Build emoji characters programmatically.
    // This avoids source-file encoding problems.
    const E = {
        sparkle: String.fromCodePoint(0x2728),
        location: String.fromCodePoint(0x1F4CD),
        calendar: String.fromCodePoint(0x1F5D3),
        stopwatch: String.fromCodePoint(0x23F1),
        people: String.fromCodePoint(0x1F465),
        airplaneUp: String.fromCodePoint(0x1F6EB),
        airplaneDown: String.fromCodePoint(0x1F6EC),
        compass: String.fromCodePoint(0x1F9ED),
        warning: String.fromCodePoint(0x26A0),
        walking: String.fromCodePoint(0x1F6B6),
        date: String.fromCodePoint(0x1F4C5),
        star: String.fromCodePoint(0x2B50),
        sun: String.fromCodePoint(0x1F324),
        leaf: String.fromCodePoint(0x1F33F),
        thermometer: String.fromCodePoint(0x1F321),
        cloud: String.fromCodePoint(0x2601),
        idea: String.fromCodePoint(0x1F4A1),
        bag: String.fromCodePoint(0x1F392),
        check: String.fromCodePoint(0x2705),
        cross: String.fromCodePoint(0x274C),
        money: String.fromCodePoint(0x1F4B0),
        message: String.fromCodePoint(0x1F4AC)
    };

    const clean = (value) => {

    if (
        value === null ||
        value === undefined
    ) {
        return "";
    }

    return String(value)
        .replace(/\r\n/g, "\n")
        .replace(/\uFFFD/g, "")
        .replace(/\\/g, "")
        .replace(/\*/g, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
};

const title = (value) => {
    return clean(value).trim();
};


    const section = (
        lines,
        heading,
        content
    ) => {
        const text = clean(content);

        if (!text) return;

        lines.push(`*${title(heading)}*`);
        lines.push(text);
        lines.push("");
    };

    const list = (
        lines,
        heading,
        items
    ) => {
        if (
            !Array.isArray(items) ||
            !items.length
        ) {
            return;
        }

        const validItems = items
            .map(item => clean(item))
            .filter(Boolean);

        if (!validItems.length) {
            return;
        }

        lines.push(`*${title(heading)}*`);

        validItems.forEach(item => {
            lines.push(`• ${item}`);
        });

        lines.push("");
    };

    const lines = [];

    // -----------------------------------------
    // GREETING
    // -----------------------------------------

    let greeting = clean(
        proposal.customerGreeting
    );

    if (greeting) {
        // If the AI greeting contains a replacement
        // character where the sparkle should be,
        // restore the sparkle.
        greeting = greeting.replace(
            /\uFFFD/g,
            E.sparkle
        );

        lines.push(greeting);
        lines.push("");
    }

    // -----------------------------------------
    // PROPOSAL TITLE
    // -----------------------------------------

    if (proposal.proposalTitle) {
        lines.push(
            `*${title(
                proposal.proposalTitle
            )}*`
        );

        lines.push("");
    }

    // -----------------------------------------
    // TRIP OVERVIEW
    // -----------------------------------------

    const overview =
        proposal.tripOverview || {};

    const overviewLines = [];

    if (overview.destination) {
        overviewLines.push(
            `${E.location} Destination: ${clean(
                overview.destination
            )}`
        );
    }

    if (overview.requestedTravelWindow) {
        overviewLines.push(
            `${E.calendar} Travel Window: ${clean(
                overview.requestedTravelWindow
            )}`
        );
    }

    if (
        overview.recommendedTravelWindow &&
        overview.recommendedTravelWindow !==
            overview.requestedTravelWindow
    ) {
        overviewLines.push(
            `${E.sparkle} Recommended Travel Window: ${clean(
                overview.recommendedTravelWindow
            )}`
        );
    }

    if (overview.requestedDuration) {
        overviewLines.push(
            `${E.stopwatch} Requested Duration: ${clean(
                overview.requestedDuration
            )}`
        );
    }

    if (
        overview.suggestedDuration &&
        overview.suggestedDuration !==
            overview.requestedDuration
    ) {
        overviewLines.push(
            `${E.sparkle} Suggested Duration: ${clean(
                overview.suggestedDuration
            )}`
        );
    }

    if (overview.travellers) {
        const adults =
            overview.travellers.adults ?? 0;

        const children =
            overview.travellers.children ?? 0;

        let travellerText =
            `${adults} Adult${
                adults === 1 ? "" : "s"
            }`;

        if (children) {
            travellerText +=
                `, ${children} Child${
                    children === 1
                        ? ""
                        : "ren"
                }`;
        }

        overviewLines.push(
            `${E.people} Travellers: ${travellerText}`
        );
    }

    if (overview.travelFrom) {
        overviewLines.push(
            `${E.airplaneUp} From: ${clean(
                overview.travelFrom
            )}`
        );
    }

    if (overview.travelTo) {
        overviewLines.push(
            `${E.airplaneDown} To: ${clean(
                overview.travelTo
            )}`
        );
    }

    if (overviewLines.length) {
        lines.push("*Trip Overview*");
        lines.push(...overviewLines);
        lines.push("");
    }

    // -----------------------------------------
    // ROUTE
    // -----------------------------------------

    const route =
        proposal.route || {};

    if (
        Array.isArray(
            route.recommendedRoute
        ) &&
        route.recommendedRoute.length
    ) {
        const routeText =
            route.recommendedRoute
                .map(item => clean(item))
                .filter(Boolean)
                .join(" → ");

        if (routeText) {
            lines.push(
                "*Recommended Route*"
            );

            lines.push(routeText);
            lines.push("");
        }
    }

    if (route.entryPoint) {
        lines.push(
            `${E.airplaneUp} *Entry:* ${clean(
                route.entryPoint
            )}`
        );
    }

    if (route.exitPoint) {
        lines.push(
            `${E.airplaneDown} *Exit:* ${clean(
                route.exitPoint
            )}`
        );
    }

    if (route.routeReason) {
        lines.push(
            `${E.compass} *Route Logic:* ${clean(
                route.routeReason
            )}`
        );
    }

    if (
        route.entryPoint ||
        route.exitPoint ||
        route.routeReason
    ) {
        lines.push("");
    }

    // -----------------------------------------
    // ITINERARY ANALYSIS
    // -----------------------------------------

    list(
        lines,
        "Why This Itinerary",
        proposal.whyThisItinerary
    );

    // -----------------------------------------
    // ADVISORIES
    // -----------------------------------------

    if (proposal.routeAdvisory) {
        section(
            lines,
            `${E.warning} Route Advisory`,
            proposal.routeAdvisory
        );
    }

    if (proposal.suggestedPace) {
        section(
            lines,
            `${E.walking} Suggested Pace`,
            proposal.suggestedPace
        );
    }

    // -----------------------------------------
    // DAY-WISE ITINERARY
    // -----------------------------------------

    if (
        Array.isArray(
            proposal.dayWiseItinerary
        ) &&
        proposal.dayWiseItinerary.length
    ) {
        lines.push(
            `*${E.date} Day-wise Itinerary*`
        );

        proposal.dayWiseItinerary.forEach(
            (day, index) => {
                if (!day) return;

                const dayNumber =
                    day.day ||
                    index + 1;


                    const overnightStayLocation = (() => {
    const stays = Array.isArray(
        proposal.overnightStayLocations
    )
        ? proposal.overnightStayLocations
        : [];

    let nightCounter = 0;

    for (const stay of stays) {
        const stayNights =
            Number(stay?.nights) || 0;

        if (
            Number(dayNumber) >= nightCounter + 1 &&
            Number(dayNumber) <=
                nightCounter + stayNights
        ) {
            return clean(
                stay?.location
            );
        }

        nightCounter += stayNights;
    }

    return "";
})();




                let dayLabel =
                    String(dayNumber);

                if (
                    !dayLabel
                        .toLowerCase()
                        .startsWith("day ")
                ) {
                    dayLabel =
                        `Day ${dayLabel}`;
                }

                let heading =
                    `*${title(dayLabel)}*`;

                if (day.title) {
                    heading +=
                        ` — ${clean(
                            day.title
                        )}`;
                }

                lines.push(heading);

                if (day.description) {
                    lines.push(
                        clean(
                            day.description
                        )
                    );
                }


                if (overnightStayLocation) {
    lines.push(
        `🌜 Night stay at ${overnightStayLocation}`
    );
}



                lines.push("");
            }
        );
    }

    // -----------------------------------------
    // DESTINATION HIGHLIGHTS
    // -----------------------------------------

    list(
        lines,
        `${E.star} Destination Highlights`,
        proposal.destinationHighlights
    );

    // -----------------------------------------
    // SEASONAL INFORMATION
    // -----------------------------------------

    const seasonal =
        proposal.seasonalInformation || {};

    const seasonalLines = [];

    if (seasonal.season) {
        seasonalLines.push(
            `${E.leaf} Season: ${clean(
                seasonal.season
            )}`
        );
    }

    if (seasonal.weather) {
        seasonalLines.push(
            `${E.thermometer} Weather: ${clean(
                seasonal.weather
            )}`
        );
    }

    if (seasonal.climateNote) {
        seasonalLines.push(
            `${E.cloud} Climate: ${clean(
                seasonal.climateNote
            )}`
        );
    }

    if (seasonalLines.length) {
        lines.push(
            `*${E.sun} Seasonal Information*`
        );

        lines.push(
            ...seasonalLines
        );

        lines.push("");
    }

    // -----------------------------------------
    // SEASONAL HIGHLIGHTS
    // -----------------------------------------

    list(
        lines,
        `${E.sparkle} Seasonal Highlights`,
        seasonal.seasonalHighlights
    );

    // -----------------------------------------
    // SEASONAL ADVISORY
    // -----------------------------------------

    if (
        seasonal.seasonalAdvisory
    ) {
        section(
            lines,
            `${E.warning} Seasonal Advisory`,
            seasonal.seasonalAdvisory
        );
    }

    // -----------------------------------------
    // TRAVEL TIPS
    // -----------------------------------------

    list(
        lines,
        `${E.idea} Travel Tips`,
        proposal.travelTips
    );

    // -----------------------------------------
    // PACKING
    // -----------------------------------------

    list(
        lines,
        `${E.bag} Packing Advice`,
        proposal.packingAdvice
    );

    // -----------------------------------------
    // OPTIONAL EXPERIENCES
    // -----------------------------------------

    list(
        lines,
        `${E.sparkle} Optional Experiences`,
        proposal.optionalExperiences
    );

    // -----------------------------------------
    // PACKAGE INCLUDES
    // -----------------------------------------

    list(
        lines,
        `${E.check} Package Includes`,
        proposal.packageIncludes
    );

    // -----------------------------------------
    // PACKAGE EXCLUDES
    // -----------------------------------------

    list(
        lines,
        `${E.cross} Package Excludes`,
        proposal.packageExcludes
    );

    // -----------------------------------------
    // BUDGET
    // -----------------------------------------

    if (proposal.budgetPlanningNote) {
        section(
            lines,
            `${E.money} Budget Planning`,
            proposal.budgetPlanningNote
        );
    }

    // -----------------------------------------
    // PRICING NOTE
    // -----------------------------------------

    if (proposal.finalPricingNote) {
        section(
            lines,
            `${E.message} Pricing Note`,
            proposal.finalPricingNote
        );
    }

    // -----------------------------------------
    // SIGN-OFF
    // -----------------------------------------

    lines.push(
        "Please let us know if you would like us to make any changes to the itinerary."
    );

    lines.push("");
    lines.push("Warm Regards,");
    lines.push("*Team Orbitz Holidays*");

    // Final sanitation:
    // remove every accidental backslash and
    // collapse excessive blank lines.
    return lines
        .join("\n")
        .replace(/\\/g, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}





function LeadEditForm({
    editingLead,
    setEditingLead,
    updatingLead,
    handleUpdateLead,
    linkedClient,
    onEditClient
}) {
    const editLabelStyle = {
        ...labelStyle,
        textAlign: "left",
        color: "#315f78",
        fontWeight: 850,
        fontSize: "10px",
        letterSpacing: "0.25px"
    };

    const updateLeadField = (name, value) => {
        setEditingLead(previous => ({ ...previous, [name]: value }));
    };

    const dateState = (() => {
        const from = String(editingLead.travelFrom || "").trim();
        const to = String(editingLead.travelTo || "").trim();
        if (!from || !to) return { status: "missing", nights: null, days: null };
        const fromParts = from.split("-").map(Number);
        const toParts = to.split("-").map(Number);
        if (fromParts.length !== 3 || toParts.length !== 3 ||
            fromParts.some(Number.isNaN) || toParts.some(Number.isNaN)) {
            return { status: "invalid", nights: null, days: null };
        }
        const fromDate = Date.UTC(fromParts[0], fromParts[1] - 1, fromParts[2]);
        const toDate = Date.UTC(toParts[0], toParts[1] - 1, toParts[2]);
        const nights = Math.round((toDate - fromDate) / 86400000);
        if (!Number.isFinite(nights) || nights < 0 ||
            new Date(fromDate).getUTCDate() !== fromParts[2] ||
            new Date(toDate).getUTCDate() !== toParts[2]) {
            return { status: "invalid", nights: null, days: null };
        }
        return { status: "valid", nights, days: nights + 1 };
    })();

    const destinationText = String(editingLead.destination || "").trim();
    const domesticDestinationTerms = [
        "india", "kerala", "goa", "kashmir", "meghalaya", "sikkim", "rajasthan",
        "ladakh", "andaman", "himachal", "uttarakhand", "gujarat", "assam",
        "darjeeling", "kolkata", "delhi", "mumbai", "jaipur", "manali", "ooty",
        "munnar", "srinagar", "gangtok", "varanasi", "agra", "ayodhya"
    ];
    const journeyType = !destinationText
        ? "Awaiting destination"
        : domesticDestinationTerms.some(term => destinationText.toLowerCase().includes(term))
            ? "Domestic"
            : "International";

    const adultsCount = Number(editingLead.adults ?? 0);
    const childrenCount = Number(editingLead.children ?? 0);
    const validTravellerCount = Number.isFinite(adultsCount) && Number.isFinite(childrenCount) &&
        adultsCount >= 0 && childrenCount >= 0 && (adultsCount + childrenCount) > 0;
    const travellerDisplay = validTravellerCount
        ? `${adultsCount} Adults · ${childrenCount} Children`
        : (String(editingLead.travellers || "").trim() || "Not specified");
    const budgetSpecified = String(editingLead.budget ?? "").trim().length > 0;

    const completenessChecks = [
        Boolean(String(editingLead.source || "").trim()),
        Boolean(String(linkedClient?.clientName || editingLead.name || "").trim()),
        Boolean(String(editingLead.mobile || "").trim()),
        Boolean(destinationText),
        Boolean((editingLead.travelFrom && editingLead.travelTo) || String(editingLead.preferredMonth || "").trim()),
        validTravellerCount || Boolean(String(editingLead.travellers || "").trim())
    ];
    const completenessPercent = Math.round(
        (completenessChecks.filter(Boolean).length / completenessChecks.length) * 100
    );

    const formatLeadDateTime = value => {
        if (!value) return "Not recorded";
        const date = value?.toDate ? value.toDate() : new Date(value);
        if (Number.isNaN(date.getTime())) return "Not recorded";
        return date.toLocaleString("en-IN", {
            day: "2-digit", month: "short", year: "numeric",
            hour: "2-digit", minute: "2-digit"
        });
    };
    const createdAtLabel = formatLeadDateTime(editingLead.createdAt);
    const updatedAtLabel = formatLeadDateTime(editingLead.updatedAt);
    const followUpDateLabel = editingLead.nextFollowUp
        ? formatLeadDateTime(`${editingLead.nextFollowUp}T00:00:00`)
        : "Not scheduled";
    const relationshipLabel = linkedClient
        ? "Linked to Client"
        : (editingLead.clientId ? "Client link recorded" : "Not converted");

    const tile = (label, value, icon) => (
        <div className="orbitz-edit-snapshot-tile">
            <div className="orbitz-edit-snapshot-label">
                <span className="orbitz-edit-snapshot-icon" aria-hidden="true">{icon}</span>
                <span>{label}</span>
            </div>
            <strong>{value}</strong>
        </div>
    );

    const stat = (label, value, icon) => (
        <div className="orbitz-edit-trip-stat">
            <div className="orbitz-edit-trip-stat-label">
                <span aria-hidden="true">{icon}</span>{label}
            </div>
            <strong>{value}</strong>
        </div>
    );

    return (
        <div className="orbitz-edit-dashboard">
            <style>{`
                .orbitz-edit-dashboard{display:grid;grid-template-columns:minmax(0,1.32fr) minmax(300px,.88fr);grid-template-rows:auto auto auto;gap:14px 18px;align-items:start;width:100%;min-width:0}
                .orbitz-edit-lead-info-top{grid-column:1;grid-row:1;align-self:stretch}
                .orbitz-edit-form-column,.orbitz-edit-right-rail{display:contents}
                .orbitz-edit-form-column>.orbitz-edit-section:nth-child(1){grid-column:1;grid-row:2;align-self:start}
                .orbitz-edit-form-column>.orbitz-edit-section:nth-child(2){grid-column:1;grid-row:3;align-self:start}
                .orbitz-edit-form-column>.orbitz-edit-section:nth-child(3){grid-column:1;grid-row:4;align-self:start}
                .orbitz-edit-overview-stack{grid-column:2;grid-row:2;display:flex;flex-direction:column;gap:14px;min-width:0;align-self:start}
                .orbitz-edit-management-card{grid-column:2;grid-row:3;align-self:start}
                .orbitz-edit-engagement-card{grid-column:2;grid-row:4;align-self:start}
                .orbitz-edit-hero{grid-column:2;grid-row:1;align-self:stretch;position:relative;display:block;min-height:190px;height:100%;overflow:hidden;border:0!important;border-top:0!important;outline:0!important;border-radius:17px;background:#123f57}
                .orbitz-edit-right-rail>*{align-self:stretch}
                .orbitz-edit-section{min-width:0;padding:16px 17px 17px;border:1px solid rgba(210,225,233,.95);border-radius:15px;box-shadow:0 5px 17px rgba(22,61,83,.055)}
                .orbitz-edit-section-heading{display:flex;align-items:center;gap:9px;margin:0 0 13px;color:#173f57;font-size:12px;font-weight:950;letter-spacing:.35px}
                .orbitz-edit-section-number{display:inline-flex;align-items:center;justify-content:center;width:25px;height:25px;border-radius:8px;background:rgba(255,255,255,.78);color:#087e8b;font-size:10px;font-weight:950}
                .orbitz-edit-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px 13px;align-items:start}
                .orbitz-edit-field{min-width:0;padding:10px 11px 11px;border:1px solid rgba(209,224,231,.88);border-radius:11px;background:rgba(255,255,255,.72)}
                .orbitz-edit-field label,.orbitz-edit-field .orbitz-edit-label{display:block;margin:0 0 6px;color:#315f78;font-size:10px;font-weight:850;letter-spacing:.2px}
                .orbitz-edit-field input,.orbitz-edit-field select,.orbitz-edit-field textarea{width:100%;max-width:100%;box-sizing:border-box}
                .orbitz-edit-field textarea{min-height:78px}
                .orbitz-edit-span-2{grid-column:1/-1}
                .orbitz-edit-inline-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
                .orbitz-edit-client-action{display:flex;justify-content:flex-end;margin-top:-3px}
                .orbitz-edit-client-action button{border:1px solid #c9dce5;background:#f5fafb;color:#176078;border-radius:8px;padding:7px 11px;font-size:10px;font-weight:850;cursor:pointer}
                .orbitz-edit-hero{position:relative;min-height:0;height:100%;overflow:hidden;border:0!important;border-top:0!important;outline:0!important;border-radius:17px;background:#123f57;box-shadow:none!important}
                .orbitz-edit-hero img{position:absolute;top:-5px;left:0;width:100%;height:calc(100% + 5px);object-fit:cover;object-position:center;display:block;border:0!important;outline:0!important;filter:brightness(1.18) contrast(1.13) saturate(1.12)}
                .orbitz-edit-hero:before{content:"";position:absolute;z-index:3;left:0;right:0;top:0;height:4px;background:#123f57;border-radius:17px 17px 0 0;pointer-events:none}
                .orbitz-edit-hero:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,42,59,.58),rgba(8,42,59,.20) 68%,rgba(8,42,59,.06)),linear-gradient(0deg,rgba(5,31,47,.38),transparent 65%)}
                .orbitz-edit-hero-copy{position:absolute;z-index:1;left:17px;right:17px;bottom:15px;color:#fff}
                .orbitz-edit-hero-kicker{font-size:9px;font-weight:950;letter-spacing:1.6px;color:#bcece5}
                .orbitz-edit-hero-copy h3{margin:6px 0 3px;font-size:clamp(18px,2vw,25px);line-height:1.12;font-weight:900}
                .orbitz-edit-hero-copy p{margin:0;color:#e0f0f1;font-size:10px;line-height:1.4}
                .orbitz-edit-snapshot,.orbitz-edit-trip-card{padding:14px;border:1px solid rgba(255,255,255,.92);border-radius:16px;box-shadow:0 7px 19px rgba(17,54,76,.07)}
                .orbitz-edit-snapshot{background:linear-gradient(145deg,#e9f8f3 0%,#d8f1e9 100%)}
                .orbitz-edit-trip-card{background:linear-gradient(145deg,#e8f2fb 0%,#e0edf7 55%,#e5f4f1 100%)}
                .orbitz-edit-card-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:11px;color:#145d52;font-size:10px;font-weight:950;letter-spacing:.8px}
                .orbitz-edit-card-heading small{padding:4px 8px;border-radius:20px;background:#c8eee1;color:#08765f;font-size:8px;font-weight:950;letter-spacing:.4px}
                .orbitz-edit-trip-card .orbitz-edit-card-heading{color:#164d69}
                .orbitz-edit-trip-card .orbitz-edit-card-heading small{background:#d4e9f5;color:#087e8b}
                .orbitz-edit-snapshot-grid,.orbitz-edit-trip-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
                .orbitz-edit-snapshot-tile{min-width:0;padding:10px 11px;border:1px solid rgba(255,255,255,.95);border-radius:11px;background:rgba(255,255,255,.76)}
                .orbitz-edit-snapshot-label{display:flex;align-items:center;gap:6px;margin-bottom:6px;color:#087e8b;font-size:9px;font-weight:950;letter-spacing:.35px;line-height:1.25}
                .orbitz-edit-snapshot-icon{font-size:13px;line-height:1}
                .orbitz-edit-snapshot-tile strong{display:block;color:#174c43;font-size:10px;font-weight:900;line-height:1.4;overflow-wrap:anywhere}
                .orbitz-edit-trip-stat{min-width:0;padding:9px 10px;border:1px solid rgba(255,255,255,.95);border-radius:10px;background:rgba(255,255,255,.78)}
                .orbitz-edit-trip-stat-label{display:flex;align-items:center;gap:5px;margin-bottom:5px;color:#42677b;font-size:8px;font-weight:950;letter-spacing:.35px}
                .orbitz-edit-trip-stat strong{display:block;color:#173f57;font-size:13px;font-weight:950;line-height:1.25;overflow-wrap:anywhere}
                .orbitz-edit-progress{margin-top:10px;padding:10px 11px;border:1px solid #cbdfe8;border-radius:10px;background:rgba(255,255,255,.72)}
                .orbitz-edit-progress-head{display:flex;justify-content:space-between;gap:8px;margin-bottom:7px;color:#315d70;font-size:8px;font-weight:950;letter-spacing:.45px}
                .orbitz-edit-progress-head strong{color:#087e8b;font-size:12px}
                .orbitz-edit-progress-track{height:7px;overflow:hidden;border-radius:20px;background:#dce9ed}
                .orbitz-edit-progress-track span{display:block;height:100%;border-radius:20px;background:linear-gradient(90deg,#087e8b,#18a58f);transition:width .2s ease}
                .orbitz-edit-actions{grid-column:1/-1;display:flex;justify-content:flex-end;align-items:center;gap:9px;margin-top:2px;padding:12px 13px;border:1px solid #d4e2e8;border-radius:12px;background:linear-gradient(120deg,#f8fbfc,#edf5f7)}
                .orbitz-edit-management-card,.orbitz-edit-engagement-card{padding:14px;border:1px solid rgba(255,255,255,.94);border-radius:16px;box-shadow:0 7px 19px rgba(17,54,76,.065);background:linear-gradient(145deg,#f0eafe,#e8e5f8)}
                .orbitz-edit-management-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
                .orbitz-edit-management-tile{min-width:0;padding:10px;border:1px solid rgba(255,255,255,.95);border-radius:10px;background:rgba(255,255,255,.8)}
                .orbitz-edit-management-tile span,.orbitz-edit-engagement-updated span{display:block;margin-bottom:5px;color:#65518d;font-size:8px;font-weight:950;letter-spacing:.45px}
                .orbitz-edit-management-tile strong{display:block;color:#3e365e;font-size:11px;font-weight:900;overflow-wrap:anywhere}
                .orbitz-edit-engagement-card{background:linear-gradient(145deg,#fff2e6,#ffead8)}
                .orbitz-edit-engagement-card .orbitz-edit-card-heading{color:#67401f}
                .orbitz-edit-engagement-card .orbitz-edit-card-heading small{background:#f8d2a8;color:#75400d}
                .orbitz-edit-engagement-list{display:flex;flex-direction:column;gap:10px}
                .orbitz-edit-engagement-row{display:flex;align-items:flex-start;gap:9px}
                .orbitz-edit-engagement-dot{display:flex;align-items:center;justify-content:center;flex:0 0 22px;height:22px;border-radius:50%;background:#f1c995;color:#633b19;font-size:9px;font-weight:950}
                .orbitz-edit-engagement-row strong{display:block;color:#432b18;font-size:10px;font-weight:900}
                .orbitz-edit-engagement-row small{display:block;margin-top:3px;color:#65482f;font-size:9px;line-height:1.35}
                .orbitz-edit-engagement-updated{padding:9px 10px;border:1px solid #e8c9a8;border-radius:9px;background:rgba(255,255,255,.88)}
                .orbitz-edit-engagement-updated strong{color:#432b18;font-size:10px}
                .orbitz-edit-engagement-note{margin:9px 0 0;color:#65482f;font-size:8px;line-height:1.4}
                .orbitz-edit-actions{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:0;padding:13px 16px;border:1px solid #d4e2e8;border-radius:13px;background:linear-gradient(120deg,#f8fbfc,#edf5f7)}
                .orbitz-edit-actions-copy{display:flex;flex-direction:column;gap:3px;color:#244e63;font-size:11px}
                .orbitz-edit-actions-copy span{color:#718894;font-size:9px}
                .orbitz-edit-actions-buttons{display:flex;align-items:center;gap:9px}

                .orbitz-edit-actions button{min-height:36px;border:0;border-radius:8px;padding:8px 16px;font-size:11px;font-weight:850;cursor:pointer}
                .orbitz-edit-cancel{background:#e2e8f0;color:#334155}
                .orbitz-edit-save{background:linear-gradient(135deg,#0f766e,#087e8b);color:#fff;box-shadow:0 3px 8px rgba(8,126,139,.18)}
                .orbitz-edit-save:disabled{cursor:default;opacity:.7}
                @media(max-width:980px){.orbitz-edit-dashboard{grid-template-columns:minmax(0,1.12fr) minmax(270px,.88fr);gap:13px}}
                @media(max-width:760px){.orbitz-edit-dashboard{grid-template-columns:minmax(0,1fr);grid-template-rows:auto;gap:12px}.orbitz-edit-lead-info-top{grid-column:1;grid-row:2}.orbitz-edit-hero{grid-column:1;grid-row:1;height:170px;min-height:170px}.orbitz-edit-form-column,.orbitz-edit-right-rail{display:contents}.orbitz-edit-form-column>.orbitz-edit-section,.orbitz-edit-overview-stack,.orbitz-edit-management-card,.orbitz-edit-engagement-card{grid-column:1;grid-row:auto}.orbitz-edit-overview-stack{display:flex;flex-direction:column;gap:12px}}
                @media(max-width:520px){.orbitz-edit-actions{grid-column:1}}
                @media(max-width:520px){.orbitz-edit-actions{align-items:stretch;flex-direction:column}.orbitz-edit-actions-buttons{justify-content:flex-end}.orbitz-edit-fields{grid-template-columns:minmax(0,1fr)}.orbitz-edit-span-2{grid-column:auto}.orbitz-edit-inline-pair{grid-template-columns:minmax(0,1fr)}.orbitz-edit-actions{grid-column:auto}.orbitz-edit-snapshot-grid,.orbitz-edit-trip-grid{gap:6px}}
            `}</style>

            <section className="orbitz-edit-section orbitz-edit-lead-info-top" style={{ background: "linear-gradient(135deg,#eaf2fa 0%,#e5eff8 100%)" }}>
                    <h3 className="orbitz-edit-section-heading"><span className="orbitz-edit-section-number">01</span>LEAD INFORMATION</h3>
                    <div className="orbitz-edit-fields">
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Lead Title</label>
                            <input value={editingLead.leadTitle || ""} onChange={e => updateLeadField("leadTitle", e.target.value)} placeholder="e.g. Kerala Family Holiday" style={fieldStyle}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Name *</label>
                            <input value={editingLead.name || ""} onChange={e => { if (!linkedClient) updateLeadField("name", e.target.value); }} readOnly={Boolean(linkedClient)} style={{...fieldStyle,background:linkedClient?"#f8fafc":"#ffffff",color:"#334155",cursor:linkedClient?"default":"text"}}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Mobile *</label>
                            <input value={editingLead.mobile || ""} onChange={e => { if (!linkedClient) updateLeadField("mobile", e.target.value); }} readOnly={Boolean(linkedClient)} style={{...fieldStyle,background:linkedClient?"#f8fafc":"#ffffff",color:"#334155",cursor:linkedClient?"default":"text"}}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Email</label>
                            <input type="email" value={linkedClient?.email || editingLead.email || ""} onChange={e => { if (!linkedClient) updateLeadField("email", e.target.value); }} readOnly={Boolean(linkedClient)} style={{...fieldStyle,background:linkedClient?"#f8fafc":"#ffffff",color:"#334155",cursor:linkedClient?"default":"text"}}/>
                        </div>
                        {linkedClient && <div className="orbitz-edit-client-action orbitz-edit-span-2"><button type="button" onClick={() => onEditClient(linkedClient.client)}>Edit Client</button></div>}
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Source</label>
                            <OrbitzSelect value={editingLead.source || "Website"} onChange={e => updateLeadField("source", e.target.value)} style={fieldStyle}>
                                {LEAD_SOURCES.map(source => <option key={source} value={source}>{source}</option>)}
                            </OrbitzSelect>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Source Detail</label>
                            <input value={editingLead.sourceDetail || ""} onChange={e => updateLeadField("sourceDetail", e.target.value)} style={fieldStyle}/>
                        </div>
                    </div>
                </section>

            <div className="orbitz-edit-form-column">
                <section className="orbitz-edit-section" style={{ background: "linear-gradient(135deg,#e7f5f0 0%,#def1e9 100%)" }}>
                    <h3 className="orbitz-edit-section-heading"><span className="orbitz-edit-section-number">02</span>TRAVEL REQUIREMENTS</h3>
                    <div className="orbitz-edit-fields">
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Destination</label>
                            <input value={editingLead.destination || ""} onChange={e => updateLeadField("destination", e.target.value)} style={fieldStyle}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Preferred Month</label>
                            <input type="text" value={editingLead.preferredMonth || ""} onChange={e => updateLeadField("preferredMonth", e.target.value)} placeholder="e.g. October 2026" style={fieldStyle}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Travellers</label>
                            <input type="text" value={editingLead.travellers || ""} onChange={e => updateLeadField("travellers", e.target.value)} placeholder="e.g. 2 travellers" style={fieldStyle}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Travel From</label>
                            <input type="date" value={editingLead.travelFrom || ""} onChange={e => updateLeadField("travelFrom", e.target.value)} style={fieldStyle}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Travel To</label>
                            <input type="date" value={editingLead.travelTo || ""} onChange={e => updateLeadField("travelTo", e.target.value)} style={fieldStyle}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Adults</label>
                            <input type="number" min="1" value={editingLead.adults ?? 0} onChange={e => updateLeadField("adults", Number(e.target.value))} style={fieldStyle}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Children</label>
                            <input type="number" min="0" value={editingLead.children ?? 0} onChange={e => updateLeadField("children", Number(e.target.value))} style={fieldStyle}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Budget</label>
                            <input value={editingLead.budget || ""} onChange={e => updateLeadField("budget", e.target.value)} style={fieldStyle}/>
                        </div>
                        <div className="orbitz-edit-field orbitz-edit-span-2">
                            <label style={editLabelStyle}>Requirement</label>
                            <textarea value={editingLead.requirement || ""} onChange={e => updateLeadField("requirement", e.target.value)} rows={4} style={{...fieldStyle,resize:"vertical"}}/>
                        </div>
                    </div>
                </section>

                <section className="orbitz-edit-section" style={{ background: "linear-gradient(135deg,#f0eafe 0%,#e8e0fb 100%)" }}>
                    <h3 className="orbitz-edit-section-heading"><span className="orbitz-edit-section-number">03</span>MARKETING & ATTRIBUTION</h3>
                    <div className="orbitz-edit-fields">
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Campaign</label>
                            <input value={editingLead.campaign || ""} onChange={e => updateLeadField("campaign", e.target.value)} style={fieldStyle}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>UTM Source</label>
                            <input value={editingLead.utmSource || ""} onChange={e => updateLeadField("utmSource", e.target.value)} style={fieldStyle}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>UTM Medium</label>
                            <input value={editingLead.utmMedium || ""} onChange={e => updateLeadField("utmMedium", e.target.value)} style={fieldStyle}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>UTM Campaign</label>
                            <input value={editingLead.utmCampaign || ""} onChange={e => updateLeadField("utmCampaign", e.target.value)} style={fieldStyle}/>
                        </div>
                    </div>
                </section>

                <section className="orbitz-edit-section" style={{ background: "linear-gradient(135deg,#fff1e4 0%,#ffead5 100%)" }}>
                    <h3 className="orbitz-edit-section-heading"><span className="orbitz-edit-section-number">04</span>FOLLOW-UP & ASSIGNMENT</h3>
                    <div className="orbitz-edit-fields">
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Lead Progress & Action</label>
                            <OrbitzSelect
                                value={isConvertedToClientLead(editingLead) && editingLead.followUpStatus === "Service Completed" ? "Service Completed" : (editingLead.status === "Tour Completed" ? "Service Completed" : (editingLead.status || "New"))}
                                onChange={e => {
                                    const selectedValue = e.target.value;
                                    setEditingLead(previous => ({
                                        ...previous,
                                        status: selectedValue,
                                        followUpStatus: selectedValue === "Service Completed" && isConvertedToClientLead(previous) ? "Service Completed" : ""
                                    }));
                                }}
                                style={fieldStyle}
                            >
                                {LEAD_STATUSES.filter(status => status !== "Service Completed" && status !== "Tour Completed").map(status => <option key={status} value={status}>{status}</option>)}
                                {isConvertedToClientLead(editingLead) && <option value="Service Completed">Service Completed</option>}
                            </OrbitzSelect>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Assigned To</label>
                            <input value={editingLead.assignedTo || ""} onChange={e => updateLeadField("assignedTo", e.target.value)} style={fieldStyle}/>
                        </div>
                        <div className="orbitz-edit-field">
                            <label style={editLabelStyle}>Next Follow-up</label>
                            {(isFollowUpExemptStatus(editingLead.status) || editingLead.followUpStatus === "Service Completed") ? (
                                <div style={{...fieldStyle,display:"flex",alignItems:"center",minHeight:"36px",background:"#f1f5f9",color:editingLead.status==="Confirmed"?"#166534":"#115e59",fontWeight:800}}>
                                    {editingLead.followUpStatus === "Service Completed" ? "Service Completed – follow-up not required" : (editingLead.status === "Confirmed" ? "Confirmed – follow-up not required" : "Service Completed – follow-up not required")}
                                </div>
                            ) : (
                                <input type="date" value={editingLead.nextFollowUp || ""} onChange={e => updateLeadField("nextFollowUp", e.target.value)} style={fieldStyle}/>
                            )}
                        </div>
                        <div className="orbitz-edit-field orbitz-edit-span-2">
                            <label style={editLabelStyle}>Notes</label>
                            <textarea value={editingLead.notes || ""} onChange={e => updateLeadField("notes", e.target.value)} rows={4} style={{...fieldStyle,resize:"vertical"}}/>
                        </div>
                    </div>
                </section>

            </div>

                <div className="orbitz-edit-hero">
                    <img src="/lead-form-assets/edit-lead-cruise.jpg" alt="Tropical travel destination" />
                    <div className="orbitz-edit-hero-copy">
                        <div className="orbitz-edit-hero-kicker">ORBITZ HOLIDAYS</div>
                        <h3>Your next journey starts here.</h3>
                        <p>Every memorable journey begins with a conversation.</p>
                    </div>
                </div>

            <aside className="orbitz-edit-right-rail">
                <div className="orbitz-edit-overview-stack">
                <section className="orbitz-edit-snapshot">
                    <div className="orbitz-edit-card-heading">
                        <span>YOUR ENQUIRY SNAPSHOT</span><small>LIVE</small>
                    </div>
                    <div className="orbitz-edit-snapshot-grid">
                        {tile("DESTINATION", destinationText || "Not selected", "⌖")}
                        {tile("TRAVEL DATES", editingLead.travelFrom || editingLead.travelTo ? `${editingLead.travelFrom || "—"} to ${editingLead.travelTo || "—"}` : "Not selected", "▣")}
                        {tile("TRAVELLERS", travellerDisplay, "♙")}
                        {tile("ESTIMATED BUDGET", budgetSpecified ? editingLead.budget : "Not specified", "▤")}
                    </div>
                </section>

                <section className="orbitz-edit-trip-card">
                    <div className="orbitz-edit-card-heading">
                        <span>TRIP AT A GLANCE</span><small>LIVE OVERVIEW</small>
                    </div>
                    <div className="orbitz-edit-trip-grid">
                        {stat("TOTAL NIGHTS", dateState.status === "valid" ? dateState.nights : (dateState.status === "missing" ? "Awaiting dates" : "Invalid dates"), "☾")}
                        {stat("TOTAL DAYS", dateState.status === "valid" ? dateState.days : (dateState.status === "missing" ? "Awaiting dates" : "—"), "☀")}
                        {stat("JOURNEY TYPE", journeyType, "◎")}
                        {stat("PREFERRED MONTH", String(editingLead.preferredMonth || "").trim() || "Not specified", "▦")}
                        {stat("TRAVELLERS", travellerDisplay, "♙")}
                        {stat("BUDGET STATUS", budgetSpecified ? "Specified" : "Awaiting budget", "▤")}
                    </div>
                    <div className="orbitz-edit-progress">
                        <div className="orbitz-edit-progress-head"><span>ENQUIRY COMPLETENESS</span><strong>{completenessPercent}%</strong></div>
                        <div className="orbitz-edit-progress-track" role="progressbar" aria-valuenow={completenessPercent} aria-valuemin="0" aria-valuemax="100" aria-label="Enquiry completeness">
                            <span style={{width:`${completenessPercent}%`}}/>
                        </div>
                    </div>
                </section>

                </div>
                <section className="orbitz-edit-management-card">
                    <div className="orbitz-edit-card-heading">
                        <span>LEAD MANAGEMENT OVERVIEW</span><small>LIVE</small>
                    </div>
                    <div className="orbitz-edit-management-grid">
                        <div className="orbitz-edit-management-tile"><span>CURRENT STATUS</span><strong>{editingLead.status || "New"}</strong></div>
                        <div className="orbitz-edit-management-tile"><span>ASSIGNED TO</span><strong>{String(editingLead.assignedTo || "").trim() || "Unassigned"}</strong></div>
                        <div className="orbitz-edit-management-tile"><span>NEXT FOLLOW-UP</span><strong>{followUpDateLabel}</strong></div>
                        <div className="orbitz-edit-management-tile"><span>CLIENT RELATIONSHIP</span><strong>{relationshipLabel}</strong></div>
                    </div>
                </section>

                <section className="orbitz-edit-engagement-card">
                    <div className="orbitz-edit-card-heading">
                        <span>ENQUIRY ENGAGEMENT & FOLLOW-UP</span><small>LIVE ACTIVITY</small>
                    </div>
                    <div className="orbitz-edit-engagement-list">
                        <div className="orbitz-edit-engagement-row">
                            <span className="orbitz-edit-engagement-dot">1</span>
                            <div><strong>Enquiry received</strong><small>{createdAtLabel}</small></div>
                        </div>
                        <div className="orbitz-edit-engagement-row">
                            <span className="orbitz-edit-engagement-dot">2</span>
                            <div><strong>Current enquiry position</strong><small>{editingLead.status || "New"} · Reflects current unsaved selection</small></div>
                        </div>
                        <div className="orbitz-edit-engagement-row">
                            <span className="orbitz-edit-engagement-dot">3</span>
                            <div><strong>Next follow-up</strong><small>{isFollowUpExemptStatus(editingLead.status) || editingLead.followUpStatus === "Service Completed" ? "Follow-up not required for this status" : followUpDateLabel}</small></div>
                        </div>
                        <div className="orbitz-edit-engagement-updated">
                            <span>LAST SAVED UPDATE</span><strong>{updatedAtLabel}</strong>
                        </div>
                    </div>
                    <p className="orbitz-edit-engagement-note">Live fields reflect your current edits. Historical timestamps show saved record data only.</p>
                </section>
            </aside>

            <div className="orbitz-edit-actions">
                <div className="orbitz-edit-actions-copy">
                    <strong>EDIT LEAD DETAILS</strong>
                    <span>Review your changes before saving.</span>
                </div>
                <div className="orbitz-edit-actions-buttons">
                    <button type="button" className="orbitz-edit-cancel" onClick={() => setEditingLead(null)}>Cancel</button>
                    <button type="button" className="orbitz-edit-save" disabled={updatingLead} onClick={handleUpdateLead}>
                        {updatingLead ? "Saving..." : "Save Changes"}
                    </button>
                </div>
            </div>
        </div>
    );
}



const MUST_VISIT_OPTIONS = {
    Japan: [
        "Tokyo",
        "Kyoto",
        "Mount Fuji",
        "Osaka",
        "Sakura / Hanami Experience",
        "Nara",
        "Hiroshima",
        "Hakone"
    ],

    Kerala: [
        "Kochi",
        "Munnar",
        "Thekkady",
        "Alleppey / Kumarakom",
        "Varkala",
        "Kovalam",
        "Wayanad"
    ],

    Kashmir: [
        "Srinagar",
        "Gulmarg",
        "Pahalgam",
        "Sonamarg",
        "Dal Lake / Shikara Ride",
        "Mughal Gardens"
    ],

    Meghalaya: [
        "Shillong",
        "Cherrapunji / Sohra",
        "Dawki",
        "Mawlynnong",
        "Nongriat / Double Decker Living Root Bridge",
        "Laitlum Canyon"
    ],

    Goa: [
        "North Goa Beaches",
        "South Goa Beaches",
        "Panaji",
        "Old Goa",
        "Fort Aguada",
        "Dudhsagar Falls"
    ],

    Andaman: [
        "Port Blair",
        "Havelock Island / Swaraj Dweep",
        "Neil Island / Shaheed Dweep",
        "Radhanagar Beach",
        "Cellular Jail",
        "Ross Island"
    ],

    Ladakh: [
        "Leh",
        "Nubra Valley",
        "Pangong Lake",
        "Sham Valley",
        "Khardung La",
        "Tso Moriri",
        "Magnetic Hill"
    ],

    Sikkim: [
        "Gangtok",
        "Tsomgo Lake",
        "Nathula Pass",
        "Pelling",
        "Lachung",
        "Yumthang Valley",
        "Ravangla"
    ],

    Rajasthan: [
        "Jaipur",
        "Udaipur",
        "Jodhpur",
        "Jaisalmer",
        "Pushkar",
        "Ranthambore",
        "Amber Fort"
    ],

    Singapore: [
        "Marina Bay",
        "Gardens by the Bay",
        "Sentosa Island",
        "Universal Studios Singapore",
        "Singapore Flyer",
        "Chinatown",
        "Little India"
    ],

    Malaysia: [
        "Kuala Lumpur",
        "Petronas Twin Towers",
        "Batu Caves",
        "Genting Highlands",
        "Langkawi",
        "Penang",
        "George Town"
    ],

    Thailand: [
        "Bangkok",
        "Pattaya",
        "Phuket",
        "Krabi",
        "Chiang Mai",
        "Phi Phi Islands",
        "Grand Palace"
    ],

    Dubai: [
        "Burj Khalifa",
        "Dubai Mall",
        "Palm Jumeirah",
        "Dubai Marina",
        "Desert Safari",
        "Dubai Frame",
        "Museum of the Future"
    ],

    Bali: [
        "Ubud",
        "Kuta",
        "Seminyak",
        "Nusa Dua",
        "Uluwatu",
        "Tanah Lot",
        "Nusa Penida"
    ],

    SriLanka: [
        "Colombo",
        "Kandy",
        "Nuwara Eliya",
        "Ella",
        "Bentota",
        "Galle",
        "Sigiriya"
    ],

    Maldives: [
        "Male",
        "Resort Island",
        "Snorkeling",
        "Scuba Diving",
        "Sunset Cruise",
        "Dolphin Cruise",
        "Water Sports"
    ],

    Vietnam: [
        "Hanoi",
        "Halong Bay",
        "Da Nang",
        "Hoi An",
        "Ho Chi Minh City",
        "Nha Trang",
        "Mekong Delta"
    ]
};






export default function LeadManagement({
    userProfile,
    onBackToWorkspace,
    onEditClient,
    onOpenQuotation,
    initialLead,
    resumeProposal,
    reuseProposal,
    onBackToProposalLibrary,
    startTemplateCreation = false,
    onTemplateCreationStarted
}) {


    const [leads, setLeads] = useState([]);
    const [notePreviewLeadId, setNotePreviewLeadId] = useState(null);

    const [showForm, setShowForm] =
        useState(false);

    const [formData, setFormData] =
        useState(emptyLead);

    // Captured New Lead Explorer context is persisted with the Lead record.
    const [destinationExplorerSnapshot, setDestinationExplorerSnapshot] = useState(null);

    const [loading, setLoading] =
        useState(true);

    const [saving, setSaving] =
        useState(false);

    const [error, setError] =
        useState("");

        const [searchText, setSearchText] =
    useState("");

const [sourceFilter, setSourceFilter] =
    useState("All");

const [statusFilter, setStatusFilter] =
    useState("All");

const [destinationFilter, setDestinationFilter] =
    useState("All");

    const [followUpFilter, setFollowUpFilter] =
    useState("All");

   const [selectedLead, setSelectedLead] =
    useState(null);

    const [refreshingAirportEstimate, setRefreshingAirportEstimate] = useState(false);

    const [refreshingDestinationInformation, setRefreshingDestinationInformation] = useState(false);

    // Rebuild the destination snapshot for the Lead's CURRENT destination.
    // The previous snapshot remains untouched until every required lookup succeeds.
    const refreshLeadDestinationInformation = async () => {
        const lead = selectedLead;
        const oldSnapshot = lead?.destinationExplorerSnapshot;
        if (!lead?.id || !String(lead.destination || "").trim()) {
            alert("This Lead does not have a destination to refresh.");
            return;
        }
        const savedOrigin = oldSnapshot?.selectedOrigin;
        if (!savedOrigin || !Number.isFinite(Number(savedOrigin.lat)) || !Number.isFinite(Number(savedOrigin.lon))) {
            alert("The saved origin location is missing. Please retain the original origin coordinates or select an origin before refreshing.");
            return;
        }

        setRefreshingDestinationInformation(true);
        try {
            const destinationQuery = String(lead.destination).trim();
            const isKashmirDestination = /^kashmir$/i.test(destinationQuery);
            const params = new URLSearchParams({
                format: "jsonv2",
                q: isKashmirDestination ? "Kashmir, Jammu and Kashmir, India" : destinationQuery,
                limit: "10",
                addressdetails: "1",
                namedetails: "1",
                ...(isKashmirDestination ? { countrycodes: "in" } : {})
            });
            const geoResponse = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
                headers: { Accept: "application/json" }
            });
            if (!geoResponse.ok) throw new Error("Destination lookup is temporarily unavailable. Your previous snapshot has been preserved.");
            const geoResults = await geoResponse.json();
            if (!Array.isArray(geoResults) || !geoResults.length) {
                throw new Error(`No map location was found for "${destinationQuery}". Your previous snapshot has been preserved.`);
            }

            const normalizedQuery = destinationQuery.toLowerCase();
            const bestPlace = isKashmirDestination
                ? (geoResults.find(item => {
                    const address = item.address || {};
                    const stateText = `${address.state || ""} ${address.state_district || ""} ${address.region || ""}`.toLowerCase();
                    const displayText = String(item.display_name || "").toLowerCase();
                    return String(address.country_code || "").toLowerCase() === "in" &&
                        (stateText.includes("jammu") || stateText.includes("kashmir") || displayText.includes("kashmir"));
                }))
                : (geoResults.find(item =>
                    String(item.type || "").toLowerCase() === "country" ||
                    String(item.class || "").toLowerCase() === "boundary" &&
                    String(item.type || "").toLowerCase() === "administrative"
                ) || geoResults.find(item =>
                    String(item.display_name || "").toLowerCase().split(",").some(part => part.trim() === normalizedQuery)
                ) || geoResults[0]);
            if (!bestPlace) throw new Error(`No reliable Indian location was found for "${destinationQuery}". Your previous snapshot has been preserved.`);

            const selectedDestination = {
                name: bestPlace.name || bestPlace.display_name?.split(",")[0] || destinationQuery,
                displayName: bestPlace.display_name || bestPlace.name || destinationQuery,
                lat: Number(bestPlace.lat),
                lon: Number(bestPlace.lon),
                address: {
                    country: bestPlace.address?.country || "",
                    countryCode: bestPlace.address?.country_code || "",
                    state: bestPlace.address?.state || bestPlace.address?.state_district || bestPlace.address?.region || "",
                    city: bestPlace.address?.city || bestPlace.address?.town || bestPlace.address?.municipality || "",
                    suburb: bestPlace.address?.suburb || ""
                }
            };
            if (!Number.isFinite(selectedDestination.lat) || !Number.isFinite(selectedDestination.lon)) {
                throw new Error("The destination lookup did not return usable coordinates. Your previous snapshot has been preserved.");
            }

            const originLat = Number(savedOrigin.lat), originLon = Number(savedOrigin.lon);
            const destinationLat = selectedDestination.lat, destinationLon = selectedDestination.lon;
            const toRadians = value => value * Math.PI / 180;
            const dLat = toRadians(destinationLat - originLat);
            const dLon = toRadians(destinationLon - originLon);
            const haversine = Math.sin(dLat / 2) ** 2 +
                Math.cos(toRadians(originLat)) * Math.cos(toRadians(destinationLat)) *
                Math.sin(dLon / 2) ** 2;
            const straightLineKm = 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
            const originCountry = String(savedOrigin.address?.countryCode || "").toLowerCase();
            const destinationCountry = String(selectedDestination.address.countryCode || "").toLowerCase();
            let route = {
                straightLineKm: Math.round(straightLineKm * 10) / 10,
                distanceKm: null,
                durationHours: null,
                isInternational: !!(originCountry && destinationCountry && originCountry !== destinationCountry)
            };

            if (!route.isInternational) {
                try {
                    const routeResponse = await fetch(`https://router.project-osrm.org/route/v1/driving/${originLon},${originLat};${destinationLon},${destinationLat}?overview=false&steps=false`);
                    if (routeResponse.ok) {
                        const routeData = await routeResponse.json();
                        const bestRoute = routeData.routes?.[0];
                        if (routeData.code === "Ok" && bestRoute) {
                            route.distanceKm = Math.round((bestRoute.distance / 1000) * 10) / 10;
                            route.durationHours = bestRoute.duration / 3600;
                        }
                    }
                } catch (routeError) {
                    console.warn("Road route refresh unavailable; keeping straight-line distance only.", routeError);
                }
            }

            // Airport lookup is intentionally separate. Destination refresh must
            // rebuild destination/map/route only; staff can then use the dedicated
            // "Refresh airport estimate" action to run flight-airport lookup.
            const previousAirportHistory = [
                ...(oldSnapshot.airportDistanceHistory || []),
                ...(oldSnapshot.airportDistance ? [{
                    ...oldSnapshot.airportDistance,
                    supersededAt: new Date().toISOString(),
                    reason: "Destination changed"
                }] : [])
            ];

            const refreshedAt = new Date().toISOString();
            const nextSnapshot = {
                ...oldSnapshot,
                destinationQuery,
                explorerDestination: selectedDestination.displayName,
                selectedDestination,
                selectedOrigin: savedOrigin,
                route,
                airportDistance: null,
                airportDistanceHistory: previousAirportHistory,
                airportDistanceRefreshedAt: null,
                capturedAt: refreshedAt,
                refreshedAt,
                refreshStatus: "destination-refreshed-airport-pending"
            };

            await updateLead(lead.id, { destinationExplorerSnapshot: nextSnapshot });
            setSelectedLead(previous => previous?.id === lead.id
                ? { ...previous, destinationExplorerSnapshot: nextSnapshot }
                : previous);
            setLeads(previous => previous.map(item => item.id === lead.id
                ? { ...item, destinationExplorerSnapshot: nextSnapshot }
                : item));
            alert("Destination and route information refreshed successfully. Use “Refresh airport estimate” separately to look up the flight airports for this destination.");
        } catch (error) {
            console.error("Destination information refresh failed:", error);
            alert(error.message || "Unable to refresh destination information. The previous snapshot has been preserved.");
        } finally {
            setRefreshingDestinationInformation(false);
        }
    };

    const refreshLeadAirportEstimate = async () => {
        const lead = selectedLead;
        const snapshot = lead?.destinationExplorerSnapshot;
        const origin = snapshot?.selectedOrigin;
        const destination = snapshot?.selectedDestination;
        if (!lead?.id || !origin || !destination ||
            !Number.isFinite(Number(origin.lat)) || !Number.isFinite(Number(origin.lon)) ||
            !Number.isFinite(Number(destination.lat)) || !Number.isFinite(Number(destination.lon))) {
            alert("Saved origin and destination coordinates are required to refresh the airport estimate.");
            return;
        }
        setRefreshingAirportEstimate(true);
        try {
            const [fromAirport, toAirport] = await Promise.all([
                findNearestPassengerAirport(origin),
                findNearestPassengerAirport(destination)
            ]);
            if (!fromAirport || !toAirport) {
                throw new Error("No suitable scheduled-service airport was found for the saved origin or destination.");
            }
            const dLat = (toAirport.lat - fromAirport.lat) * Math.PI / 180;
            const dLon = (toAirport.lon - fromAirport.lon) * Math.PI / 180;
            const a = Math.sin(dLat / 2) ** 2 +
                Math.cos(fromAirport.lat * Math.PI / 180) *
                Math.cos(toAirport.lat * Math.PI / 180) *
                Math.sin(dLon / 2) ** 2;
            const km = Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
            const airportEstimate = {
                fromAirport,
                toAirport,
                km,
                refreshedAt: new Date().toISOString(),
                source: "OurAirports"
            };
            const updatedSnapshot = {
                ...snapshot,
                airportDistance: airportEstimate,
                airportDistanceHistory: [
                    ...(Array.isArray(snapshot.airportDistanceHistory) ? snapshot.airportDistanceHistory : []),
                    ...(snapshot.airportDistance ? [snapshot.airportDistance] : [])
                ].slice(-19)
            };
            await updateLead(lead.id, { destinationExplorerSnapshot: updatedSnapshot });
            setSelectedLead(current => current?.id === lead.id
                ? { ...current, destinationExplorerSnapshot: updatedSnapshot }
                : current);
        } catch (error) {
            console.error("Lead airport estimate refresh failed:", error);
            alert(error.message || "Unable to refresh airport estimate.");
        } finally {
            setRefreshingAirportEstimate(false);
        }
    };

    // Internal Notes are acknowledged automatically when a staff member opens Lead Details.
    // Each staff member has an independent acknowledgement stored on the Lead.
    const currentStaffUid = auth.currentUser?.uid || userProfile?.uid || "";

    const acknowledgeInternalNoteOnOpen = async (lead) => {
        const leadId = lead?.id;
        const noteText = String(lead?.notes || "").trim();
        const actor = auth.currentUser;
        const staffUid = actor?.uid || userProfile?.uid || "";

        if (!leadId || !noteText || !staffUid) return;

        const existingAck = lead?.internalNotesAcknowledgements?.[staffUid];
        if (existingAck?.noteText === noteText) return;

        const acknowledgement = {
            noteText,
            acknowledgedAtISO: new Date().toISOString(),
            acknowledgedByUid: staffUid,
            acknowledgedByName:
                actor?.displayName ||
                actor?.email ||
                userProfile?.username ||
                userProfile?.userName ||
                userProfile?.displayName ||
                userProfile?.name ||
                "Staff member"
        };

        // Update the UI immediately; persist the per-staff acknowledgement in the background.
        const applyAcknowledgement = (item) => ({
            ...item,
            internalNotesAcknowledgements: {
                ...(item.internalNotesAcknowledgements || {}),
                [staffUid]: acknowledgement
            }
        });

        setLeads(previous => previous.map(item =>
            item.id === leadId ? applyAcknowledgement(item) : item
        ));
        setSelectedLead(previous =>
            previous?.id === leadId ? applyAcknowledgement(previous) : previous
        );

        try {
            await updateLead(leadId, {
                [`internalNotesAcknowledgements.${staffUid}`]: acknowledgement
            });
        } catch (ackError) {
            console.error("Unable to acknowledge Internal Notes on Lead open:", ackError);
            // Restore the unread state if persistence failed so the staff member
            // is prompted again on the next opening.
            setLeads(previous => previous.map(item => {
                if (item.id !== leadId) return item;
                const nextAcks = { ...(item.internalNotesAcknowledgements || {}) };
                if (existingAck) nextAcks[staffUid] = existingAck;
                else delete nextAcks[staffUid];
                return { ...item, internalNotesAcknowledgements: nextAcks };
            }));
        }
    };

    const getAIProposalStorageKey = leadId =>
    leadId
        ? `orbitz_ai_proposal_draft_${leadId}`
        : null;




const [editingLead, setEditingLead] =
    useState(null);

const [updatingLead, setUpdatingLead] =
    useState(false);

const [linkedClient, setLinkedClient] =
    useState(null);


    const [quotations, setQuotations] =
    useState([]);


const [showClientLinker, setShowClientLinker] =
    useState(false);

    const [showAIProposal, setShowAIProposal] =
    useState(false);

    const [aiProposalInputs, setAIProposalInputs] = useState(null);

    const [aiProposalLeadId, setAIProposalLeadId] =
    useState(null);

    const [isTemplateCreation, setIsTemplateCreation] =
    useState(false);

    const [aiProposalResult, setAIProposalResult] =
    useState(null);

    const [isLibraryResume, setIsLibraryResume] =
    useState(false);




    const handleResumeLibraryProposal = (proposal) => {
    if (!proposal) {
        return;
    }

    setAIProposalResult(proposal);

    setAIProposalPreviewMode(false);
    setAIProposalEditing(false);
    setShowAIProposal(false);
    setShowAIWhatsAppEditor(true);
};




    const [hasSavedAIProposal, setHasSavedAIProposal] =
    useState(false);



    useEffect(() => {
    const leadId =
        aiProposalLeadId;

    const storageKey =
        getAIProposalStorageKey(
            leadId
        );

    if (
        !storageKey ||
        !aiProposalResult
    ) {
        return;
    }

    try {
        localStorage.setItem(
            storageKey,
            JSON.stringify(
                aiProposalResult
            )
        );
    } catch (error) {
        console.error(
            "Could not save AI proposal:",
            error
        );
    }
}, [
    aiProposalResult,
    aiProposalLeadId
]);


useEffect(() => {
    // Do not overwrite a proposal currently opened from the Library.
    if (isLibraryResume) {
        return;
    }

    const leadId =
        selectedLead?.id;

    if (!leadId) {
        return;
    }

    const storageKey =
        getAIProposalStorageKey(
            leadId
        );

    if (!storageKey) {
        return;
    }

    try {
        const saved =
            localStorage.getItem(
                storageKey
            );

        if (saved) {
    setAIProposalResult(
        JSON.parse(saved)
    );

    setAIProposalLeadId(
        leadId
    );

    setHasSavedAIProposal(true);

} else {
    setAIProposalResult(null);
    setAIProposalLeadId(null);
    setHasSavedAIProposal(false);
}
    } catch (error) {
        console.error(
            "Could not restore AI proposal:",
            error
        );

        setAIProposalResult(null);
        setAIProposalLeadId(null);
        setHasSavedAIProposal(false);
    }
}, [
    selectedLead?.id
]);







const [aiProposalGenerating, setAIProposalGenerating] = useState(false);

const [aiProposalPreviewMode, setAIProposalPreviewMode] = useState(false);

const [aiProposalEditing, setAIProposalEditing] = useState(false);

const [showAIWhatsAppEditor, setShowAIWhatsAppEditor] = useState(false);


const [clientLinkLoading, setClientLinkLoading] =
    useState(false);

const [pendingClientLink, setPendingClientLink] = useState(null);

    const [clients, setClients] = useState([]);
    const [serviceRecords, setServiceRecords] = useState([]);

    const clientMap = Object.fromEntries(
    clients
        .filter(client => client?.clientId)
        .map(client => [
            client.clientId,
            client
        ])
);




    const [editingClient, setEditingClient] =
    useState(null);

    const [viewedClient, setViewedClient] =
    useState(null);

    const [clientBeforeLead, setClientBeforeLead] =
    useState(null);




    useEffect(() => {
    let active = true;

    async function loadClients() {
        try {
            const savedClients =
                await getClients();

            if (active) {
                setClients(savedClients);
            }
        } catch (error) {
            console.error(
                "Failed to load clients:",
                error
            );
        }
    }

    loadClients();

    return () => {
        active = false;
    };
}, []);


useEffect(() => {
    let active = true;

    async function loadClientServiceRecords() {
        try {
            const records = await getAllServiceRecords();
            if (active) setServiceRecords(Array.isArray(records) ? records : []);
        } catch (error) {
            console.error("Failed to load Client service records:", error);
            if (active) setServiceRecords([]);
        }
    }

    loadClientServiceRecords();
    return () => { active = false; };
}, []);



useEffect(() => {
    let active = true;

    async function loadQuotations() {
        try {
            const savedQuotations =
                await getAllDraftsFromFirestore();

            if (active) {
                setQuotations(
                    savedQuotations || []
                );
            }
        } catch (error) {
            console.error(
                "Failed to load quotations:",
                error
            );
        }
    }

    loadQuotations();

    return () => {
        active = false;
    };
}, []);



useEffect(() => {
    if (!initialLead) {
        return;
    }

    setSelectedLead(initialLead);
    acknowledgeInternalNoteOnOpen(initialLead);
}, [initialLead]);





useEffect(() => {
    if (!startTemplateCreation) {
        return;
    }

    setSelectedLead(null);
    setLinkedClient(null);
    setIsTemplateCreation(true);
    setAIProposalInputs(null);
    setAIProposalLeadId(null);
    setAIProposalResult(null);
    setAIProposalPreviewMode(false);
    setAIProposalEditing(false);
    setShowAIWhatsAppEditor(false);
    setShowAIProposal(true);

    if (typeof onTemplateCreationStarted === "function") {
        onTemplateCreationStarted();
    }
}, [startTemplateCreation, onTemplateCreationStarted]);




useEffect(() => {
    let cancelled = false;

    const restoreLibraryProposal = async () => {
        if (!resumeProposal?.proposal) {
            return;
        }

        setIsLibraryResume(true);

setIsTemplateCreation(
    resumeProposal.recordType === "template" ||
    (
        !resumeProposal.leadId &&
        resumeProposal.proposalType === "Template"
    )
);


      setAIProposalResult({
    ...resumeProposal.proposal,
    proposalLibraryId:
        resumeProposal.id ||
        resumeProposal.proposalLibraryId ||
        resumeProposal.proposal?.proposalLibraryId ||
        null
});

        // Restore the Lead context for delivery when this
        // library proposal is linked to an existing Lead.
        if (resumeProposal.leadId) {
            try {
                const lead = await getLeadById(
                    resumeProposal.leadId
                );

                if (cancelled) return;

                if (lead) {
                    setSelectedLead(lead);
                } else {
                    setSelectedLead(null);
                }
            } catch (error) {
                console.error(
                    "Failed to restore proposal Lead:",
                    error
                );

                if (!cancelled) {
                    setSelectedLead(null);
                }
            }
        } else {
            // Templates and standalone proposals must not
            // inherit a previously selected Lead.
            setSelectedLead(null);
        }

        if (cancelled) return;

        setAIProposalPreviewMode(false);
        setAIProposalEditing(false);
        setShowAIProposal(false);
        setShowAIWhatsAppEditor(true);
    };

    restoreLibraryProposal();

    return () => {
        cancelled = true;
    };
}, [resumeProposal]);





useEffect(() => {
    let cancelled = false;

    const prepareReusedProposal = async () => {

       


        if (!reuseProposal?.proposal) {
            return;
        }

        const leadId = reuseProposal.reuseLeadId;

        if (!leadId) {
            return;
        }

        try {
            const lead = await getLeadById(leadId);

            

            if (cancelled) return;

            if (!lead) {
                alert(
                    "The selected Lead could not be found. Please select a Lead again."
                );
                return;
            }

            const originalProposal = reuseProposal.proposal;

            // Make a new working copy without changing the original.
           
const customerName = String(
    lead.name || "Customer"
)
    .replace(/\r?\n/g, " ")
    .trim();

const originalGreeting = String(
    originalProposal.customerGreeting || ""
);

const updatedGreeting = originalGreeting
    ? /^(\s*)Dear\s+[^,\n]+,/i.test(originalGreeting)
        ? originalGreeting.replace(
            /^(\s*)Dear\s+[^,\n]+,/i,
            `$1Dear ${customerName},`
        )
        : `Dear ${customerName},\n${originalGreeting}`
    : `Dear ${customerName},\nWarm greetings from Orbitz Holidays! ✨`;

const reusedProposal = {
    ...originalProposal,

    // Clear the original ID so this copy can be saved as a new record.
    proposalLibraryId: null,

    proposalTitle:
        originalProposal.proposalTitle ||
        "Untitled Proposal",

    // Change only the customer greeting.
    customerGreeting: updatedGreeting,

    aiInputs: {
        ...(originalProposal.aiInputs || {}),
        customer: customerName,
    },
};




            setIsLibraryResume(true);
            setSelectedLead(lead);
            setAIProposalLeadId(lead.id);
            setAIProposalResult(reusedProposal);
            setAIProposalPreviewMode(false);
            setAIProposalEditing(false);
            setShowAIProposal(false);
            setShowAIWhatsAppEditor(true);

           


        } catch (error) {
            console.error(
                "Failed to prepare reused proposal:",
                error
            );

            if (!cancelled) {
                alert(
                    "Could not prepare the reused proposal. Please try again."
                );
            }
        }
    };

    prepareReusedProposal();

    return () => {
        cancelled = true;
    };
}, [reuseProposal]);




const getQuotationForLead = (lead) => {
    if (!lead || !Array.isArray(quotations)) {
        return null;
    }

    if (lead.id) {
        return (
            quotations.find(
                quotation =>
                    quotation.leadDocId === lead.id
            ) || null
        );
    }

    if (lead.leadId) {
        return (
            quotations.find(
                quotation =>
                    quotation.leadId === lead.leadId
            ) || null
        );
    }

    return null;
};




useEffect(() => {
    // While the Client linker is open, linkedClient also carries its temporary
    // possibleClients list. Do not let this background synchronization effect
    // overwrite that list when handleOpenClientLinker refreshes Client Master.
    if (showClientLinker) {
        return;
    }

    if (!selectedLead || clients.length === 0) {
        return;
    }

    if (
        !selectedLead.clientId &&
        !selectedLead.clientDocId
    ) {
        setLinkedClient(null);
        return;
    }

    const client = clients.find(item =>
        (
            selectedLead.clientDocId &&
            item.id === selectedLead.clientDocId
        ) ||
        (
            selectedLead.clientId &&
            item.clientId === selectedLead.clientId
        )
    );

    if (client) {
        setLinkedClient({
            client,
            possibleClients: [],
           relationshipType:
    selectedLead.clientRelationshipType ||
    "existing"
        });
    }
}, [selectedLead, clients, showClientLinker]);





const findPossibleClients = (lead) => {
    if (!lead) return [];

    const normalizeName = value =>
        String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
    const normalizeEmail = value =>
        String(value || "").trim().toLowerCase();
    const normalizeMobile = value =>
        String(value || "").replace(/\D/g, "");

    const leadName = normalizeName(lead.name);
    const leadEmail = normalizeEmail(lead.email);
    const leadMobile = normalizeMobile(lead.mobile);
    const retainedClientDocId = lead.previouslyLinkedClientDocId || "";
    const retainedClientId = lead.previouslyLinkedClientId || "";

    const matches = clients.map(client => {
        const clientName = normalizeName(client.clientName);
        const clientContactPerson = normalizeName(client.contactPerson);
        const clientEmail = normalizeEmail(client.email);
        const clientMobile = normalizeMobile(client.mobile);
        const matchReasons = [];
        let matchPriority = 99;

        if (leadMobile && clientMobile && leadMobile === clientMobile) {
            matchReasons.push("Exact mobile match");
            matchPriority = 0;
        }
        if (leadEmail && clientEmail && leadEmail === clientEmail) {
            matchReasons.push("Exact email match");
            matchPriority = Math.min(matchPriority, 1);
        }
        if (leadName && clientName && leadName === clientName) {
            matchReasons.push("Exact name match — verify identity");
            matchPriority = Math.min(matchPriority, 2);
        }

        const isRetainedClient =
            (retainedClientDocId && client.id === retainedClientDocId) ||
            (retainedClientId && client.clientId === retainedClientId);
        if (isRetainedClient) {
            matchReasons.push("Previously linked Client");
            matchPriority = Math.min(matchPriority, 3);
        }

        // Contact-person matches remain weaker suggestions; they are not
        // treated as an exact Client-name match.
        if (leadName && clientContactPerson && leadName === clientContactPerson && !matchReasons.includes("Exact name match — verify identity")) {
            matchReasons.push("Possible contact-name match — verify identity");
            matchPriority = Math.min(matchPriority, 4);
        }

        if (!matchReasons.length) return null;
        return { ...client, matchReasons, matchPriority };
    }).filter(Boolean);

    return matches.sort((a, b) =>
        a.matchPriority - b.matchPriority ||
        String(a.clientName || "").localeCompare(String(b.clientName || ""))
    );
};


const handleOpenClientLinker = async () => {
    if (!selectedLead) return;

    try {
        // Always match against the latest Client Master records.
        const latestClients = await getClients();
        const indexedMobileClient = selectedLead.mobile
            ? await getClientByMobile(selectedLead.mobile)
            : null;
        const completeClients = indexedMobileClient &&
            !latestClients.some(client => client.id === indexedMobileClient.id)
            ? [indexedMobileClient, ...latestClients]
            : latestClients;
        setClients(completeClients);

        // Use the same priority rules for every entry point. Exact email and
        // exact full-name matches are suggestions requiring explicit staff
        // confirmation; neither triggers automatic linking.
        const normalizeName = value =>
            String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
        const normalizeEmail = value =>
            String(value || "").trim().toLowerCase();
        const normalizeMobile = value =>
            String(value || "").replace(/\D/g, "");

        const leadName = normalizeName(selectedLead.name);
        const leadEmail = normalizeEmail(selectedLead.email);
        const leadMobile = normalizeMobile(selectedLead.mobile);
        const retainedDocId = selectedLead.previouslyLinkedClientDocId || "";
        const retainedClientId = selectedLead.previouslyLinkedClientId || "";

        const possibleClients = completeClients.map(client => {
            const reasons = [];
            const clientMobile = normalizeMobile(client.mobile);
            const clientEmail = normalizeEmail(client.email);
            const clientName = normalizeName(client.clientName);
            const contactName = normalizeName(client.contactPerson);
            let matchPriority = 99;

            if (leadMobile && clientMobile && leadMobile === clientMobile) {
                reasons.push("Exact mobile match");
                matchPriority = 0;
            }
            if (leadEmail && clientEmail && leadEmail === clientEmail) {
                reasons.push("Exact email match");
                matchPriority = Math.min(matchPriority, 1);
            }
            if (leadName && clientName && leadName === clientName) {
                reasons.push("Exact name match — verify identity");
                matchPriority = Math.min(matchPriority, 2);
            }

            const retained =
                (retainedDocId && client.id === retainedDocId) ||
                (retainedClientId && client.clientId === retainedClientId);
            if (retained) {
                reasons.push("Previously linked Client");
                matchPriority = Math.min(matchPriority, 3);
            }

            if (leadName && contactName && leadName === contactName && !reasons.some(reason => reason.startsWith("Exact name match"))) {
                reasons.push("Possible contact-name match — verify identity");
                matchPriority = Math.min(matchPriority, 4);
            }

            return reasons.length
                ? { ...client, matchReasons: reasons, matchPriority }
                : null;
        }).filter(Boolean).sort((a, b) =>
            a.matchPriority - b.matchPriority ||
            String(a.clientName || "").localeCompare(String(b.clientName || ""))
        );

        setPendingClientLink(null);
        setLinkedClient(previous => ({ ...(previous || {}), possibleClients }));
        setShowClientLinker(true);
    } catch (error) {
        console.error("Unable to load Client Master matches:", error);
        alert(`Unable to load existing clients: ${error?.message || error}`);
    }
};


const handleConfirmExistingClientLink = async (client, mobileChoice = "unchanged") => {
    if (!selectedLead || !client) return;

    try {
        let resolvedMobile = client.mobile || selectedLead.mobile || "";

        if (mobileChoice === "lead") {
            resolvedMobile = selectedLead.mobile || "";
            const currentUser = auth.currentUser;
            const actorUid = currentUser?.uid || userProfile?.uid || "";
            const actorUsername = userProfile?.username || userProfile?.userName ||
                userProfile?.staffUsername || userProfile?.loginUsername ||
                currentUser?.displayName || currentUser?.email || "";
            const actorRole = userProfile?.role || "unknown";

            if (!actorUid || !actorUsername || actorRole === "unknown") {
                alert("Unable to verify your staff identity. Please log in again and retry.");
                return;
            }

            const { matchReasons, ...clientData } = client;
            await updateClient(
                client.id,
                { ...clientData, mobile: resolvedMobile },
                {
                    uid: actorUid,
                    username: actorUsername,
                    role: actorRole,
                    reason: "Mobile number reconciled while linking an existing Client to a Lead"
                }
            );
        } else if (mobileChoice === "client") {
            resolvedMobile = client.mobile || "";
            await updateLead(selectedLead.id, { mobile: resolvedMobile });
        }

        const conversion = await recordLeadClientConversion(
            { ...selectedLead, mobile: resolvedMobile },
            client,
            "existing"
        );

        const refreshedClients = await getClients();
        setClients(refreshedClients);
        const savedClient = refreshedClients.find(item => item.id === client.id) || {
            ...client,
            mobile: resolvedMobile
        };

        const leadPatch = {
            mobile: resolvedMobile,
            clientId: savedClient.clientId,
            clientDocId: savedClient.id,
            clientRelationshipType: "existing",
            ...(conversion.isRelink ? {
                clientRelinkedAtISO: conversion.convertedAtISO,
                clientRelinkedByUid: conversion.actorUid,
                clientRelinkedByName: conversion.actorName,
                previouslyLinkedClientId: null,
                previouslyLinkedClientDocId: null,
                previouslyLinkedClientRelationshipType: null,
                temporarilyUnlinkedFromClientAtISO: null
            } : {
                convertedAt: conversion.convertedAtISO,
                convertedAtISO: conversion.convertedAtISO,
                clientConvertedAt: conversion.convertedAtISO,
                clientConvertedAtISO: conversion.convertedAtISO
            })
        };

        setLeads(previous => previous.map(lead =>
            lead.id === selectedLead.id ? { ...lead, ...leadPatch } : lead
        ));
        setSelectedLead(previous => previous ? { ...previous, ...leadPatch } : previous);
        setLinkedClient({
            client: { ...savedClient, mobile: resolvedMobile },
            possibleClients: [],
            relationshipType: "existing"
        });
        setPendingClientLink(null);
        setShowClientLinker(false);
    } catch (error) {
        console.error("Failed to link existing client:", error);
        alert("Unable to link existing client. Please try again.");
    }
};





    const [leadQuotationMap, setLeadQuotationMap] =
    useState({});



    const findMatchingClient = (lead) => {
    if (!lead?.mobile) {
        return null;
    }

    const leadMobile =
        String(lead.mobile).replace(/\D/g, "");

    if (!leadMobile) {
        return null;
    }

    return (
        clients.find(client => {
            const clientMobile =
                String(client.mobile || "")
                    .replace(/\D/g, "");

            return (
                clientMobile &&
                clientMobile === leadMobile
            );
        }) || null
    );
};



    /*
    =====================================================
    LOAD LEADS
    =====================================================
    */

    const loadLeads = async () => {

        try {

            setLoading(true);
            setError("");

            const data = await getAllLeads();

            // Attach the authoritative Service Completed lifecycle event to each
            // lead so cards can show historical completion dates as well as
            // dates stored directly on the lead document.
            const leadsWithLifecycleEvents = await Promise.all(
                (Array.isArray(data) ? data : []).map(async lead => {
                    try {
                        const lifecycleEvents = await getLeadLifecycleEvents(lead.id);
                        return { ...lead, lifecycleEvents };
                    } catch (lifecycleError) {
                        console.warn("Lead lifecycle events could not be loaded:", lead.id, lifecycleError);
                        return lead;
                    }
                })
            );

            setLeads(leadsWithLifecycleEvents);

        } catch (err) {

            console.error(
                "Lead loading failed:",
                err
            );

            setError(
                "Unable to load leads."
            );

        } finally {

            setLoading(false);

        }
    };


    useEffect(() => {

        loadLeads();

    }, []);



    useEffect(() => {

    const loadLeadQuotationMap = async () => {

        try {

            const drafts =
                await getAllDraftsFromFirestore();

            if (!Array.isArray(drafts)) {

                setLeadQuotationMap({});
                return;

            }

            const map = {};

            drafts.forEach(draft => {

                if (
                    draft?.leadId &&
                    draft?.quotationNo
                ) {

                    map[draft.leadId] =
                        draft.quotationNo;

                }

            });

            setLeadQuotationMap(map);

        } catch (error) {

            console.error(
                "Failed to load Lead quotation links:",
                error
            );

            setLeadQuotationMap({});

        }

    };

    loadLeadQuotationMap();

}, []);




    /*
    =====================================================
    FORM HANDLERS
    =====================================================
    */

    const handleChange = (field, value) => {

        setFormData(prev => ({
            ...prev,
            [field]: value
        }));

    };


    const resetForm = () => {

        setFormData({
            ...emptyLead,
            assignedTo:
                userProfile?.username ||
                userProfile?.displayName ||
                ""
        });

    };


    /*
    =====================================================
    CREATE LEAD
    =====================================================
    */

    const handleCreateLead = async () => {

        if (!formData.name.trim()) {

            setError(
                "Client name is required."
            );

            return;
        }

        if (!formData.mobile.trim()) {

            setError(
                "Mobile number is required."
            );

            return;
        }

        try {

            setSaving(true);
            setError("");

            await createLead({

    ...formData,

    destinationExplorerSnapshot: destinationExplorerSnapshot
        ? { ...destinationExplorerSnapshot, capturedAt: new Date().toISOString() }
        : null,

    createdBy:
        userProfile?.uid ||
        auth.currentUser?.uid ||
        "",

    createdByUsername:
        userProfile?.username ||
        userProfile?.userName ||
        userProfile?.staffUsername ||
        userProfile?.loginUsername ||
        "",

    createdByName:
        userProfile?.username ||
        userProfile?.userName ||
        userProfile?.staffUsername ||
        userProfile?.loginUsername ||
        userProfile?.displayName ||
        userProfile?.name ||
        userProfile?.email ||
        auth.currentUser?.displayName ||
        auth.currentUser?.email ||
        (String(userProfile?.role || "").toLowerCase() === "admin" ? "Admin" : "Original user unavailable")

});

            resetForm();
            setDestinationExplorerSnapshot(null);

            setShowForm(false);

            await loadLeads();

        } catch (err) {

            console.error(
                "Lead creation failed:",
                err
            );

            setError(
                "Unable to save lead. Please try again."
            );

        } finally {

            setSaving(false);

        }
    };


    const handleUpdateLead = async () => {

    if (!editingLead) return;

    if (!editingLead.name?.trim()) {
        setError("Client name is required.");
        return;
    }

    if (!editingLead.mobile?.trim()) {
        setError("Mobile number is required.");
        return;
    }

    try {

        setUpdatingLead(true);
        setError("");

       

        // ------------------------------------------
        // 2. UPDATE LEAD
        //    Keep Lead-specific information here.
        //    Do NOT use Lead name/mobile/email
        //    as the authoritative Client identity.
        // ------------------------------------------

        const {
            id,
            createdAt,
            updatedAt,
            ...updates
        } = editingLead;

        const previousLeadStatus = String(selectedLead?.status || "New").trim();
        const isConvertedClient = isConvertedToClientLead(selectedLead);
        const nextSelectedValue = String(
            isConvertedClient && editingLead.followUpStatus === "Service Completed"
                ? "Service Completed"
                : (editingLead.status || "New")
        ).trim();
        const isServiceCompletedForClient =
            isConvertedClient && nextSelectedValue === "Service Completed";
        const previousFollowUpOutcome = String(selectedLead?.followUpStatus || "").trim();
        const followUpStatusChanged = isServiceCompletedForClient
            ? previousFollowUpOutcome !== "Service Completed"
            : previousLeadStatus !== nextSelectedValue;
        const nextLeadStatus = isServiceCompletedForClient
            ? previousLeadStatus
            : nextSelectedValue;
        const currentUser = auth.currentUser;
        const isServiceCompleted = isServiceCompletedForClient ||
            (!isConvertedClient && ["Service Completed", "Tour Completed"].includes(nextSelectedValue));
        const serviceCompletedAtISO =
            followUpStatusChanged && isServiceCompleted ? new Date().toISOString() : null;
        // Prefer the authenticated account identity over generic profile labels.
        const actorName = currentUser?.email ||
            userProfile?.email ||
            (userProfile?.displayName && !["staff member", "staff", "user", "unknown"].includes(String(userProfile.displayName).trim().toLowerCase()) ? userProfile.displayName : "") ||
            (userProfile?.username && !["staff member", "staff", "user", "unknown"].includes(String(userProfile.username).trim().toLowerCase()) ? userProfile.username : "") ||
            currentUser?.displayName || "Staff member";
        const actorUid = currentUser?.uid || userProfile?.uid || "";
        // Record the actual successful Edit Lead save time separately from
        // createdAt. This timestamp drives the "Last Saved Update" display.
        const leadUpdatedAtISO = new Date().toISOString();

        // Persist the real completion timestamp and actor on the Lead in the
        // same write as the status transition. Backfill must never guess these
        // values from the general updatedAt field.
        await updateLead(id, {
            ...updates,
            updatedAt: leadUpdatedAtISO,
            status: nextLeadStatus,
            followUpStatus: isServiceCompletedForClient ? "Service Completed" : "",
            adults: Number(editingLead.adults || 0),
            children: Number(editingLead.children || 0),
            ...(serviceCompletedAtISO ? {
                serviceCompletedAtISO,
                serviceCompletedAt: serviceCompletedAtISO,
                serviceCompletedByUid: actorUid,
                serviceCompletedByName: actorName
            } : {})
        });

        if (followUpStatusChanged) {
            const previousValue = isServiceCompletedForClient
                ? (previousFollowUpOutcome || (previousLeadStatus === "Confirmed" ? "Confirmed" : "Follow-up pending"))
                : previousLeadStatus;
            const newValue = isServiceCompletedForClient ? "Service Completed" : nextSelectedValue;
            await appendLeadLifecycleEvent(id, {
                eventType: isServiceCompleted ? "service_completed" : "follow_up_status_changed",
                title: isServiceCompleted ? "Service Completed" : "Lead Progress Updated",
                details: isServiceCompleted
                    ? "Service Completed was recorded as the follow-up outcome for a converted Client. The Lead status remains Converted to Client."
                    : `Lead progress changed from ${previousValue} to ${newValue} in Edit Lead.`,
                previousValue,
                newValue,
                actorUid,
                actorName,
                ...(serviceCompletedAtISO ? { occurredAt: serviceCompletedAtISO } : {})
            });
        }

        // ------------------------------------------
        // 3. REFRESH LEADS
        // ------------------------------------------

        await loadLeads();

        // ------------------------------------------
        // 4. REFRESH SELECTED LEAD
        // ------------------------------------------

        setSelectedLead({
            ...editingLead,
            updatedAt: leadUpdatedAtISO,
            status: nextLeadStatus,
            followUpStatus: isServiceCompletedForClient ? "Service Completed" : "",
            adults: Number(editingLead.adults || 0),
            children: Number(editingLead.children || 0)
        });

        // Do not surface a newly edited note immediately after Save.
        // It becomes eligible for alert on the next Lead Details opening.
                setEditingLead(null);

    } catch (err) {

        console.error(
            "Lead update failed:",
            err
        );

        setError(
            "Unable to update lead. Please try again."
        );

    } finally {

        setUpdatingLead(false);

    }
};


const handleDeleteLead = async (lead) => {

    // Deletion is an Admin-only action. Keep this guard even though the
    // Delete control is hidden from Staff in the Lead Actions UI.
    if (String(userProfile?.role || "").trim().toLowerCase() !== "admin") {
        return;
    }

    if (!lead?.id) {
        return;
    }

    const leadLabel =
        [
            lead.leadId,
            lead.name
        ]
            .filter(Boolean)
            .join(" — ");

    try {

        setError("");

        // ------------------------------------------
        // FIND LINKED QUOTATION FIRST
        // ------------------------------------------

        const linkedDraft =
            await getDraftByLeadDocId(
                lead.id
            );

        // ------------------------------------------
        // CLEAR CONFIRMATION MESSAGE
        // ------------------------------------------

        const confirmationMessage =
            linkedDraft?.quotationNo
                ? (
                    `Delete Lead ${leadLabel || "this lead"}?\n\n` +
                    `This Lead has a linked quotation:\n` +
                    `${linkedDraft.quotationNo}\n\n` +
                    `The quotation will remain in Draft Library, but its Lead relationship will be removed.`
                )
                : (
                    `Delete Lead ${leadLabel || "this lead"}?\n\n` +
                    `This Lead has no linked quotation.\n\n` +
                    `Only the Lead will be deleted.`
                );

        const confirmed =
            window.confirm(
                confirmationMessage
            );

        if (!confirmed) {
            return;
        }

        // ------------------------------------------
        // UNLINK QUOTATION
        // ------------------------------------------

        if (linkedDraft?.quotationNo) {

            await unlinkDraftFromLead(
                linkedDraft.quotationNo
            );

        }

        // ------------------------------------------
        // DELETE LEAD
        // ------------------------------------------

        await deleteLead(
            lead.id
        );

        // ------------------------------------------
        // REFRESH LEAD LIST
        // ------------------------------------------

        await loadLeads();

        if (
            selectedLead?.id ===
            lead.id
        ) {
            setSelectedLead(null);
            setEditingLead(null);
                }

    } catch (error) {

        console.error(
            "Lead deletion failed:",
            error
        );

        setError(
            "Unable to delete Lead. Please try again."
        );

    }

};





const getFollowUpStatus = (dateValue) => {

    if (!dateValue) {
        return "none";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const followUpDate =
        new Date(dateValue + "T00:00:00");

    followUpDate.setHours(0, 0, 0, 0);

    if (followUpDate < today) {
        return "overdue";
    }

    if (
        followUpDate.getTime() ===
        today.getTime()
    ) {
        return "today";
    }

    return "upcoming";
};

const isFollowUpExemptStatus = (status) =>
    status === "Confirmed" || status === "Service Completed" || status === "Tour Completed";

const isLeadFollowUpExempt = (lead) =>
    isFollowUpExemptStatus(lead?.status) || (isConvertedToClientLead(lead) && isServiceCompletedFollowUp(lead));

const getFollowUpDisplayLabel = (lead) => {
    if (lead?.followUpStatus === "Service Completed") return "Service Completed";
    if (lead?.status === "Confirmed") return "Confirmed";
    if (lead?.status === "Service Completed" || lead?.status === "Tour Completed") return "Service Completed";
    return lead?.nextFollowUp
        ? formatLeadDateDisplay(lead.nextFollowUp)
        : "Set date";
};


    const filteredLeads = leads.filter(lead => {

    const search =
        searchText.trim().toLowerCase();

    const matchesSearch =
        !search ||
        [
            lead.name,
            lead.mobile,
            lead.email,
            lead.destination,
            lead.leadId
        ]
            .filter(Boolean)
            .some(value =>
                String(value)
                    .toLowerCase()
                    .includes(search)
            );

    const matchesSource =
        sourceFilter === "All" ||
        lead.source === sourceFilter;

    // Normalize legacy status values for consistent matching.
    const normalizedLeadStatus = String(
        lead.status === "Tour Completed" ? "Service Completed" : (lead.status || "New")
    ).trim().toLowerCase();

    // Conversion and service completion are independent dimensions:
    // a converted Client may also have a manually selected Service Completed
    // follow-up outcome, so both filters must be able to include that record.
    const isConvertedForStatusFilter =
        Boolean(lead.clientId || lead.clientDocId);

    const hasServiceCompletedOutcome =
        isServiceCompletedFollowUp(lead) ||
        normalizedLeadStatus === "service completed";

    const normalizedStatusFilter = String(statusFilter || "All").trim().toLowerCase();
    const hasInternalNote = Boolean(String(lead.notes || "").trim());

    const matchesStatus =
        normalizedStatusFilter === "all" ||
        (normalizedStatusFilter === "note" && hasInternalNote) ||
        (normalizedStatusFilter === "converted to client" && isConvertedForStatusFilter) ||
        (normalizedStatusFilter === "service completed" && hasServiceCompletedOutcome) ||
        (
            normalizedStatusFilter !== "converted to client" &&
            normalizedStatusFilter !== "service completed" &&
            !isConvertedForStatusFilter &&
            normalizedLeadStatus === normalizedStatusFilter
        );

    const matchesDestination =
        destinationFilter === "All" ||
        String(lead.destination || "").trim().toLowerCase() ===
            destinationFilter.trim().toLowerCase();

    const followUpStatus =
        isLeadFollowUpExempt(lead)
            ? "none"
            : getFollowUpStatus(lead.nextFollowUp);

    const matchesFollowUp =
        followUpFilter === "All" ||
        (followUpFilter === "Today" &&
            followUpStatus === "today") ||
        (followUpFilter === "Overdue" &&
            followUpStatus === "overdue") ||
        (followUpFilter === "Upcoming" &&
            followUpStatus === "upcoming") ||
        (followUpFilter === "No Follow-up" &&
            followUpStatus === "none");

    return (
        matchesSearch &&
        matchesSource &&
        matchesStatus &&
        matchesDestination &&
        matchesFollowUp
    );
});

    /*
    =====================================================
    STYLES
    =====================================================
    */

   


    const cardStyle = {
        background: "#fff",
        border: "1px solid #dbe3ea",
        borderRadius: "10px",
        boxSizing: "border-box"
    };


    return (
        <div
            style={{
                minHeight: "calc(100vh - 62px)",
                width: "100%",
                background: "#f4f7fa",
                padding: "20px 26px 32px",
                boxSizing: "border-box"
            }}
        >

            {/* PAGE HEADER */}

           <div
    style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "20px",
        marginBottom: "16px",
        padding: "18px 22px",
        minHeight: "82px",
        borderRadius: "14px",
        background: "linear-gradient(108deg, #063b53 0%, #087e8b 42%, #36c5c0 68%, #e8fbf8 100%)",
        boxShadow: "0 5px 16px rgba(8, 91, 112, .16)",
        boxSizing: "border-box",
        flexWrap: "wrap"
    }}
>
    <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
        <div style={{
            width: "52px", height: "52px", borderRadius: "12px",
            display: "flex", alignItems: "center", justifyContent: "center",
            background: "linear-gradient(145deg, rgba(28,190,199,.42), rgba(4,91,119,.72))",
            border: "1px solid rgba(220,255,255,.58)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,.22), 0 3px 10px rgba(0,25,45,.18)",
            color: "#ffffff", flexShrink: 0
        }}>
            <svg width="31" height="31" viewBox="0 0 32 32" aria-hidden="true" style={{ display: "block" }}>
                <circle cx="12" cy="10" r="5" fill="#ffffff" />
                <circle cx="23" cy="12" r="4" fill="#ffffff" opacity=".96" />
                <path d="M2.5 27c.3-5.4 4.1-9 9.5-9s9.2 3.6 9.5 9v1H2.5z" fill="#ffffff" />
                <path d="M19.5 19.2c1-.8 2.2-1.2 3.6-1.2 4 0 6.4 2.8 6.4 7v1h-6.7c-.2-2.7-1.3-5-3.3-6.8z" fill="#ffffff" opacity=".96" />
            </svg>
        </div>
        <div style={{ borderLeft: "2px solid rgba(255,255,255,.65)", paddingLeft: "16px" }}>
            <h1 style={{ margin: 0, fontSize: "23px", fontWeight: 850, color: "#ffffff", letterSpacing: "-.35px" }}>
                Lead Management
            </h1>
            <p style={{ margin: "5px 0 0", fontSize: "13px", fontWeight: 700, color: "#fff2a8" }}>
                Central record of Orbitz business enquiries.
            </p>
        </div>
    </div>

</div>


            {/* ERROR */}

            {error && (
                <div
                    style={{
                        marginBottom: "14px",
                        padding:
                            "10px 12px",
                        background:
                            "#fef2f2",
                        border:
                            "1px solid #fecaca",
                        color:
                            "#b91c1c",
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: 600
                    }}
                >
                    {error}
                </div>
            )}


           {/* NEW LEAD FORM */}

{showForm && (
    <div className="orbitz-lead-workspace-overlay orbitz-lead-create-workspace">
      <div className="orbitz-lead-workspace-topline">
        <div>
          <div className="orbitz-lead-breadcrumb">Lead Management <span>›</span> Leads <span>›</span> <strong>New Lead</strong></div>
          <h1 className="orbitz-new-lead-heading"><span className="orbitz-new-lead-heading-icon" aria-hidden="true">✈</span><span>New Lead</span></h1>
          <p>Create and organize a new customer enquiry.</p>
        </div>
        <button type="button" className="orbitz-lead-workspace-back" onClick={() => { setShowForm(false); setError(""); }}>← Back to Leads</button>
      </div>
      <div className="orbitz-lead-workspace-content">
    <LeadForm
        formData={formData}
        setFormData={setFormData}
        onDestinationSnapshotChange={setDestinationExplorerSnapshot}
        handleChange={handleChange}
        handleCreateLead={handleCreateLead}
        saving={saving}
        onClose={() => {
            setShowForm(false);
            setError("");
        }}
        cardStyle={cardStyle}
    />
      </div>
    </div>
)}


            {/* LEAD LIST */}

            <style>{`
                /* Only the Lead Grid search/filter toolbar remains visible while the page scrolls. */
                .orbitz-lead-grid-filter-sticky{position:sticky;top:var(--orbitz-module-topbar-height,72px);z-index:80;background:#fbfdff!important;box-shadow:0 5px 12px rgba(16,55,75,.08);}
                /* Give each of the five search/filter controls a crisp, consistent outline. */
                .orbitz-lead-grid-filter-sticky>input,
                .orbitz-lead-grid-filter-sticky>div{box-sizing:border-box;border:1px solid #8daab8!important;border-radius:9px!important;background-color:#fff!important;}
                .orbitz-lead-grid-filter-sticky>input:hover,
                .orbitz-lead-grid-filter-sticky>div:hover{border-color:#648b9c!important;}
                .orbitz-lead-grid-filter-sticky>input:focus,
                .orbitz-lead-grid-filter-sticky>div:focus-within{outline:none;border-color:#078b91!important;box-shadow:0 0 0 2px rgba(8,139,145,.12);}
                @media(max-width:760px){.orbitz-lead-grid-filter-sticky{top:var(--orbitz-module-topbar-height,108px)}}
                .orbitz-lead-edit-grid{max-width:1420px;margin:0 auto;padding:26px;background:#fff;border:1px solid #d8e6eb;border-radius:16px;box-shadow:0 8px 26px rgba(18,58,78,.07);gap:18px 22px!important}.orbitz-lead-edit-grid>div{padding:13px 14px;background:#f8fbfc;border:1px solid #e1ebef;border-radius:11px;min-width:0}.orbitz-lead-edit-grid input,.orbitz-lead-edit-grid select,.orbitz-lead-edit-grid textarea{min-height:42px;border-radius:8px!important;border:1px solid #cbdde4!important;background:#fff!important}.orbitz-lead-edit-grid input:focus,.orbitz-lead-edit-grid select:focus,.orbitz-lead-edit-grid textarea:focus{outline:none;border-color:#078b91!important;box-shadow:0 0 0 3px rgba(8,145,145,.12)}
                .orbitz-lead-workspace-overlay{position:fixed;top:var(--orbitz-module-topbar-height,72px);left:0;right:0;bottom:0;z-index:1100;background:linear-gradient(145deg,#f3f8fa 0%,#edf4f7 52%,#e8f5f3 100%);overflow-y:auto;padding:28px clamp(18px,3vw,48px) 36px;box-sizing:border-box}.orbitz-lead-workspace-topline{max-width:1480px;margin:0 auto 20px;display:flex;justify-content:space-between;align-items:center;gap:20px;padding:5px 2px 18px;border-bottom:1px solid #d5e4e9}.orbitz-lead-breadcrumb{font-size:11px;color:#6c8290;font-weight:700;letter-spacing:.2px}.orbitz-lead-breadcrumb span{padding:0 7px;color:#a2b5bf}.orbitz-lead-breadcrumb strong{color:#087c70}.orbitz-new-lead-heading{display:flex!important;align-items:center;gap:12px!important;margin:9px 0 3px!important;color:#153b50!important;font-size:28px!important;font-weight:900!important;letter-spacing:-.65px!important}.orbitz-new-lead-heading-icon{display:grid;place-items:center;width:42px;height:42px;flex:0 0 42px;border-radius:13px;background:linear-gradient(135deg,#087e8b 0%,#07506b 100%);color:#fff;font-size:21px;box-shadow:0 5px 13px rgba(7,82,105,.24);border:1px solid rgba(255,255,255,.72)}.orbitz-lead-workspace-topline h1{margin:9px 0 3px;color:#153b50;font-size:27px;font-weight:850;letter-spacing:-.6px}.orbitz-lead-workspace-topline p{margin:0;color:#6a8290;font-size:13px}.orbitz-lead-workspace-back{border:1px solid #c7d9e0;background:#fff;color:#31586b;padding:10px 15px;border-radius:9px;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 2px 6px rgba(16,55,75,.05)}.orbitz-lead-workspace-content{max-width:1480px;margin:0 auto}.orbitz-lead-create-workspace .orbitz-lead-form-shell{margin:0;border-radius:16px;box-shadow:0 12px 32px rgba(16,58,76,.09)}.orbitz-lead-create-workspace .orbitz-lead-form-heading{display:none}.orbitz-lead-create-workspace .orbitz-lead-form-body{padding:26px}.orbitz-lead-create-workspace .orbitz-lead-form-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}.orbitz-lead-create-workspace .orbitz-lead-form-actions{position:sticky;bottom:-26px;background:rgba(255,255,255,.96);backdrop-filter:blur(12px);margin:24px -26px -26px;padding:16px 26px;border-top:1px solid #dce9ed;z-index:4}.orbitz-lead-new-action{appearance:none;border:0;border-radius:0;background:transparent;color:#087b62;padding:9px 3px 8px;font-size:14px;font-weight:850;letter-spacing:.1px;cursor:pointer;display:inline-flex;align-items:center;gap:7px;position:relative;box-shadow:none;transition:color .18s ease,transform .18s ease;white-space:nowrap}.orbitz-lead-new-action::after{content:"";position:absolute;left:0;right:0;bottom:1px;height:2px;background:linear-gradient(90deg,#087b62,#35c5a0);transform:scaleX(.42);transform-origin:left;transition:transform .2s ease}.orbitz-lead-new-action:hover{color:#045b49;transform:translateY(-1px)}.orbitz-lead-new-action:hover::after,.orbitz-lead-new-action:focus-visible::after{transform:scaleX(1)}.orbitz-lead-new-action:focus-visible{outline:2px solid #0d9488;outline-offset:5px}
                .lead-table-scroll { width:100%; overflow:visible !important; }
                .lead-table-grid { width:100%; box-sizing:border-box; }
                .lead-table-header { display:none !important; }
                .lead-card-list { width:100%; min-width:0 !important; box-sizing:border-box; display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; padding:14px; background:linear-gradient(180deg,#f5fbfd 0%,#f8fafc 100%); align-items:stretch; }
                .lead-table-row { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7px; align-items:stretch; min-width:0; padding:10px; border:1px solid #b8cfd8; border-top:3px solid var(--lead-source-accent,#80cbc4); border-radius:15px; background:#fff; box-shadow:0 3px 12px rgba(18,57,78,.065); transition:box-shadow .16s ease,border-color .16s ease,transform .16s ease; position:relative; overflow:visible; }
                .lead-table-row::after { content:none !important; display:none !important; }

                .lead-table-row > div:nth-child(3) { position:relative; z-index:1; padding-top:23px !important; }
                .lead-table-row > div:nth-child(3)::before { color:#eafff5 !important; font-size:9px !important; font-weight:950 !important; letter-spacing:.7px !important; text-shadow:0 1px 2px rgba(0,35,24,.55); }
                .lead-table-row > div:nth-child(3) { color:#ffffff !important; }
                .lead-table-row > div:nth-child(3) > * { color:#ffffff; }
                /* NOTE star is anchored to the Lead card itself, not the first grid cell. */
                .lead-table-row > .orbitz-lead-note-star {
                    position:absolute !important;
                    top:-14px !important;
                    right:-13px !important;
                    left:auto !important;
                    bottom:auto !important;
                    z-index:20 !important;
                    width:54px !important;
                    height:52px !important;
                    min-width:54px !important;
                    padding:0 !important;
                    margin:0 !important;
                    display:block !important;
                    overflow:visible !important;
                    border:0 !important;
                    border-radius:0 !important;
                    background:transparent !important;
                    clip-path:none !important;
                    box-shadow:none !important;
                    filter:none;
                    pointer-events:auto;
                    cursor:pointer;
                    transform-origin:50% 50%;
                }
                .lead-table-row > .orbitz-lead-note-star .orbitz-lead-note-preview {
                    position:absolute;
                    top:42px;
                    right:8px;
                    width:min(300px,calc(100vw - 48px));
                    max-height:220px;
                    overflow:auto;
                    padding:12px 14px;
                    box-sizing:border-box;
                    border:1px solid rgba(20,67,88,.18);
                    border-radius:11px;
                    background:rgba(255,255,255,.98);
                    color:#17384b !important;
                    box-shadow:0 12px 30px rgba(10,39,57,.22);
                    clip-path:none;
                    z-index:80;
                    text-align:left;
                    white-space:normal;
                    font-size:11px;
                    line-height:1.5;
                    font-weight:600;
                    letter-spacing:0;
                    text-shadow:none;
                    transform:none;
                }
                .orbitz-lead-note-preview-title { color:#087b70; font-size:10px; font-weight:900; letter-spacing:.45px; text-transform:uppercase; margin-bottom:6px; }
                .orbitz-lead-note-preview-body { color:#29495b; overflow-wrap:anywhere; white-space:pre-wrap; }
                .orbitz-lead-note-star:focus-visible { outline:2px solid #0d9488; outline-offset:3px; }
                .lead-table-row > .orbitz-lead-note-star::before {
                    content:"";
                    position:absolute;
                    inset:5px;
                    clip-path:polygon(50% 0%,62% 27%,91% 17%,78% 45%,100% 62%,70% 68%,67% 100%,50% 80%,31% 100%,29% 69%,0% 61%,22% 43%,10% 15%,40% 27%);
                    background:linear-gradient(145deg,#68758f 0%,#35445f 100%);
                    filter:drop-shadow(0 3px 4px rgba(35,48,73,.30));
                }
                .lead-table-row > .orbitz-lead-note-star span {
                    position:absolute !important;
                    inset:0 !important;
                    z-index:2 !important;
                    display:flex !important;
                    align-items:center !important;
                    justify-content:center !important;
                    width:100% !important;
                    height:100% !important;
                    padding:0 !important;
                    margin:0 !important;
                    color:#fff !important;
                    font-size:9px !important;
                    font-weight:950 !important;
                    letter-spacing:.2px !important;
                    line-height:1 !important;
                    text-align:center !important;
                    text-shadow:0 1px 2px rgba(12,22,42,.75) !important;
                    transform:translateY(1px) !important;
                    white-space:nowrap !important;
                }
                .lead-table-row > .orbitz-lead-note-star.is-read {
                    background:transparent !important;
                    filter:none !important;
                }
                .lead-table-row > .orbitz-lead-note-star.is-read::before {
                    background:linear-gradient(145deg,#17294b 0%,#030b1c 100%);
                }
                .lead-table-row > .orbitz-lead-note-star.is-empty {
                    visibility:hidden !important;
                    animation:none !important;
                }
                .lead-table-row > .orbitz-lead-note-star.is-unread {
                    background:transparent !important;
                    filter:none !important;
                    animation:orbitzLeadNoteAdPulse 1.35s cubic-bezier(.45,0,.2,1) infinite;
                }
                .lead-table-row > .orbitz-lead-note-star.is-unread::before {
                    background:linear-gradient(145deg,#ff5578 0%,#e3264f 52%,#9f1239 100%);
                }
                @keyframes orbitzLeadNoteAdPulse {
                    0%,100% {
                        transform:scale(.58) rotate(-8deg);
                        filter:drop-shadow(0 1px 2px rgba(30,40,60,.18));
                    }
                    38% {
                        transform:scale(1.16) rotate(5deg);
                        filter:drop-shadow(0 0 11px rgba(227,38,79,.82));
                    }
                    58% { transform:scale(1.04) rotate(-2deg); }
                    76% { transform:scale(1.12) rotate(2deg); }
                }
                @media (prefers-reduced-motion:reduce) {
                    .lead-table-row > .orbitz-lead-note-star.is-unread { animation:none; }
                }

                .lead-table-row:hover { border-color:#20c982; box-shadow:0 7px 18px rgba(18,77,99,.12); transform:translateY(-1px); }
                .lead-table-row > div { position:relative; min-width:0; box-sizing:border-box; padding:21px 8px 8px !important; border:1px solid transparent; border-radius:9px; overflow-wrap:anywhere; text-align:left !important; color:#12364f; font-size:11px; font-weight:750; }
                .lead-table-row > div:nth-child(3) { background:#eaf5fa; border-color:#d8eaf2; }
                .lead-table-row > div:nth-child(4) { background:#e5f5f2; border-color:#d1ece6; }
                .lead-table-row > div:nth-child(5) { background:#f0edff; border-color:#e4defc; }
                .lead-table-row > div:nth-child(6) { background:#e8f3fb; border-color:#d8e9f5; }
                .lead-table-row > div:nth-child(7) { background:#e8f0ff; border-color:#d8e4fb; }
                .lead-table-row > div:nth-child(8) { background:#e8f7ef; border-color:#d5eee0; }
                .lead-table-row > div:nth-child(9) { background:#edf4f6; border-color:#dce8eb; }
                .lead-table-row > div::before { position:absolute; top:7px; left:8px; color:#668092; font-size:8px; font-weight:850; letter-spacing:.45px; text-transform:uppercase; line-height:1; }
                .lead-table-row > div:nth-child(2)::before { content:"SOURCE"; }
                .lead-table-row > div:nth-child(3)::before { content:"NAME"; }
                .lead-table-row > div:nth-child(4)::before { content:"MOBILE"; }
                .lead-table-row > div:nth-child(5)::before { content:"DESTINATION"; }
                .lead-table-row > div:nth-child(6)::before { content:"TRAVEL"; }
                .lead-table-row > div:nth-child(7)::before { content:"STATUS"; }
                .lead-table-row > div:nth-child(8)::before { content:"CREATED & FOLLOW-UP"; }
                .lead-table-row > div:nth-child(9)::before { content:"ASSIGNED TO"; }
                .lead-table-row > div:nth-child(7), .lead-table-row > div:nth-child(8) { display:flex; flex-direction:column; align-items:flex-start !important; justify-content:flex-start !important; gap:4px; }
                .lead-table-row > div:nth-child(7) span, .lead-table-row > div:nth-child(8) span { display:inline-flex !important; align-items:center; justify-content:flex-start !important; align-self:flex-start; max-width:100%; padding:0 !important; border:0 !important; border-radius:0 !important; background:transparent !important; box-shadow:none !important; text-align:left !important; white-space:normal !important; line-height:1.25 !important; }
                .lead-table-row > div:nth-child(10) { grid-column:1 / -1; display:flex; align-items:center; justify-content:flex-end; gap:6px; padding:3px 8px !important; min-height:34px; background:#103b43; border:1px solid #0d333a; border-radius:8px; }
                .lead-table-row > div:nth-child(10)::before { content:"LEAD ACTIONS"; position:static; margin-right:auto; color:#b8d8d4; font-size:8px; letter-spacing:.55px; }
                .lead-list-heading { display:flex !important; flex-direction:row !important; align-items:center !important; justify-content:space-between !important; gap:16px !important; padding:10px 18px !important; text-align:left !important; background:linear-gradient(90deg,#f0f8fb 0%,#ffffff 72%) !important; border-top:1px solid #e1edf2; border-bottom:1px solid #e1edf2; min-height:52px; box-sizing:border-box; }.lead-list-heading-summary{display:flex;align-items:center;gap:12px;min-width:0}.lead-list-heading .orbitz-lead-new-action{margin-left:auto;flex-shrink:0;padding:8px 2px 9px;font-size:13px}.lead-list-heading .orbitz-lead-new-action::after{bottom:2px}@media(max-width:480px){.lead-list-heading{padding:9px 11px!important;gap:8px!important}.lead-list-heading-summary{gap:7px}.lead-list-heading-count{font-size:10px!important;padding:4px 6px!important}.lead-list-heading .orbitz-lead-new-action{font-size:12px}}
                .lead-list-heading-label { font-size:17px !important; font-weight:850 !important; color:#123b55 !important; letter-spacing:-.2px; }
                .lead-list-heading-count { display:inline-flex !important; align-items:center; padding:4px 9px !important; border-radius:7px !important; background:#e5f2f7 !important; color:#24556d !important; font-size:11px !important; font-weight:800 !important; }
                @media (max-width:1500px) { .lead-card-list { grid-template-columns:repeat(3,minmax(0,1fr)); } }
                @media (max-width:900px){.orbitz-lead-create-workspace .orbitz-lead-form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.orbitz-lead-workspace-topline{align-items:flex-start;flex-direction:column}}@media (max-width:760px){.orbitz-lead-workspace-overlay{top:108px}}@media (max-width:620px){.orbitz-lead-create-workspace .orbitz-lead-form-grid{grid-template-columns:minmax(0,1fr)}.orbitz-lead-workspace-overlay{padding:18px 12px 24px}.orbitz-lead-create-workspace .orbitz-lead-form-body{padding:16px}.orbitz-lead-create-workspace .orbitz-lead-form-actions{margin:20px -16px -16px;padding:14px 16px}}
                @media (max-width:1050px) { .lead-card-list { grid-template-columns:repeat(2,minmax(0,1fr)); } }
                @media (max-width:620px) { .lead-card-list { grid-template-columns:minmax(0,1fr); padding:9px; gap:9px; } .lead-table-row { padding:9px; gap:7px; } }

                /* New Lead full-screen scenic workspace */
                .orbitz-lead-create-workspace{top:var(--orbitz-module-topbar-height,72px)!important;left:0!important;right:0!important;bottom:0!important;width:100vw!important;max-width:none!important;padding:24px clamp(18px,2.5vw,38px) 28px!important;overflow-y:auto!important;box-sizing:border-box!important;background-image:linear-gradient(145deg,#edf7f8 0%,#e7f3f5 52%,#e5f3ef 100%)!important;background-size:cover!important;background-position:center!important;background-attachment:scroll!important;z-index:12000!important}
                .orbitz-lead-create-workspace .orbitz-lead-workspace-topline{max-width:none!important;width:100%!important;margin:0 0 18px!important;padding:18px 22px!important;border:1px solid rgba(255,255,255,.88)!important;border-left:5px solid #087e8b!important;border-radius:17px!important;background:linear-gradient(105deg,rgba(231,245,249,.97) 0%,rgba(220,243,239,.94) 58%,rgba(239,248,250,.94) 100%)!important;backdrop-filter:blur(14px)!important;box-shadow:0 10px 28px rgba(13,55,73,.16)!important}
                .orbitz-lead-create-workspace .orbitz-lead-workspace-content{width:100%!important;max-width:none!important;margin:0!important}
                .orbitz-lead-create-workspace .orbitz-lead-form-shell{width:100%!important;max-width:none!important;margin:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;overflow:visible!important}
                .orbitz-lead-create-workspace .orbitz-lead-form-body{padding:0!important;background:transparent!important}
                .orbitz-lead-create-workspace .orbitz-lead-form-actions{position:static!important;bottom:auto!important;z-index:auto!important;width:calc((100% - 18px) * .65)!important;margin:16px 0 10px!important}
                @media(max-width:760px){.orbitz-lead-create-workspace{padding:14px 12px 20px!important}.orbitz-lead-create-workspace .orbitz-lead-workspace-topline{align-items:flex-start!important;padding:14px!important}}
            `}</style>

            <div
                style={{
                    ...cardStyle,
                    // Keep overflow visible so the filter toolbar can stick to the page scroll.
                    overflow: "visible"
                }}
            >

<div
    className="orbitz-lead-grid-filter-sticky"
    style={{
        padding: "12px 14px",
        borderBottom: "1px solid #e2e8f0",
        display: "grid",
        gridTemplateColumns:
    "minmax(220px, 1.6fr) repeat(4, minmax(145px, 1fr))",
        gap: "10px",
        background: "#fbfdff",
        boxSizing: "border-box"
    }}
>

    <input
        type="text"
        value={searchText}
        onChange={e =>
            setSearchText(e.target.value)
        }
        placeholder="Search name, mobile, email, destination or Lead ID..."
        style={fieldStyle}
    />

    <OrbitzSelect
        value={sourceFilter}
        onChange={e =>
            setSourceFilter(e.target.value)
        }
        style={fieldStyle}
    >
        <option value="All">
            All Sources
        </option>

        {LEAD_SOURCES.map(source => (
            <option
                key={source}
                value={source}
            >
                {source}
            </option>
        ))}
    </OrbitzSelect>

    <OrbitzSelect
        value={statusFilter}
        onChange={e =>
            setStatusFilter(e.target.value)
        }
        style={fieldStyle}
    >
        <option value="All">
            All Statuses
        </option>

        <option value="Converted to Client">
            Converted to Client
        </option>

        <option value="Note">
            Note
        </option>

        {LEAD_STATUSES.map(status => (
            <option
                key={status}
                value={status}
            >
                {status}
            </option>
        ))}
    </OrbitzSelect>

    <OrbitzSelect
        value={destinationFilter}
        onChange={e => setDestinationFilter(e.target.value)}
        style={fieldStyle}
    >
        <option value="All">All Destinations</option>
        {[...new Set(
            leads
                .map(lead => String(lead.destination || "").trim())
                .filter(Boolean)
        )]
            .sort((a, b) => a.localeCompare(b))
            .map(destination => (
                <option key={destination} value={destination}>
                    {destination}
                </option>
            ))}
    </OrbitzSelect>

        <OrbitzSelect
        value={followUpFilter}
        onChange={e =>
            setFollowUpFilter(e.target.value)
        }
        style={fieldStyle}
    >
        <option value="All">
            All Follow-ups
        </option>

        <option value="Today">
            Today
        </option>

        <option value="Overdue">
            Overdue
        </option>

        <option value="Upcoming">
            Upcoming
        </option>

        <option value="No Follow-up">
            No Follow-up
        </option>
    </OrbitzSelect>

</div>

                <div className="lead-list-heading">
                    <div className="lead-list-heading-summary">
                        <div className="lead-list-heading-label">Leads</div>
                        <div className="lead-list-heading-count">
                            {filteredLeads.length} of {leads.length} lead{leads.length === 1 ? "" : "s"}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => { setError(""); resetForm(); setDestinationExplorerSnapshot(null); setShowForm(true); }}
                        className="orbitz-lead-new-action"
                        aria-label="Create a new lead"
                    >
                        <span aria-hidden="true">＋</span> New Lead
                    </button>
                </div>

                {loading ? (

                    <div
                        style={{
                            padding: "30px",
                            textAlign: "center",
                            color: "#64748b",
                            fontSize: "13px"
                        }}
                    >
                        Loading leads...
                    </div>

                ) : leads.length === 0 ? (

                    <div
                        style={{
                            padding: "40px",
                            textAlign: "center",
                            color: "#94a3b8",
                            fontSize: "13px"
                        }}
                    >
                        No leads yet.
                        <br />
                        Create the first lead using
                        <strong>
                            {" + New Lead"}
                        </strong>.
                    </div>

                ) : (

                    <div className="lead-table-scroll" style={{ overflowX: "auto" }}>

                        <div className="lead-card-list">

                            {/* TABLE HEADER */}

                            <div className="lead-table-grid lead-table-header">

                                <div>🔗 SOURCE</div>
                                <div>👤 CLIENT</div>
                                <div>📞 MOBILE</div>
                                <div>📍 DESTINATION</div>
                                <div>🧳 TRAVEL</div>
                                <div>〽️ STATUS</div>
                                <div>🗓️ FOLLOW-UP</div>
                                <div>👤 ASSIGNED</div>

<div
    style={{
        textAlign: "center",
        fontSize: "10px",
        fontWeight: 800,
        color: "#ffffff",
        textTransform: "uppercase"
    }}
>
    ⚙️ ACTION
</div>

                            </div>


                          {filteredLeads.map(lead => (

    <div
        key={lead.id}
        className="lead-table-grid lead-table-row"
        style={{
            fontSize: "12px",
            color: "#263b50",
            "--lead-source-accent": (() => { const x=(lead.source||"").toLowerCase(); return x.includes("website")?"#38bdf8":x.includes("whatsapp")?"#22c55e":x.includes("facebook")?"#6366f1":x.includes("instagram")?"#ec4899":x.includes("google")?"#eab308":x.includes("referral")?"#a78bfa":(x.includes("walk")||x.includes("direct")||x.includes("office"))?"#fb9877":x.includes("phone")?"#f59e0b":"#5bbdb4"; })()
        }}
    >
        {String(lead.notes || "").trim() ? (() => {
            const staffUid = auth.currentUser?.uid || userProfile?.uid || "";
            const ack = staffUid ? lead.internalNotesAcknowledgements?.[staffUid] : null;
            const unread = Boolean(staffUid && ack?.noteText !== String(lead.notes || "").trim());
            return (
                <div
                    className={`orbitz-lead-note-star${unread ? " is-unread" : " is-read"}`}
                    title={unread ? "Unread internal note — hover or tap to preview" : "Internal note — hover or tap to preview"}
                    aria-label={unread ? "Unread internal note — hover or tap to preview" : "Internal note — hover or tap to preview"}
                    role="button"
                    tabIndex={0}
                    aria-expanded={notePreviewLeadId === lead.id}
                    onMouseEnter={() => {
                        setNotePreviewLeadId(lead.id);
                        if (unread) acknowledgeInternalNoteOnOpen(lead);
                    }}
                    onMouseLeave={() => setNotePreviewLeadId(current => current === lead.id ? null : current)}
                    onFocus={() => {
                        setNotePreviewLeadId(lead.id);
                        if (unread) acknowledgeInternalNoteOnOpen(lead);
                    }}
                    onBlur={() => setNotePreviewLeadId(current => current === lead.id ? null : current)}
                    onClick={(event) => {
                        event.stopPropagation();
                        setNotePreviewLeadId(current => current === lead.id ? null : lead.id);
                        if (unread) acknowledgeInternalNoteOnOpen(lead);
                    }}
                    onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            event.stopPropagation();
                            setNotePreviewLeadId(current => current === lead.id ? null : lead.id);
                            if (unread) acknowledgeInternalNoteOnOpen(lead);
                        }
                        if (event.key === "Escape") setNotePreviewLeadId(null);
                    }}
                >
                    <span>NOTE</span>
                    {notePreviewLeadId === lead.id && (
                        <div className="orbitz-lead-note-preview" role="status">
                            <div className="orbitz-lead-note-preview-title">Internal Note</div>
                            <div className="orbitz-lead-note-preview-body">{String(lead.notes || "").trim()}</div>
                        </div>
                    )}
                </div>
            );
        })() : (
            // Keep this first grid child reserved on every card so all CSS nth-child
            // field labels and the Lead Actions panel retain identical positions.
            <div className="orbitz-lead-note-star is-empty" aria-hidden="true">
                <span>NOTE</span>
            </div>
        )}

                                   <div
    style={{
        minWidth: 0
    }}
>
    <div style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        gap: "6px", padding: "7px 10px", borderRadius: "999px",
        background: (() => { const s=(lead.source || "").toLowerCase(); return s.includes("website") ? "#dff3ff" : s.includes("whatsapp") ? "#dcfce7" : s.includes("facebook") ? "#e0e7ff" : s.includes("instagram") ? "#fce7f3" : s.includes("google") ? "#fef3c7" : s.includes("referral") ? "#ede9fe" : (s.includes("walk") || s.includes("direct") || s.includes("office")) ? "#ffe4d6" : s.includes("phone") ? "#fef3c7" : "#e0f2f1"; })(),
        border: `1px solid ${(() => { const s=(lead.source || "").toLowerCase(); return s.includes("website") ? "#7dd3fc" : s.includes("whatsapp") ? "#86efac" : s.includes("facebook") ? "#a5b4fc" : s.includes("instagram") ? "#f9a8d4" : s.includes("google") ? "#fcd34d" : s.includes("referral") ? "#c4b5fd" : (s.includes("walk") || s.includes("direct") || s.includes("office")) ? "#fdba9a" : s.includes("phone") ? "#fcd34d" : "#80cbc4"; })()}`,
        color: "#12364f", fontWeight: 850, whiteSpace: "nowrap"
    }}>
        {(() => { const s=(lead.source || "").toLowerCase(); return s.includes("website") ? "🌐" : s.includes("whatsapp") ? "💬" : s.includes("facebook") ? "f" : s.includes("instagram") ? "◎" : s.includes("google") ? "G" : s.includes("referral") ? "🤝" : (s.includes("walk") || s.includes("direct") || s.includes("office")) ? "🏢" : s.includes("phone") ? "📞" : "✦"; })()}
        {lead.source || "—"}
    </div>

    {lead.sourceDetail && (
        <div
            style={{
                marginTop: "2px",
                fontSize: "10px",
                fontWeight: 600,
                color: "#64748b",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis"
            }}
            title={lead.sourceDetail}
        >
            {lead.sourceDetail}
        </div>
    )}
</div>

                                   <div
    style={{
        minWidth: 0,
        minHeight: "100%",
        alignSelf: "stretch",
        boxSizing: "border-box",
        padding: "10px 11px",
        borderRadius: "9px",
        background: "linear-gradient(135deg, #087A50 0%, #066341 100%)",
        border: "1px solid #0B8A5C",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.13), 0 2px 6px rgba(4, 73, 48, 0.20)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: "5px"
    }}
>
    <div
    style={{
        minWidth: 0,
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        color: "#ffffff",
        fontSize: "13px",
        fontWeight: 950,
        letterSpacing: ".12px",
        textShadow: "0 1px 1px rgba(0, 38, 25, 0.38)"
    }}
    title={
        lead.name ||
        ""
    }
>
    {lead.name || "—"}
</div>

    {lead.leadId && (
        <div
            style={{
                marginTop: "2px",
                fontSize: "10px",
                fontWeight: 750,
                color: "#D5FFE9",
                letterSpacing: ".12px",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis"
            }}
            title={[
                lead.leadId,
                leadQuotationMap[lead.leadId]
            ]
                .filter(Boolean)
                .join(" · ")}
        >
            {lead.leadId}

            {leadQuotationMap[lead.leadId] && (
    <>
        {" · "}
        {"ORB-" +
            leadQuotationMap[lead.leadId]
                .slice(-6)}
    </>
)}
        </div>
    )}
</div>
                                    <div style={{ color: "#082f56", fontWeight: 850, whiteSpace: "nowrap" }}>
                                        <span style={{ color: "#087e8b", marginRight: "5px" }}>☎</span>{lead.mobile || "—"}
                                    </div>

                                    <div style={{ color: "#082f56", fontWeight: 850 }}>
                                        <span style={{ color: "#087e8b", marginRight: "5px" }}>📍</span>{lead.destination || "—"}
                                    </div>

                                    <div
                                        style={{
                                            minWidth: 0,
                                            width: "100%",
                                            minHeight: "42px",
                                            position: "relative",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "flex-start",
                                            padding: "9px 42px 5px 2px",
                                            boxSizing: "border-box",
                                            color: "#082f56",
                                            fontWeight: 850,
                                            lineHeight: 1.3,
                                            fontSize: "10.5px",
                                            textAlign: "left",
                                            overflowWrap: "normal",
                                            wordBreak: "normal"
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "flex-start",
                                                flexWrap: "wrap",
                                                columnGap: "3px",
                                                rowGap: "1px",
                                                minWidth: 0
                                            }}
                                        >
                                            {lead.travelFrom || lead.travelTo ? (
                                                <>
                                                    {lead.travelFrom && <span style={{ whiteSpace: "nowrap" }}>{formatTravelDateCompact(lead.travelFrom)}</span>}
                                                    {lead.travelFrom && lead.travelTo && <span style={{ whiteSpace: "nowrap", fontWeight:700 }}>–</span>}
                                                    {lead.travelTo && <span style={{ whiteSpace: "nowrap" }}>{formatTravelDateCompact(lead.travelTo)}</span>}
                                                    {lead.travelFrom && lead.travelTo && (() => {
                                                        const parse = v => { const m=String(v).slice(0,10).match(/^(\\d{4})-(\\d{1,2})-(\\d{1,2})$/); return m ? Date.UTC(+m[1],+m[2]-1,+m[3]) : NaN; };
                                                        const a=parse(lead.travelFrom), b=parse(lead.travelTo);
                                                        if (!Number.isFinite(a) || !Number.isFinite(b) || b<a) return null;
                                                        const n=Math.round((b-a)/86400000);
                                                        return <span style={{ whiteSpace:"nowrap", color:"#24556d", background:"#d7eaf5", borderRadius:4, padding:"2px 4px", fontSize:9, fontWeight:900 }}>{n}n/{n+1}d</span>;
                                                    })()}
                                                </>
                                            ) : (lead.preferredMonth || "—")}
                                        </div>
                                    </div>

                                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "flex-start", gap: "4px", minWidth: 0 }}>
                                        {(Boolean(lead.clientId) || Boolean(lead.clientDocId)) ? (
                                            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "flex-start", flexWrap: "wrap", gap: "4px", minWidth: 0, maxWidth: "100%" }}>
                                                <span
                                                    title="Lead lifecycle status: converted to a Client"
                                                    style={{
                                                        display: "inline-flex", alignItems: "center", justifyContent: "center",
                                                        gap: "6px", padding: "7px 10px", borderRadius: "7px",
                                                        background: "#d7e8ff",
                                                        color: "#123b72", border: "1px solid #78a9ec",
                                                        boxShadow: "0 2px 5px rgba(30, 75, 140, 0.12)",
                                                        fontSize: "11px", fontWeight: 950, lineHeight: 1.25,
                                                        textAlign: "center", whiteSpace: "normal", maxWidth: "100%",
                                                        boxSizing: "border-box", letterSpacing: ".05px"
                                                    }}
                                                >
                                                    <span aria-hidden="true" style={{ fontSize: "10px" }}>◆</span> Converted to Client
                                                </span>
                                                {lead.clientRelationshipType === "existing" && (
                                                    <span
                                                        title="This Lead is linked to a Client record that already existed in Client Master"
                                                        style={{
                                                            display: "inline-flex", alignItems: "center", justifyContent: "center",
                                                            gap: "5px", padding: "7px 9px", borderRadius: "7px",
                                                            background: "#d9f4e8", color: "#116447",
                                                            border: "1px solid #78c9a8",
                                                            boxShadow: "0 2px 5px rgba(22, 120, 82, 0.10)",
                                                            fontSize: "10px", fontWeight: 900, lineHeight: 1.25,
                                                            textAlign: "center", whiteSpace: "normal", maxWidth: "100%",
                                                            boxSizing: "border-box", letterSpacing: ".05px"
                                                        }}
                                                    >
                                                        <span aria-hidden="true" style={{ fontSize: "9px" }}>↗</span> Linked to Existing Client
                                                    </span>
                                                )}
                                            </div>
                                        ) : (
                                            <span
                                                title="Current Lead status"
                                                style={{
                                                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                                                    gap: "5px", padding: "7px 10px", borderRadius: "7px",
                                                    ...getLeadStatusBadgeStyle(lead.status || "New"),
                                                    color: "#173b63",
                                                    border: "1px solid rgba(71, 119, 170, 0.42)",
                                                    boxShadow: "0 2px 5px rgba(30, 64, 110, 0.10)",
                                                    fontSize: "11px", fontWeight: 950, lineHeight: 1.25,
                                                    textAlign: "center", whiteSpace: "normal", maxWidth: "100%",
                                                    boxSizing: "border-box", letterSpacing: ".05px"
                                                }}
                                            >
                                                {lead.status === "AI proposal sent" ? "AI proposal sent" : ((lead.status === "Service Completed" || lead.status === "Tour Completed") ? "Service Completed" : (lead.status || "New"))}
                                            </span>
                                        )}
                                    </div>

                                  <div
    onClick={(e) => e.stopPropagation()}
    style={{
        fontWeight: isLeadFollowUpExempt(lead) ? 800 :
            (getFollowUpStatus(lead.nextFollowUp) === "overdue" ||
             getFollowUpStatus(lead.nextFollowUp) === "today" ? 700 : 400),
        color: lead.followUpStatus === "Service Completed"
            ? "#0f766e"
            : (lead.status === "Confirmed"
            ? "#047857"
             : (lead.status === "Service Completed" || lead.status === "Tour Completed")
                ? "#0f766e"
                : getFollowUpStatus(lead.nextFollowUp) === "overdue"
                    ? "#dc2626"
                    : getFollowUpStatus(lead.nextFollowUp) === "today"
                        ? "#d97706"
                        : "#334155"),
        cursor: isLeadFollowUpExempt(lead) ? "default" : "pointer"
    }}
>
    <div style={{ display:"flex", alignItems:"center", gap:4, color:"#167a52", fontSize:9, fontWeight:800, lineHeight:1.2 }}>
        <span style={{ color:"#20a66b" }}>●</span>
        <span>Created: {(() => {
            const raw = lead.createdAt;
            if (!raw) return "—";
            let value = raw;
            if (raw && typeof raw.toDate === "function") value = raw.toDate();
            else if (raw && typeof raw === "object" && typeof raw.seconds === "number") value = new Date(raw.seconds * 1000);
            if (value instanceof Date && !Number.isNaN(value.getTime())) {
                return `${String(value.getDate()).padStart(2,"0")}-${String(value.getMonth()+1).padStart(2,"0")}-${value.getFullYear()}`;
            }
            return formatLeadDateDisplay(value);
        })()}</span>
    </div>
    <div style={{ marginTop:"3px", color:"#36796d", fontSize:8, fontWeight:900, letterSpacing:".45px", textTransform:"uppercase", lineHeight:1.2 }}>FOLLOW-UP</div>
    {isLeadFollowUpExempt(lead) ? (
        <>
        <span
            style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "7px 10px",
                maxWidth: "100%",
                minWidth: 0,
                boxSizing: "border-box",
                overflow: "visible",
                borderRadius: "7px",
                background: (isServiceCompletedFollowUp(lead) || lead.status === "Service Completed" || lead.status === "Tour Completed")
                    ? "#c9f2e2"
                    : "#c9f7d9",
                border: (isServiceCompletedFollowUp(lead) || lead.status === "Service Completed" || lead.status === "Tour Completed")
                    ? "1px solid #68c6a4"
                    : "1px solid #70ce91",
                color: (isServiceCompletedFollowUp(lead) || lead.status === "Service Completed" || lead.status === "Tour Completed")
                    ? "#064e3b"
                    : "#14532d",
                boxShadow: "0 2px 5px rgba(16, 110, 75, 0.12)",
                fontSize: "11px",
                fontWeight: 950,
                whiteSpace: "normal",
                lineHeight: 1.25
            }}
        >
            {(isServiceCompletedFollowUp(lead) || lead.status === "Service Completed" || lead.status === "Tour Completed")
                ? <><span aria-hidden="true" style={{ marginRight: "3px" }}>✓</span>Service Completed</>
                : "Confirmed"}
        </span>
        {getLeadFollowUpStatusDateLabel(lead) ? (
            <div style={{ marginTop: "3px", color: "#0f766e", fontSize: "10px", fontWeight: 800, lineHeight: 1.2 }}>
                on {getLeadFollowUpStatusDateLabel(lead)}
            </div>
        ) : null}
        </>
    ) : (
        <>
            {lead.nextFollowUp ? (
                <span
                    onClick={(e) => {
                        e.stopPropagation();
                        const input = e.currentTarget.nextElementSibling;
                        if (input) {
                            if (input.showPicker) input.showPicker();
                            else input.click();
                        }
                    }}
                    style={{ cursor: "pointer", display:"inline-flex", alignItems:"center", gap:"5px", padding:"6px 9px", borderRadius:"7px", background:"#c9f2e2", border:"1px solid #72c8a7", color:"#064e3b", boxShadow:"0 2px 5px rgba(16, 110, 75, 0.10)", fontSize:"11px", fontWeight:950, lineHeight:1.25 }}
                >
                    🗓️ {formatLeadDateDisplay(lead.nextFollowUp)}
                </span>
            ) : (
                <span
                    onClick={(e) => {
                        e.stopPropagation();
                        const input = e.currentTarget.nextElementSibling;
                        if (input) {
                            if (input.showPicker) input.showPicker();
                            else input.click();
                        }
                    }}
                    style={{ cursor: "pointer", display:"inline-flex", alignItems:"center", gap:"5px", padding:"6px 9px", borderRadius:"7px", background:"#e0f2eb", border:"1px dashed #8db9a8", color:"#27624d", fontSize:"11px", fontWeight:900, lineHeight:1.25 }}
                >
                    🗓️ Set date
                </span>
            )}

            <input
                type="date"
                value={lead.nextFollowUp || ""}
                onChange={async (e) => {
                    const newDate = e.target.value;
                    if (!newDate || newDate === lead.nextFollowUp) return;

                    try {
                        await updateLead(lead.id, { nextFollowUp: newDate });
                        setLeads(prev => prev.map(item =>
                            item.id === lead.id
                                ? { ...item, nextFollowUp: newDate }
                                : item
                        ));
                    } catch (error) {
                        console.error("Follow-up update failed:", error);
                        alert("Unable to update follow-up date.");
                    }
                }}
                onClick={(e) => e.stopPropagation()}
                style={{
                    position: "absolute",
                    width: "1px",
                    height: "1px",
                    opacity: 0,
                    pointerEvents: "none"
                }}
            />
        </>
    )}
</div>

                                    <div>
                                        {lead.assignedTo ||
                                            "—"}
                                    </div>

                                    <div
    style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "7px",
        whiteSpace: "nowrap"
    }}
>
    <button
        type="button"
        onClick={() => {
            setSelectedLead(lead);
            acknowledgeInternalNoteOnOpen(lead);
        }}
        aria-label={`View ${lead.leadId || "Lead"}`}
        title="View Lead Details"
        style={{
            width: "27px", height: "27px", display: "inline-flex",
            alignItems: "center", justifyContent: "center",
            border: "1px solid rgba(112,229,197,.45)", background: "rgba(112,229,197,.12)",
            color: "#70e5c5", borderRadius: "8px", cursor: "pointer",
            fontSize: "15px", padding: 0
        }}
    >
        👁️
    </button>
    <button
        type="button"
        onClick={() => {
            const leadForEdit = {
                ...lead,
                name: lead.name || ""
            };
            setSelectedLead(leadForEdit);
            setEditingLead(leadForEdit);
        }}
        aria-label={`Edit ${lead.leadId || "Lead"}`}
        title="Edit Lead"
        style={{
            width: "27px", height: "27px", display: "inline-flex",
            alignItems: "center", justifyContent: "center",
            border: "1px solid rgba(168,201,255,.45)", background: "rgba(168,201,255,.12)",
            color: "#a8c9ff", borderRadius: "8px", cursor: "pointer",
            fontSize: "15px", padding: 0
        }}
    >
        ✏️
    </button>
    {String(userProfile?.role || "").trim().toLowerCase() === "admin" && (
        <button
            type="button"
            onClick={() => handleDeleteLead(lead)}
            aria-label={`Delete ${lead.leadId || "Lead"}`}
            title="Delete Lead"
            style={{
                width: "27px", height: "27px", display: "inline-flex",
                alignItems: "center", justifyContent: "center",
                border: "1px solid #FCA5A5", background: "#DC2626",
                color: "#FFFFFF", borderRadius: "8px", cursor: "pointer",
                padding: 0, boxShadow: "0 0 0 1px rgba(220,38,38,.25)"
            }}
        >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </button>
    )}
</div>

                                </div>

                            ))}

                        </div>

                    </div>

                )}
            </div>

            {/* =====================================================
                LEAD DETAIL DRAWER
            ===================================================== */}

            {selectedLead && (
                <div
                    onClick={(event) => event.stopPropagation()}
                    style={{
    position: "fixed",
    top: "var(--orbitz-module-topbar-height, 72px)",
    left: 0,
    transform: "none",
   width: "100vw",
    maxWidth: "none",
    height: "calc(100vh - var(--orbitz-module-topbar-height, 72px))",
    maxHeight: "calc(100vh - var(--orbitz-module-topbar-height, 72px))",
    background: "#fff",
    boxShadow:
        "0 20px 60px rgba(15, 23, 42, 0.22)",
    border:
        "1px solid #dbe3ea",
    borderRadius: 0,
    zIndex: 1200,
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    overflow: "hidden"
}}
                >

                    {/* DRAWER HEADER */}

                    <div
                        className="orbitz-lead-details-header"
                        style={{
                            minHeight: "58px",
                            position: "relative",
                            zIndex: 2,
                            padding: "10px 16px",
                            boxSizing: "border-box",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            borderBottom:
                                "1px solid #dce7f2",
                            boxShadow: "0 2px 10px rgba(22,54,86,.035)",
                            background: "linear-gradient(105deg, #ffffff 0%, #f7fbff 62%, #edf8f6 100%)"
                        }}
                    >

                        

                        <div>

                            <div
                                style={{
                                    fontSize: "18px",
                                    fontWeight: 850,
                                    color: "#123451",
                                    letterSpacing: "0.1px"
                                }}
                            >
                               {editingLead ? "Edit Lead" : "Lead Details"}
                            </div>

                           <div
        style={{
            marginTop: "4px",
            fontSize: "11px",
            color: "#d8edf0",
            fontWeight: 650,
            letterSpacing: "0.25px"
        }}
    >
        Lead Management  ›  Leads  ›  {editingLead ? "Edit Lead" : (selectedLead.leadId || "Lead Details")}
    </div>

                        </div>


                        <div
    style={{
        display: "flex",
        alignItems: "center",
        gap: "7px"
    }}
>

    {!editingLead && (
        <button
            type="button"
            onClick={() => {
                const leadForEdit = {
                    ...selectedLead,
                    name: selectedLead.name || ""
                };
                setSelectedLead(leadForEdit);
                setEditingLead(leadForEdit);
            }}
            aria-label="Edit Lead"
            title="Edit Lead"
            style={{
                minHeight: "36px",
                padding: "7px 12px",
                border: "1px solid #dbeafe",
                borderRadius: "9px",
                background: "rgba(255,255,255,0.96)",
                color: "#174a78",
                cursor: "pointer",
                fontSize: "12px",
                fontWeight: 800,
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                whiteSpace: "nowrap"
            }}
        >
            ✏️ Edit
        </button>
    )}

    <button
        type="button"
       onClick={() => {
    setEditingLead(null);
    setSelectedLead(null);

    if (clientBeforeLead) {
        setViewedClient(clientBeforeLead);
        setClientBeforeLead(null);
    }
}}
        aria-label="Close lead details"
        title="Close"
        style={{
            width: "38px",
            height: "38px",
            minWidth: "38px",
            border: "2px solid #ffffff",
            borderRadius: "10px",
            background: "linear-gradient(145deg, #2864A5 0%, #173653 100%)",
            color: "#ffffff",
            cursor: "pointer",
            fontSize: "25px",
            fontWeight: 800,
            lineHeight: 1,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 3px 9px rgba(14, 42, 72, 0.32)",
            flexShrink: 0,
            position: "relative",
            zIndex: 3
        }}
    >
        ×
    </button>
</div>

                    </div>


                    {/* DRAWER CONTENT */}

                    <div
                        className={!editingLead ? "orbitz-lead-details-content" : undefined}
                        style={{
                            flex: "1 1 0%",
                            minHeight: 0,
                            minWidth: 0,
                            // A zero height is suitable for a simple flex scroller, but
                            // collapses the implicit rows after this container becomes CSS Grid.
                            // Let the grid retain its content height and let this flex item scroll.
                            height: "auto",
                            overflowY: "auto",
                            overflowX: "hidden",
                            WebkitOverflowScrolling: "touch",
                            overscrollBehaviorY: "contain",
                            touchAction: "pan-y",
                            position: "relative",
                            padding: editingLead ? "clamp(18px, 2.4vw, 34px)" : "20px 22px 30px",
                            boxSizing: "border-box",
                            background: editingLead
                                ? "linear-gradient(110deg, #F7FAFE 0%, #F2F6FC 52%, #EAF5F6 100%)"
                                : "#f4f7fb"
                        }}
                    >

{editingLead ? (
   <LeadEditForm
    editingLead={editingLead}
    setEditingLead={setEditingLead}
    updatingLead={updatingLead}
    handleUpdateLead={handleUpdateLead}
    linkedClient={linkedClient}
   onEditClient={client => {
    if (typeof onEditClient === "function") {
        onEditClient(client);
    }
}}
/>
) : (
  <>

<div className="orbitz-lead-profile-card">

                      {/* LEAD CONTACT */}

<div className="orbitz-lead-identity"
    style={{
        marginBottom: "14px",
        padding: "14px 16px",
        border: "1px solid #d8e3ef",
        borderRadius: "12px",
        background: "linear-gradient(105deg, #ffffff 0%, #f0f6fc 100%)",
        boxShadow: "0 3px 12px rgba(23,54,83,0.055)",
        display: "flex",
        alignItems: "center",
        gap: "14px"
    }}
>
    {/* AVATAR */}

    <div
        style={{
            width: "42px",
            height: "42px",
            flexShrink: 0,
            borderRadius: "50%",
            background: "linear-gradient(145deg, #173653, #2864a5)",
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "21px"
        }}
    >
        <svg width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="8" r="4" fill="white" />
            <path d="M4.5 20c.7-4 3.3-6 7.5-6s6.8 2 7.5 6" fill="white" />
        </svg>
    </div>

    {/* NAME / TITLE */}

    <div
    style={{
        minWidth: 0,
        width: "260px",
        textAlign: "left"
    }}
>
        <div
            style={{
                fontSize: "16px",
                fontWeight: 800,
                color: "#172033",
                lineHeight: 1.2
            }}
        >
           {linkedClient?.client?.clientName ||
    selectedLead.name ||
    "—"}
        </div>

        <div
            style={{
                marginTop: "3px",
                fontSize: "11px",
                color: "#64748b",
                fontWeight: 600
            }}
        >
            {selectedLead.leadTitle ||
                "Travel Enquiry"}
        </div>
        <div className="orbitz-lead-id-chip">
            <span>LEAD ID</span>
            <strong>{selectedLead.leadId || "—"}</strong>
        </div>
    </div>

    {/* MOBILE */}

    {selectedLead.mobile && (
    <div
        style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            paddingLeft: "18px",
borderLeft: "1px solid #e2e8f0",
marginLeft: "10px",
            fontSize: "13px",
            color: "#173653",
            fontWeight: 800,
            whiteSpace: "nowrap"
        }}
    >
        <span style={{ fontSize: "17px", color: "#173653" }}>
            📞
        </span>

        <span style={{ color: "#173653", fontWeight: 800 }}>
            {selectedLead.mobile}
        </span>
    </div>
    )}



    {/* EMAIL */}

    {selectedLead.email && (
        <div
            style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                paddingLeft: "14px",
                borderLeft: "1px solid #e2e8f0",
                fontSize: "13px",
                color: "#173653",
                fontWeight: 800,
                whiteSpace: "nowrap"
            }}
        >
            <span style={{ fontSize: "15px", color: "#2864A5" }}>
                ✉️
            </span>

            <span>
                {selectedLead.email}
            </span>
        </div>
    )}
</div>




<div className="orbitz-detail-relationship-quotation"
    style={{
        display: "grid",
        gridTemplateColumns:
            "repeat(2, minmax(0, 1fr))",
        gap: "10px",
        marginBottom: "12px",
        alignItems: "stretch"
    }}
>



                       {/* CLIENT RELATIONSHIP */}

<div
    style={{
        marginBottom: "0",
        minHeight: "82px",
        boxSizing: "border-box",
        padding: "9px 12px",
        border: "1px solid #69cfc0",
        borderRadius: "12px",
        background: "linear-gradient(135deg, #e3faf4 0%, #f5fffc 100%)",
        boxShadow: "0 3px 12px rgba(8, 126, 115, 0.08)"
    }}
>
    <div
        style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "9px",
            minHeight: "60px"
        }}
    >
        {/* RELATIONSHIP INFO */}

        <div
            style={{
                minWidth: 0,
                flex: 1
            }}
        >
            <div
                style={{
                    fontSize: "10px",
                    fontWeight: 850,
                    color: "#2864A5",
                    textTransform: "uppercase",
                    letterSpacing: "0.65px",
                    marginBottom: "7px"
                }}
            >
                Client Relationship
            </div>

            {linkedClient?.client ? (
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        flexWrap: "wrap",
                        alignItems: "center"
                    }}
                >
                    <div
                        style={{
                            fontSize: "12px",
                            fontWeight: 800,
                            color: "#166534"
                        }}
                    >
                        {linkedClient.relationshipType ===
                        "existing"
                            ? "🔗 Existing Client Linked"
                            : "✅ Client Created & Linked"}
                    </div>

                    <div
                        style={{
                            fontSize: "12px",
                            fontWeight: 700,
                            color: "#172033"
                        }}
                    >
                        {linkedClient.client.clientName}
                    </div>

                    <div
                        style={{
                            fontSize: "10px",
                            color: "#64748b"
                        }}
                    >
                        {linkedClient.client.clientId}
                    </div>

                    {selectedLead.mobile && (
                        <div
                            style={{
                                fontSize: "11px",
                                color: "#475569"
                            }}
                        >
                            📞 {selectedLead.mobile}
                        </div>
                    )}


                    <button
    type="button"
    onClick={async () => {
        const confirmed = window.confirm(
            "Unlink this Lead from Client Master? The Lead and its quotation history will be preserved."
        );

        if (!confirmed) return;

        try {
            await updateLead(selectedLead.id, {
                clientId: null,
                clientDocId: null,
                clientRelationshipType: null
            });

            setLeads(previous =>
                previous.map(lead =>
                    lead.id === selectedLead.id
                        ? {
                            ...lead,
                            clientId: null,
                            clientDocId: null,
                            clientRelationshipType: null
                        }
                        : lead
                )
            );

            setSelectedLead(previous =>
                previous
                    ? {
                        ...previous,
                        clientId: null,
                        clientDocId: null,
                        clientRelationshipType: null
                    }
                    : previous
            );

            setLinkedClient(null);
            setShowClientLinker(false);

        } catch (error) {
            console.error("Failed to unlink Lead:", error);
            alert("Unable to unlink Lead. Please try again.");
        }
    }}
    style={{
        padding: "5px 8px",
        border: "1px solid #fecaca",
        borderRadius: "6px",
        background: "#fff7f7",
        color: "#b91c1c",
        fontSize: "10px",
        fontWeight: 800,
        cursor: "pointer"
    }}
>
    Unlink from Client Master
</button>



                </div>
            ) : (
                <div
                    style={{
                        fontSize: "11px",
                        color: "#64748b"
                    }}
                >
                    No Client linked to this Lead yet.
                </div>
            )}
        </div>

        {/* ACTION */}

        <div style={{ display: "flex", alignItems: "center", gap: "5px", flexShrink: 0 }}>
            {linkedClient?.client && (
                <button
                    type="button"
                    onClick={e => {
                        e.stopPropagation();
                        setViewedClient(linkedClient.client);
                    }}
                    style={{
                        flexShrink: 0,
                        padding: "5px 8px",
                        border: "1px solid #0f766e",
                        borderRadius: "6px",
                        background: "#fff",
                        color: "#0f766e",
                        fontSize: "10px",
                        fontWeight: 800,
                        cursor: "pointer",
                        whiteSpace: "nowrap"
                    }}
                >
                    View Client
                </button>
            )}
            <button
                type="button"
                onClick={e => {
                    e.stopPropagation();
                    handleOpenClientLinker();
                }}
                style={{
                    flexShrink: 0,
                    background: "#0f766e",
                    color: "#fff",
                    border: "none",
                    borderRadius: "7px",
                    padding: "6px 9px",
                    fontSize: "10px",
                    fontWeight: 800,
                    cursor: "pointer",
                    whiteSpace: "nowrap"
                }}
            >
                {linkedClient?.client ? "Change / Link Client" : "＋ Create / Link Client"}
            </button>
        </div>
    </div>
</div>



{/* QUOTATION */}

{(() => {
    const leadQuotation =
        getQuotationForLead(selectedLead);

    return (
        <div
            style={{
                marginBottom: "0",
                minHeight: "82px",
                boxSizing: "border-box",
                padding: "9px 12px",
                border: "1px solid #a8a8ed",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #eeefff 0%, #fafaff 100%)",
                boxShadow: "0 3px 12px rgba(70, 70, 160, 0.08)"
            }}
        >
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "9px",
                    minHeight: "60px"
                }}
            >
                <div
                    style={{
                        minWidth: 0,
                        flex: 1
                    }}
                >
                    <div
                        style={{
                            fontSize: "10px",
                            fontWeight: 850,
                            color: "#2864A5",
                            textTransform: "uppercase",
                            marginBottom: "6px"
                        }}
                    >
                        Quotation
                    </div>

                    {leadQuotation ? (
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "14px",
                                flexWrap: "wrap"
                            }}
                        >
                            <div
                                style={{
                                    fontSize: "12px",
                                    fontWeight: 800,
                                    color: "#172033"
                                }}
                            >
                                📄{" "}
                                {leadQuotation.displayQuotationNo ||
                                    leadQuotation.quotationNo ||
                                    "Quotation"}
                            </div>

                            <div
                                style={{
                                    fontSize: "10px",
                                    color: "#64748b",
                                    fontWeight: 700
                                }}
                            >
                                Revision{" "}
                                {leadQuotation.revisionNo || 1}
                            </div>

                            <div
                                style={{
                                    fontSize: "10px",
                                    color: "#047857",
                                    fontWeight: 800
                                }}
                            >
                                {leadQuotation.status ||
                                    "Draft"}
                            </div>
                            {leadQuotation.totalAmountPayable !== undefined &&
                             leadQuotation.totalAmountPayable !== null &&
                             leadQuotation.totalAmountPayable !== "" && (
                                <div style={{ marginTop: "0", fontSize: "15px", fontWeight: 950, color: "#ffffff", whiteSpace: "nowrap" }}>
                                    {(leadQuotation.commonData?.currency || leadQuotation.originalData?.commonData?.currency) === "USD" ? "$" : "₹"}{" "}
                                    {Number(leadQuotation.totalAmountPayable).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div
                            style={{
                                fontSize: "11px",
                                color: "#64748b"
                            }}
                        >
                            No quotation created for this Lead yet.
                        </div>
                    )}
                </div>

                <button
                    type="button"
                  onClick={() => {
    if (onOpenQuotation) {
       onOpenQuotation(
    selectedLead,
    leadQuotation
        ? "view"
        : "create",
    leadQuotation || null
);
    }
}}
                    style={{
                        flexShrink: 0,
                        padding: "6px 9px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "7px",
                        background: "#ffffff",
                        color: "#173653",
                        fontSize: "11px",
                        fontWeight: 800,
                        cursor: "pointer"
                    }}
                >
                    {leadQuotation
                        ? "View Quotation"
                        : "Create Quotation"}
                </button>
            </div>
        </div>
    );
})()}

</div>





    {/* UNIFIED LEAD & TRAVEL OVERVIEW */}
    <div className="orbitz-lead-overview-glass" style={{ width: "min(70%, 940px)", maxWidth: "940px", minWidth: 0, alignSelf: "flex-start", flex: "0 0 auto", boxSizing: "border-box", border: "1px solid rgba(177,224,230,.32)", borderRadius: "16px", background: "linear-gradient(118deg, rgba(5,30,45,.40) 0%, rgba(8,48,63,.30) 52%, rgba(12,57,70,.22) 100%)", backdropFilter: "blur(2px)", WebkitBackdropFilter: "blur(2px)", padding: "0 18px 16px", margin: "0 0 14px", overflow: "hidden", boxShadow: "inset 0 1px 0 rgba(255,255,255,.10)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 11, minHeight: 52, margin: "0 -18px 12px", padding: "9px 18px", background: "linear-gradient(90deg, rgba(114,196,202,.25), rgba(114,196,202,.09) 62%, transparent)", borderBottom: "1px solid rgba(196,235,236,.18)" }}>
        <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 31, height: 31, borderRadius: 9, color: "#baf7ee", background: "rgba(17,139,143,.42)", border: "1px solid rgba(151,231,222,.36)" }}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.7 9-4.7M12 12.2V21"/></svg></span>
        <div><div style={{ color: "#efffff", fontSize: 13, fontWeight: 950, letterSpacing: ".9px" }}>LEAD &amp; TRAVEL OVERVIEW</div><div style={{ color: "#a9d4d9", fontSize: 9, fontWeight: 700, letterSpacing: ".35px", marginTop: 2 }}>COMPLETE ENQUIRY INFORMATION</div></div>
      </div>
    {/* STATUS */}

                        <div className="orbitz-overview-section orbitz-overview-status-section">
<div className="orbitz-overview-section-title orbitz-overview-status-title">
                            <span className="orbitz-overview-title-icon"><LeadDetailIcon name="clipboard" /></span>
                            <span>Lead Status &amp; Attribution</span>
                        </div>

                        <div className="orbitz-lead-quick-summary"
                            style={{
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
    alignItems: "stretch",
    gap: "8px 18px",
    padding: "8px 4px 10px",
    marginBottom: "0",
    border: "0",
    borderRadius: 0,
    background: "transparent",
    boxShadow: "none"
}}
                        >

                            <div className="orbitz-summary-source-cell">

                                <div className="orbitz-summary-label orbitz-summary-source-label orbitz-primary-summary-label" style={{ ...labelStyle, fontSize: "11px", fontWeight: 700, color: "#facc15", WebkitTextFillColor: "#facc15", letterSpacing: "0.2px", lineHeight: 1.4, textShadow: "0 1px 3px rgba(0,0,0,.92)", display: "flex", alignItems: "center", justifyContent: "flex-start", gap: "5px", textAlign: "left"}}>
                                    <LeadDetailIcon name="source" /> SOURCE
                                </div>

                                <div className="orbitz-optional-value"
                                    style={{
                                        fontSize: "12px",
                                        fontWeight: 750,
                                        color: "#ffffff"
                                    }}
                                >
                                    {selectedLead.source || ""}
                                </div>

                            </div>


                            <div className="orbitz-summary-metric">

                                <div className="orbitz-summary-label orbitz-summary-status-label orbitz-primary-summary-label" style={{ ...labelStyle, fontSize: "11px", fontWeight: 700, color: "#facc15", WebkitTextFillColor: "#facc15", letterSpacing: "0.2px", lineHeight: 1.4, textShadow: "0 1px 3px rgba(0,0,0,.92)", display: "flex", alignItems: "center", justifyContent: "flex-start", gap: "5px", textAlign: "left"}}>
                                   <LeadDetailIcon name="tag" /> STATUS
                                </div>

                                {(() => {
                                    // Converted Leads show their current follow-up outcome here;
                                    // ordinary Leads continue to show their Lead List STATUS value.
                                    const detailsStatus = isConvertedToClientLead(selectedLead)
                                        ? (selectedLead.followUpStatus || selectedLead.status || "New")
                                        : (selectedLead.status || "New");
                                    const isCompletedStatus = ["service completed", "tour completed"].includes(
                                        String(detailsStatus).trim().toLowerCase()
                                    );

                                    return isCompletedStatus ? (
                                        <div title="Service completion follow-up milestone" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11px", fontWeight: 900, color: "#ffffff", background: "linear-gradient(120deg, #075240 0%, #08745f 100%)", border: "1px solid #42cdb5", borderRadius: "999px", padding: "6px 12px", marginTop: "5px", boxShadow: "0 2px 6px rgba(7, 82, 64, 0.28)" }}>
                                            <span aria-hidden="true">✓</span> Service Completed
                                        </div>
                                    ) : (
                                        <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "5px", fontSize: "10px", fontWeight: 900, color: getLeadStatusBadgeStyle(detailsStatus).color, background: getLeadStatusBadgeStyle(detailsStatus).background, border: getLeadStatusBadgeStyle(detailsStatus).border, borderRadius: "999px", padding: "6px 11px", marginTop: "5px", boxShadow: getLeadStatusBadgeStyle(detailsStatus).boxShadow || "0 2px 5px rgba(15,23,42,0.10)", boxSizing: "border-box" }}>
                                            {detailsStatus}
                                        </div>
                                    );
                                })()}
                                {selectedLead.status === "AI proposal sent" && (
                                    <div style={{ marginTop: 6, maxWidth: 420, color: "#53657a", fontSize: 10, lineHeight: 1.4 }}>
                                        Records the Delivery Status change to Sent in Proposal Library; it does not confirm actual WhatsApp delivery.
                                    </div>
                                )}

                            </div>

                            <div className="orbitz-summary-metric">
                                <div className="orbitz-summary-label orbitz-summary-client-status-label orbitz-primary-summary-label" style={{ ...labelStyle, fontSize: "11px", fontWeight: 700, color: "#facc15", WebkitTextFillColor: "#facc15", letterSpacing: "0.2px", lineHeight: 1.4, textShadow: "0 1px 3px rgba(0,0,0,.92)", display: "flex", alignItems: "center", justifyContent: "flex-start", gap: "5px", textAlign: "left"}}><LeadDetailIcon name="person" /> CLIENT STATUS</div>
                                <div className="orbitz-summary-value">
                                    {selectedLead.clientRelationshipType === "created" || selectedLead.convertedToClient === true
                                        ? "Converted"
                                        : linkedClient?.client
                                            ? "Linked"
                                            : "Not linked"}
                                </div>
                            </div>

                            <div className="orbitz-summary-metric">
                                <div className="orbitz-primary-summary-label" style={{ ...labelStyle, fontSize: "11px", fontWeight: 700, color: "#facc15", WebkitTextFillColor: "#facc15", letterSpacing: "0.2px", lineHeight: 1.4, textShadow: "0 1px 3px rgba(0,0,0,.92)", display: "flex", alignItems: "center", gap: "5px" }}><LeadDetailIcon name="wallet" /> QUOTATION VALUE</div>
                                <div className="orbitz-summary-value orbitz-optional-value">
                                    {(() => {
                                        const quotation = getQuotationForLead(selectedLead);
                                        const amount = quotation?.totalAmountPayable;
                                        const currency = quotation?.commonData?.currency || quotation?.originalData?.commonData?.currency || "INR";
                                        const symbol = currency === "USD" ? "$" : "₹";
                                        return amount !== undefined && amount !== null && amount !== "" && Number.isFinite(Number(amount))
                                            ? `${symbol} ${Number(amount).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
                                            : "";
                                    })()}
                                </div>
                            </div>

                            {(isLeadFollowUpExempt(selectedLead) || selectedLead.nextFollowUp) && <div className="orbitz-summary-metric">
                                <div className="orbitz-summary-label orbitz-summary-next-followup-label" style={{ ...labelStyle, color: "#a9e7e0", WebkitTextFillColor: "#a9e7e0", display: "flex", alignItems: "center", justifyContent: "flex-start", gap: "5px", textAlign: "left"}}><LeadDetailIcon name="calendar" /> Next Follow-up</div>
                                <div className="orbitz-summary-value">
                                    {isLeadFollowUpExempt(selectedLead)
                                        ? (selectedLead.followUpStatus === "Service Completed"
                                            ? "Service Completed"
                                            : (selectedLead.status === "Confirmed" ? "Confirmed" : "Service Completed"))
                                        : selectedLead.nextFollowUp
                                            ? String(selectedLead.nextFollowUp).split("-").reverse().join("-")
                                            : "—"}
                                </div>
                            </div>}

                        </div>


                        {/* TRAVEL */}

                        <div className="orbitz-detail-other-information orbitz-locked-lead-information"
                           style={{ border: "0", borderRadius: 0, background: "transparent", backdropFilter: "none", WebkitBackdropFilter: "none", padding: "0 4px", marginBottom: "0", overflow: "visible", boxShadow: "none" }}
                        >

                            


                           <div className="orbitz-other-info-grid"
    style={{
        display: "grid",
        gridTemplateColumns:
            "repeat(auto-fit, minmax(140px, 1fr))",
        columnGap: "20px",
        alignItems: "stretch"
    }}
>

                              

                              <div
    style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "flex-start",
        gap: "5px",
        minWidth: 0,
        whiteSpace: "normal",
        padding: "7px 5px 9px",
        minHeight: "76px",
        height: "100%",
        boxSizing: "border-box",
        borderBottom: "1px solid rgba(224,247,250,.24)"
    }}
>
    <div
        style={{
            fontSize: "11px",
            fontWeight: 650,
            color: "#9fe7e0",
            letterSpacing: "0.2px",
            lineHeight: 1.4,
            textShadow: "0 1px 3px rgba(0,0,0,.92)"
        }}
    >
        <LeadDetailIcon name="person" /> Assigned To:
    </div>

    <div className="orbitz-optional-value"
        style={{
            fontSize: "14px",
            fontWeight: 900,
            color: "#ffffff",
            lineHeight: 1.45,
            minHeight: "20px",
            width: "100%",
            boxSizing: "border-box",
            textShadow: "0 1px 4px rgba(0,0,0,.95)"
        }}
    >
        {selectedLead.assignedTo || ""}
    </div>
</div>

<div
    style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "flex-start",
        gap: "5px",
        minWidth: 0,
        whiteSpace: "normal",
        padding: "7px 5px 9px",
        minHeight: "76px",
        height: "100%",
        boxSizing: "border-box",
        borderBottom: "1px solid rgba(224,247,250,.24)"
    }}
>
    <div
        style={{
            fontSize: "11px",
            fontWeight: 650,
            color: "#9fe7e0",
            letterSpacing: "0.2px",
            lineHeight: 1.4,
            textShadow: "0 1px 3px rgba(0,0,0,.92)"
        }}
    >
        <LeadDetailIcon name="wallet" /> Budget:
    </div>

    <div className="orbitz-optional-value"
        style={{
            fontSize: "14px",
            fontWeight: 900,
            color: "#ffffff",
            lineHeight: 1.45,
            minHeight: "20px",
            width: "100%",
            boxSizing: "border-box",
            textShadow: "0 1px 4px rgba(0,0,0,.95)"
        }}
    >
        {selectedLead.budget || ""}
    </div>
</div>




                               


                                <div className="orbitz-source-detail-cell"
    style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "flex-start",
        gap: "5px",
        minWidth: 0,
        whiteSpace: "normal",
        padding: "7px 5px 9px",
        minHeight: "76px",
        height: "100%",
        boxSizing: "border-box",
        borderBottom: "1px solid rgba(224,247,250,.24)"
    }}
>
    <div
        style={{
            fontSize: "11px",
            fontWeight: 700,
            color: "#a9e7e0",
            letterSpacing: "0.2px",
            lineHeight: 1.4,
            textShadow: "0 1px 3px rgba(0,0,0,.92)"
        }}
    >
        <LeadDetailIcon name="tag" /> Source Detail:
    </div>

    <div className="orbitz-optional-value"
        style={{
            fontSize: "14px",
            fontWeight: 900,
            color: "#ffffff",
            lineHeight: 1.45,
            minHeight: "20px",
            width: "100%",
            boxSizing: "border-box",
            textShadow: "0 1px 4px rgba(0,0,0,.95)"
        }}
    >
        {selectedLead.sourceDetail || ""}
    </div>
</div>
                            </div>

                        </div>


                        {/* MARKETING ATTRIBUTION */}

<style>{`
  html body .orbitz-lead-profile-card .orbitz-lead-overview-glass .orbitz-detail-marketing .orbitz-marketing-grid > div > .orbitz-utm-label {
    color: #facc15 !important;
    -webkit-text-fill-color: #facc15 !important;
    font-size: 11px !important;
    font-weight: 700 !important;
    letter-spacing: 0.2px !important;
    line-height: 1.4 !important;
    text-shadow: 0 1px 3px rgba(0,0,0,.92) !important;
    -webkit-font-smoothing: antialiased;
  }
  /* Stronger standalone journey-field glass tints; foreground colours remain unchanged. */
  html body .orbitz-lead-profile-card .orbitz-lead-overview-glass .orbitz-overview-status-section .orbitz-lead-quick-summary > .orbitz-summary-source-cell {
    background: rgba(23, 37, 84, 0.55) !important;
    border: 1px solid rgba(129, 140, 248, 0.30) !important;
  }
  /* Match the full specificity of the shared travel-grid cell rule so the destination tint is not overridden. */
  html body .orbitz-lead-profile-card .orbitz-lead-overview-glass .orbitz-overview-travel-section .orbitz-travel-grid > div:first-child {
    background: rgba(80, 7, 36, 0.55) !important;
    border: 1px solid rgba(251, 113, 133, 0.30) !important;
  }

  html body .orbitz-lead-profile-card .orbitz-lead-overview-glass .orbitz-overview-status-section .orbitz-summary-source-cell > .orbitz-primary-summary-label,
  html body .orbitz-lead-profile-card .orbitz-lead-overview-glass .orbitz-overview-status-section .orbitz-summary-metric > .orbitz-primary-summary-label {
    font-size: 11px !important;
    font-weight: 700 !important;
    letter-spacing: 0.2px !important;
    line-height: 1.4 !important;
    text-shadow: 0 1px 3px rgba(0,0,0,.92) !important;
    color: #facc15 !important;
    -webkit-text-fill-color: #facc15 !important;
  }
`}</style>

<div className="orbitz-detail-marketing"
    style={{ border: "0", borderRadius: 0, background: "transparent", padding: "0 4px", marginTop: "0", marginBottom: "0", overflow: "visible", boxShadow: "none" }}
>

   

    <div className="orbitz-marketing-grid"
        style={{
            display: "grid",
            gridTemplateColumns:
    "repeat(4, minmax(0, 1fr))",
columnGap: "20px",
alignItems: "center"
        }}
    >

        

       

<div
    style={{
        display: "flex",
        alignItems: "center",
        gap: "5px",
        minWidth: 0,
        whiteSpace: "nowrap"
    }}
>
    <div className="orbitz-utm-label"
        style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            fontSize: "11px",
            fontWeight: 650,
            color: "#facc15",
            WebkitTextFillColor: "#facc15",
            letterSpacing: "0.2px",
            lineHeight: 1.4,
            textShadow: "0 1px 3px rgba(0,0,0,.92)"
        }}
    >
        <LeadDetailIcon name="radio" /> UTM SOURCE: 
    </div>

    <div className="orbitz-optional-value"
        style={{
            fontSize: "11px",
            fontWeight: 700,
            color: "#ffffff",
            fontWeight: 600,
            overflow: "hidden",
            textOverflow: "ellipsis"
        }}
    >
       {selectedLead.utmSource || ""}
    </div>
</div>

        

<div
    style={{
        display: "flex",
        alignItems: "center",
        gap: "5px",
        minWidth: 0,
        whiteSpace: "nowrap"
    }}
>
    <div className="orbitz-utm-label"
        style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            fontSize: "11px",
            fontWeight: 650,
            color: "#facc15",
            WebkitTextFillColor: "#facc15",
            letterSpacing: "0.2px",
            lineHeight: 1.4,
            textShadow: "0 1px 3px rgba(0,0,0,.92)"
        }}
    >
        <LeadDetailIcon name="layers" /> UTM MEDIUM: 
    </div>

    <div className="orbitz-optional-value"
        style={{
            fontSize: "11px",
            fontWeight: 700,
            color: "#ffffff",
            fontWeight: 600,
            overflow: "hidden",
            textOverflow: "ellipsis"
        }}
    >
       {selectedLead.utmMedium || ""}
    </div>
</div>

       

<div
    style={{
        display: "flex",
        alignItems: "center",
        gap: "5px",
        minWidth: 0,
        whiteSpace: "nowrap"
    }}
>
    <div className="orbitz-utm-label"
        style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            fontSize: "11px",
            fontWeight: 650,
            color: "#facc15",
            WebkitTextFillColor: "#facc15",
            letterSpacing: "0.2px",
            lineHeight: 1.4,
            textShadow: "0 1px 3px rgba(0,0,0,.92)"
        }}
    >
        <LeadDetailIcon name="megaphone" /> UTM CAMPAIGN: 
    </div>

    <div className="orbitz-optional-value"
        style={{
            fontSize: "11px",
            fontWeight: 700,
            color: "#ffffff",
            fontWeight: 600,
            overflow: "hidden",
            textOverflow: "ellipsis"
        }}
    >
       {selectedLead.utmCampaign || ""}
    </div>
</div>

    </div>

</div>



                        </div>
                        <div className="orbitz-overview-section orbitz-overview-travel-section">
                            <div className="orbitz-overview-section-title orbitz-overview-travel-title">
                                <span className="orbitz-overview-title-icon"><LeadDetailIcon name="plane" /></span>
                                <span>Travel Requirement</span>
                            </div>
<div className="orbitz-detail-travel-profile"
                            style={{
                                border: "0",
                                borderRadius: 0,
                                background: "transparent",
                                padding: "0 4px 8px",
                                marginBottom: "0",
                                overflowX: "hidden",
                                overflowY: "visible",
                                boxShadow: "none"
                            }}
                        >
                            

                            <div className="orbitz-travel-grid"
                                style={{
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
    columnGap: "0px",
    rowGap: "0px",
    alignItems: "center",
    justifyItems: "stretch",
    justifyContent: "start",
    textAlign: "left",
    marginLeft: 0,
    marginRight: "auto",
    minWidth: 0,
    width: "100%"
}}
                            >

                                <div style={{ padding: "0 10px 0 2px", borderRight: "1px solid #8acbd0", minWidth: 0 }}>

                                    <div
                                        style={{ ...labelStyle, color: "#9fe7e0", fontWeight: 650, fontSize: "11px", letterSpacing: "0.2px", textShadow: "0 1px 3px rgba(0,0,0,.92)" }}
                                    >
                                        <LeadDetailIcon name="pin" /> Destination
                                    </div>

                                    <div className="orbitz-optional-value"
                                        style={{
                                            fontSize: "14px",
                                            fontWeight: 900,
                                            color: "#ffffff",
                                            textShadow: "0 1px 4px rgba(0,0,0,.95)"
                                        }}
                                    >
                                        {selectedLead.destination || ""}
                                    </div>

                                </div>


                               <div style={{ padding: "0 10px", borderRight: "1px solid #8acbd0", minWidth: 0 }}>

    <div
        style={{ ...labelStyle, color: "#9fe7e0", fontWeight: 650, fontSize: "11px", letterSpacing: "0.2px", textShadow: "0 1px 3px rgba(0,0,0,.92)" }}
    >
        <LeadDetailIcon name="calendar" /> Preferred Month
    </div>

    <div className="orbitz-optional-value"
        style={{
            fontSize: "14px",
            fontWeight: 900,
            color: "#ffffff",
            textShadow: "0 1px 4px rgba(0,0,0,.95)"
        }}
    >
        {selectedLead.preferredMonth || ""}
    </div>

</div>


<div style={{ padding: "0 10px", borderRight: "1px solid #8acbd0", minWidth: 0 }}>

    <div
        style={{ ...labelStyle, color: "#9fe7e0", fontWeight: 650, fontSize: "11px", letterSpacing: "0.2px", textShadow: "0 1px 3px rgba(0,0,0,.92)" }}
    >
        <LeadDetailIcon name="users" /> Travellers
    </div>

    <div className="orbitz-optional-value"
        style={{
            fontSize: "14px",
            fontWeight: 900,
            color: "#ffffff",
            textShadow: "0 1px 4px rgba(0,0,0,.95)"
        }}
    >
        {selectedLead.travellers || ""}
    </div>

</div>


<div style={{ padding: "0 10px", borderRight: "1px solid #8acbd0", minWidth: 0 }}>

    <div
        style={{ ...labelStyle, color: "#9fe7e0", fontWeight: 650, fontSize: "11px", letterSpacing: "0.2px", textShadow: "0 1px 3px rgba(0,0,0,.92)" }}
    >
       <LeadDetailIcon name="users" /> Pax
    </div>

    <div
        style={{
            fontSize: "14px",
            fontWeight: 900,
            color: "#ffffff",
            textShadow: "0 1px 4px rgba(0,0,0,.95)"
        }}
    >
        {selectedLead.adults ||
            0}{" "}
        Adult
        {Number(
            selectedLead.adults ||
                0
        ) === 1
            ? ""
            : "s"}
        {" + "}
        {selectedLead.children ||
            0}{" "}
        Child
        {Number(
            selectedLead.children ||
                0
        ) === 1
            ? ""
            : "ren"}
    </div>

</div>


                                {selectedLead.travelFrom && selectedLead.travelTo && <div style={{ padding: "0 10px", borderLeft: "1px solid #8acbd0", display: "flex", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", minWidth: 0 }}>
                                    <div style={{ ...labelStyle, textAlign: "left", color: "#9fe7e0", fontWeight: 650, fontSize: "11px", letterSpacing: "0.2px", textShadow: "0 1px 3px rgba(0,0,0,.92)" }}><span className="orbitz-field-label-icon"><LeadDetailIcon name="calendar" /></span> Duration</div>
                                    {selectedLead.travelFrom && selectedLead.travelTo ? (() => {
                                        const parseDate = value => {
                                            const parts = String(value).slice(0, 10).split("-").map(Number);
                                            if (parts.length !== 3 || parts.some(part => !Number.isFinite(part))) return null;
                                            return Date.UTC(parts[0], parts[1] - 1, parts[2]);
                                        };
                                        const from = parseDate(selectedLead.travelFrom);
                                        const to = parseDate(selectedLead.travelTo);
                                        if (from === null || to === null || to < from) return <span style={{ color: "#a9d4d9", fontSize: "12px" }}>—</span>;
                                        const nights = Math.round((to - from) / 86400000);
                                        return <span title={`${nights} Nights / ${nights + 1} Days`} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "56px", height: "34px", padding: "0 9px", borderRadius: "999px", background: "#d8f5eb", border: "2px solid #079889", color: "#075b50", fontSize: "12px", fontWeight: 950, letterSpacing: "0.1px", lineHeight: 1, whiteSpace: "nowrap", textShadow: "none", boxShadow: "0 1px 2px rgba(0, 90, 80, .10)" }}>{nights}N/{nights + 1}D</span>;
                                    })() : null}
                                </div>}

                                {selectedLead.travelFrom && <div style={{ padding: "0 10px", borderLeft: "1px solid #8acbd0", minWidth: 0 }}>

                                    <div
                                        style={{ ...labelStyle, color: "#9fe7e0", fontWeight: 650, fontSize: "11px", letterSpacing: "0.2px", textShadow: "0 1px 3px rgba(0,0,0,.92)" }}
                                    >
                                        <LeadDetailIcon name="plane" /> Travel From
                                    </div>

                                    <div className="orbitz-optional-value"
                                        style={{
                                            fontSize: "14px",
                                            fontWeight: 900,
                                            color: "#ffffff",
                                            textShadow: "0 1px 4px rgba(0,0,0,.95)"
                                        }}
                                    >
                                        {selectedLead.travelFrom
                                            ? formatLeadDateDisplay(selectedLead.travelFrom)
                                            : ""}
                                    </div>

                                </div>}

                                {selectedLead.travelTo && <div>

                                    <div
                                        style={{ ...labelStyle, color: "#9fe7e0", fontWeight: 650, fontSize: "11px", letterSpacing: "0.2px", textShadow: "0 1px 3px rgba(0,0,0,.92)" }}
                                    >
                                       <LeadDetailIcon name="plane" /> Travel To
                                    </div>

                                    <div className="orbitz-optional-value"
                                        style={{
                                            fontSize: "14px",
                                            fontWeight: 900,
                                            color: "#ffffff",
                                            textShadow: "0 1px 4px rgba(0,0,0,.95)"
                                        }}
                                    >
                                        {selectedLead.travelTo
                                            ? formatLeadDateDisplay(selectedLead.travelTo)
                                            : ""}
                                    </div>

                                </div>}

                            </div>

                        </div>


                        </div>
                        <div className="orbitz-overview-section orbitz-overview-requirements-section">
<div className="orbitz-overview-section-title orbitz-overview-requirements-title">
                            <span className="orbitz-overview-title-icon"><LeadDetailIcon name="file" /></span>
                            <span>Requirements &amp; Notes</span>
                        </div>

                        {/* REQUIREMENT */}

                        {String(selectedLead.requirement || "").trim() && (

<div className="orbitz-detail-requirement"
                            style={{ border: "0", borderRadius: 0, background: "transparent", padding: "8px 5px 10px", marginBottom: "0", overflow: "visible", boxShadow: "none", width: "calc(50% - 8px)", display: "inline-flex", verticalAlign: "top" }}
                        >

                            <div className="orbitz-requirement-heading-compact" style={{ color: "#f5d34f", fontSize: "11px", fontWeight: 750, marginBottom: "6px" }}>Requirement</div>

                           <div
    style={{
        padding: "2px 0 0",
        border: 0,
        borderRadius: 0,
        background: "transparent",
        fontSize: "12px",
        lineHeight: 1.6,
        color: "#f1fbfc",
        textAlign: "left",
        minHeight: "42px",
        boxSizing: "border-box"
    }}
>
    {selectedLead.requirement ||
        "No requirement entered."}
</div>

                        </div>

)}

                        {/* OTHER INFORMATION */}


                        {/* NOTES */}

                        {String(selectedLead.notes || "").trim() && (
<div className="orbitz-detail-notes"
                            style={{ border: "0", borderRadius: 0, background: "transparent", padding: "8px 5px 10px", marginTop: "0", marginBottom: "0", overflow: "visible", boxShadow: "none", width: "calc(50% - 8px)", display: "inline-flex", verticalAlign: "top" }}
                        >

                            <div className="orbitz-notes-heading-compact" style={{ color: "#f5d34f", fontSize: "11px", fontWeight: 750, marginBottom: "6px" }}>Internal Notes</div>


                            <div
    style={{
        padding: "2px 0 0",
        border: 0,
        borderRadius: 0,
        background: "transparent",
        fontSize: "12px",
        fontWeight: 600,
        lineHeight: 1.6,
        color: "#f1fbfc",
        whiteSpace: "pre-wrap",
        textAlign: "left",
        minHeight: "42px",
        boxSizing: "border-box"
    }}
>
    {selectedLead.notes ||
        "No notes entered."}
</div>




</div>
)}

</div>
</div>

{/* DESTINATION EXPLORER REMAINS OUTSIDE THE CONSOLIDATED INFORMATION PANEL */}
                            {(() => {
                                const snapshot = selectedLead.destinationExplorerSnapshot;
                                if (!snapshot?.selectedDestination) {
                                    return (
                                        <div style={{ marginTop: 10, padding: "11px 13px", borderRadius: 10, border: "1px solid rgba(190,220,226,.28)", background: "rgba(7,45,58,.34)", color: "#d8e9ed", fontSize: 11, lineHeight: 1.5 }}>
                                            <strong style={{ display: "block", color: "#a9e7e0", fontSize: 10, letterSpacing: ".55px", marginBottom: 3 }}>DESTINATION EXPLORER & INTELLIGENCE</strong>
                                            No saved Explorer snapshot is available for this Lead. This may be an older Lead or one saved without a selected map location.
                                        </div>
                                    );
                                }
                                // Compare the Lead destination with the selected map place,
                                // not the Explorer's formatted search string (e.g. "Bali, Indonesia"
                                // versus the Lead field "bali"). The Explorer search text is
                                // intentionally independent and may include country/region labels.
                                const normalizeDestination = value => String(value || "")
                                    .trim().toLowerCase().split(",")[0]
                                    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
                                    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
                                const place = snapshot.selectedDestination;
                                const leadDestinationKey = normalizeDestination(selectedLead.destination);
                                const snapshotDestinationKey = normalizeDestination(snapshot.destinationQuery || place.name || place.displayName);
                                const selectedPlaceKey = normalizeDestination(place.name || place.displayName);
                                const leadDestinationChanged = !!leadDestinationKey && !!snapshotDestinationKey &&
                                    leadDestinationKey !== snapshotDestinationKey && leadDestinationKey !== selectedPlaceKey;
                                const savedRegionText = `${place.address?.state || ""} ${place.address?.state_district || ""} ${place.address?.region || ""}`.toLowerCase();
                                const isKashmirSnapshotMismatch = leadDestinationKey === "kashmir" &&
                                    !(String(place.address?.countryCode || place.address?.country_code || "").toLowerCase() === "in" &&
                                      (savedRegionText.includes("jammu") || savedRegionText.includes("kashmir")));
                                const isStale = leadDestinationChanged || isKashmirSnapshotMismatch;
                                const lat = Number(place.lat), lon = Number(place.lon);
                                const hasCoordinates = Number.isFinite(lat) && Number.isFinite(lon);
                                const route = snapshot.route;
                                const airports = snapshot.airportDistance;
                                return (
                                    <div className="orbitz-detail-destination-explorer" style={{ width: "min(70%, 940px)", maxWidth: "940px", minWidth: 0, alignSelf: "flex-start", flex: "0 0 auto", boxSizing: "border-box", marginTop: 11, padding: 12, borderRadius: 11, border: `1px solid ${isStale ? "rgba(245,190,95,.62)" : "rgba(117,210,202,.42)"}`, background: "linear-gradient(135deg,rgba(5,43,57,.56),rgba(8,75,81,.42))", color: "#f3fbfc" }}>
                                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 9 }}>
                                            <strong style={{ color: "#a9e7e0", fontSize: 10, letterSpacing: ".6px" }}>DESTINATION EXPLORER & INTELLIGENCE</strong>
                                            <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                                                {isStale && <button type="button" onClick={refreshLeadDestinationInformation} disabled={refreshingDestinationInformation} style={{ border: "1px solid rgba(245,190,95,.65)", borderRadius: 18, padding: "5px 10px", background: "rgba(125,79,20,.42)", color: "#ffe8b7", fontSize: 9, fontWeight: 900, cursor: refreshingDestinationInformation ? "wait" : "pointer", opacity: refreshingDestinationInformation ? .65 : 1 }}>
                                                    {refreshingDestinationInformation ? "Refreshing destination…" : "↻ Refresh destination information"}
                                                </button>}
                                                <button type="button" onClick={refreshLeadAirportEstimate} disabled={refreshingAirportEstimate || isStale} style={{ border: "1px solid rgba(142,218,211,.55)", borderRadius: 18, padding: "5px 9px", background: "rgba(10,93,103,.42)", color: "#d8fffb", fontSize: 10, fontWeight: 950, letterSpacing: ".12px", textShadow: "none", filter: "none", WebkitFontSmoothing: "antialiased", cursor: refreshingAirportEstimate || isStale ? "not-allowed" : "pointer", opacity: refreshingAirportEstimate || isStale ? .72 : 1 }}>
                                                    {refreshingAirportEstimate ? "Refreshing airport…" : airports ? <><span style={{ color: "#FF2D9D" }}>✈</span> Refresh airport estimate</> : "↻ Get airport estimate"}
                                                </button>
                                                <span style={{ fontSize: 9, fontWeight: 850, borderRadius: 20, padding: "4px 8px", color: isStale ? "#ffe2a8" : "#b9f5e8", background: isStale ? "rgba(153,91,22,.34)" : "rgba(12,112,91,.32)", border: `1px solid ${isStale ? "rgba(245,190,95,.5)" : "rgba(117,210,202,.35)"}` }}>{isStale ? "OUTDATED · DESTINATION CHANGED" : "SAVED ENQUIRY SNAPSHOT"}</span>
                                            </div>
                                        </div>
                                        {isStale && <p style={{ margin: "0 0 9px", color: "#ffe2a8", fontSize: 10, lineHeight: 1.45 }}>{isKashmirSnapshotMismatch ? <>The saved map location does not match Kashmir in Jammu and Kashmir, India. Refresh destination information to correct the region and map coordinates.</> : <>The Lead destination is now <strong>{selectedLead.destination || "not specified"}</strong>, but this saved Explorer snapshot was captured for <strong>{snapshot.destinationQuery || place.name}</strong>. The saved map and route are retained as historical context and are not presented as current.</>}</p>}
                                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 8 }}>
                                            <div style={{ padding: "9px 10px", borderRadius: 8, background: "rgba(255,255,255,.09)" }}><small style={{ display: "block", color: "#a9d8dc", fontSize: 8, letterSpacing: ".45px", marginBottom: 3 }}>SELECTED PLACE</small><strong style={{ fontSize: 11 }}>{place.name || place.displayName || "—"}</strong></div>
                                            <div style={{ padding: "9px 10px", borderRadius: 8, background: "rgba(255,255,255,.09)" }}><small style={{ display: "block", color: "#a9d8dc", fontSize: 8, letterSpacing: ".45px", marginBottom: 3 }}>COUNTRY / REGION</small><strong style={{ fontSize: 11 }}>{[place.address?.state || place.address?.state_district || place.address?.region, place.address?.country].filter(Boolean).join(", ") || "Not available"}</strong></div>
                                            <div style={{ padding: "9px 10px", borderRadius: 8, background: "rgba(255,255,255,.09)" }}><small style={{ display: "block", color: "#a9d8dc", fontSize: 8, letterSpacing: ".45px", marginBottom: 3 }}>COORDINATES</small><strong style={{ fontSize: 11 }}>{hasCoordinates ? `${lat.toFixed(4)}, ${lon.toFixed(4)}` : "Not available"}</strong></div>
                                            <div style={{ padding: "9px 10px", borderRadius: 8, background: "rgba(255,255,255,.09)" }}><small style={{ display: "block", color: "#a9d8dc", fontSize: 8, letterSpacing: ".45px", marginBottom: 3 }}>TIME ZONE</small><strong style={{ fontSize: 11 }}><OrbitzTimeZoneInfo latitude={lat} longitude={lon} /></strong></div>
                                        </div>
                                        {hasCoordinates && !isStale && <>
                                            <style>{`.orbitz-lead-map-fullscreen:fullscreen{width:100vw!important;height:100vh!important;max-width:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:#f5faf9!important;z-index:2147483000!important}.orbitz-lead-map-fullscreen:fullscreen .orbitz-maplibre-root{width:100%!important;height:100%!important}.orbitz-lead-map-fullscreen:fullscreen .orbitz-lead-map-fullscreen-button{top:16px!important;right:16px!important}`}</style>
                                            <div className="orbitz-lead-map-fullscreen" style={{ position: "relative", marginTop: 9, height: 185, overflow: "hidden", borderRadius: 9, border: "1px solid rgba(255,255,255,.25)" }}>
                                                <button type="button" className="orbitz-lead-map-fullscreen-button" aria-label="Toggle full-screen map" title="Toggle full-screen map" onClick={event => { const shell = event.currentTarget.parentElement; if (document.fullscreenElement === shell) document.exitFullscreen?.(); else shell.requestFullscreen?.(); }} style={{ position: "absolute", zIndex: 5, top: 8, right: 8, border: "1px solid rgba(255,255,255,.8)", borderRadius: 8, padding: "6px 9px", background: "rgba(7,42,54,.88)", color: "#fff", fontSize: 10, fontWeight: 800, cursor: "pointer" }}>⛶ Full screen</button>
                                                <OrbitzDestinationMap
                                                    latitude={lat}
                                                    longitude={lon}
                                                    label={place.name || place.displayName || selectedLead.destination}
                                                    title={`Saved destination map: ${place.name || selectedLead.destination}`}
                                                    style={{ width: "100%", height: "100%", minHeight: 185 }}
                                                />
                                            </div>
                                        </>}
                                        {snapshot.selectedOrigin && <div style={{ marginTop: 9, fontSize: 10, color: "#d8eef0" }}><strong style={{ color: "#a9e7e0" }}>Selected origin:</strong> {snapshot.selectedOrigin.displayName || snapshot.selectedOrigin.name}</div>}
                                        {route && <div style={{ display: "grid", gridTemplateColumns: route.isInternational ? "repeat(2,minmax(0,1fr))" : "repeat(auto-fit,minmax(145px,1fr))", gap: 10, marginTop: 10, background: "transparent", border: 0, boxShadow: "none" }}>
                                            {route.straightLineKm != null && <div style={{ minWidth: 0, padding: "10px 12px", borderRadius: 10, background: "linear-gradient(135deg,rgba(37,112,151,.38),rgba(27,75,112,.48))", border: "1px solid rgba(255,255,255,.18)", boxShadow: "none" }}><small style={{ display: "block", color: "#e2f7ff", fontSize: 9, fontWeight: 950, letterSpacing: ".55px", marginBottom: 4 }}>STRAIGHT-LINE DISTANCE</small><strong style={{ color: "#fff", fontSize: 16, fontWeight: 950 }}>{Number(route.straightLineKm).toLocaleString("en-IN", { maximumFractionDigits: 1 })} km</strong></div>}
                                            {route.distanceKm != null && <div style={{ padding: "10px 12px", borderRadius: 10, background: "linear-gradient(135deg,rgba(19,123,94,.38),rgba(12,83,70,.48))", border: "0", boxShadow: "none" }}><small style={{ display: "block", color: "#d9fff0", fontSize: 9, fontWeight: 950, letterSpacing: ".55px", marginBottom: 4 }}>ROAD DISTANCE</small><strong style={{ color: "#fff", fontSize: 16, fontWeight: 950 }}>{Number(route.distanceKm).toLocaleString("en-IN", { maximumFractionDigits: 1 })} km</strong></div>}
                                            {route.durationHours != null && <div style={{ padding: "10px 12px", borderRadius: 10, background: "linear-gradient(135deg,rgba(105,72,145,.4),rgba(65,48,103,.52))", border: "0", boxShadow: "none" }}><small style={{ display: "block", color: "#f0e7ff", fontSize: 9, fontWeight: 950, letterSpacing: ".55px", marginBottom: 4 }}>ESTIMATED DRIVE</small><strong style={{ color: "#fff", fontSize: 16, fontWeight: 950 }}>{Math.floor(route.durationHours)}h {Math.round((route.durationHours % 1) * 60)}m</strong></div>}
                                            {route.isInternational && <div style={{ minWidth: 0, padding: "10px 12px", borderRadius: 10, background: "linear-gradient(135deg,rgba(37,112,151,.38),rgba(27,75,112,.48))", border: "1px solid rgba(255,255,255,.18)", color: "#ffffff", boxShadow: "none" }}><small style={{ display: "block", color: "#d4f2ff", fontSize: 9, fontWeight: 950, letterSpacing: ".55px", marginBottom: 4 }}>INTERNATIONAL AIR-DISTANCE ESTIMATE</small><strong style={{ display: "block", color: "#ffffff", fontSize: 17, lineHeight: 1.2, fontWeight: 950 }}>{airports?.km != null ? `${Number(airports.km).toLocaleString("en-IN", { maximumFractionDigits: 1 })} km` : "Awaiting airport estimate"}</strong></div>}
                                        </div>}
                                        {route && !route.isInternational && Number.isFinite(Number(snapshot.selectedOrigin?.lat)) && Number.isFinite(Number(snapshot.selectedOrigin?.lon)) && Number.isFinite(Number(place.lat)) && Number.isFinite(Number(place.lon)) && <details style={{ marginTop: 9, fontSize: 10 }}>
                                            <summary style={{ color: "#9fe8df", fontWeight: 800, textDecoration: "underline", cursor: "pointer" }}>View road route map</summary>
                                            <div style={{ marginTop: 9 }}>
                                                <OrbitzRoadRouteMap
                                                    origin={{ lat: Number(snapshot.selectedOrigin.lat), lon: Number(snapshot.selectedOrigin.lon), name: snapshot.selectedOrigin.name || snapshot.selectedOrigin.displayName || "Starting location" }}
                                                    destination={{ lat: Number(place.lat), lon: Number(place.lon), name: place.name || place.displayName || "Destination" }}
                                                    height={300}
                                                />
                                            </div>
                                        </details>}
                                        {airports && <div style={{ marginTop: 8, padding: "8px 10px", borderRadius: 10, background: "linear-gradient(112deg,rgba(5,37,47,.88),rgba(8,61,65,.86))", border: "0", boxShadow: "0 3px 12px rgba(0,0,0,.18)" }}>
                                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "nowrap", gap: 8, marginBottom: 7, minWidth: 0 }}>
                                                <span style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0, whiteSpace: "nowrap", flex: "0 1 auto", padding: "4px 9px", borderRadius: 18, background: "rgba(83,169,164,.16)", border: "0", color: "#ffffff", fontSize: 10, lineHeight: 1.25, fontWeight: 950, letterSpacing: ".25px", textShadow: "none", filter: "none", WebkitFontSmoothing: "antialiased" }}><span style={{ display: "inline-grid", flex: "0 0 15px", placeItems: "center", width: 15, height: 15, color: "#FF2D9D", fontSize: 12, lineHeight: 1 }}>✈</span><span>PRIMARY AIRPORT ESTIMATE</span></span>
                                                <span style={{ flex: "0 0 auto", padding: "3px 7px", border: "0", borderRadius: 20, background: "rgba(87,167,164,.12)", color: "#ffffff", fontSize: 9, lineHeight: 1.25, fontWeight: 950, letterSpacing: ".18px", whiteSpace: "nowrap", textShadow: "none", filter: "none", WebkitFontSmoothing: "antialiased" }}>DIRECT AIR DISTANCE</span>
                                            </div>
                                            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(108px,.48fr) minmax(0,1fr)", alignItems: "center", gap: 12 }}>
                                                <div style={{ minWidth: 0 }}><small style={{ display: "block", color: "#d7f7f5", fontSize: 9, fontWeight: 950, letterSpacing: ".6px", marginBottom: 4 }}>ORIGIN AIRPORT</small><strong style={{ display: "block", color: "#ffffff", fontSize: 11, fontWeight: 400, lineHeight: 1.4, textShadow: "none", overflowWrap: "anywhere" }}>{airports.fromAirport?.name || airports.fromAirport?.iata || "Origin airport"}{airports.fromAirport?.iata ? ` (${airports.fromAirport.iata})` : ""}</strong></div>
                                                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, minHeight: 52, padding: "5px 7px", borderRadius: 9, background: "rgba(87,166,164,.13)", border: "0", boxShadow: "none", textAlign: "center" }}><span style={{ color: "#FF2D9D", fontSize: 13, lineHeight: 1 }}>✈</span><strong style={{ display: "block", color: "#fff", fontSize: 13, fontWeight: 950, whiteSpace: "nowrap" }}>{Number(airports.km).toLocaleString("en-IN")} km</strong><small style={{ color: "#ffffff", fontSize: 9, fontWeight: 950, letterSpacing: ".15px", textShadow: "none", filter: "none", WebkitFontSmoothing: "antialiased" }}>DIRECT DISTANCE</small></div>
                                                <div style={{ minWidth: 0 }}><small style={{ display: "block", color: "#d7f7f5", fontSize: 9, fontWeight: 950, letterSpacing: ".6px", marginBottom: 4 }}>DESTINATION AIRPORT</small><strong style={{ display: "block", color: "#ffffff", fontSize: 11, fontWeight: 400, lineHeight: 1.4, textShadow: "none", overflowWrap: "anywhere" }}>{airports.toAirport?.name || airports.toAirport?.iata || "Destination airport"}{airports.toAirport?.iata ? ` (${airports.toAirport.iata})` : ""}</strong></div>
                                            </div>
                                            {!!airports.toAirportAlternates?.length && <div style={{ marginTop: 10, paddingTop: 8, borderTop: "1px solid rgba(197,229,231,.14)", color: "#c2dce0", fontSize: 9 }}>Other passenger gateways: {airports.toAirportAlternates.map(airport => `${airport.name} (${airport.iata})`).join(" · ")}</div>}
                                        </div>}
                                        {!airports && !isStale && <div style={{ marginTop: 8, fontSize: 10, color: "#d8eef0" }}>Airport estimate has not been saved yet. Use “Get airport estimate” to look it up now.</div>}
                                        <div style={{ marginTop: 8, color: "#e0f4f5", fontSize: 10, fontWeight: 700 }}>Captured {snapshot.capturedAt ? new Date(snapshot.capturedAt).toLocaleString("en-IN") : "at enquiry creation"}. Map and distance values are the saved enquiry snapshot.</div>
                                    </div>
                                );
                            })()}

{/* QUICK ACTIONS */}

<div className="orbitz-detail-actions"
    style={{
    border: "1px solid #42aeb9", borderBottom: "3px solid #15999a", borderRadius: "13px", background: "linear-gradient(110deg, #f0fbfd 0%, #f8fdff 100%)", padding: "0 14px 14px", marginTop: "14px", marginBottom: "18px", overflow: "hidden", boxShadow: "0 2px 7px rgba(8, 89, 110, 0.06)"
}}
>
    <div
    className="orbitz-detail-actions-heading orbitz-unified-section-heading"
    style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px", fontWeight: 900, color: "#D9D2FF", letterSpacing: "0.65px", textTransform: "uppercase", background: "linear-gradient(90deg, rgba(174, 207, 211, .30) 0%, rgba(174, 207, 211, .27) 34%, rgba(174, 207, 211, .19) 48%, rgba(174, 207, 211, .09) 64%, rgba(174, 207, 211, .025) 79%, rgba(174, 207, 211, 0) 100%)", padding: "9px 24px 9px 14px", margin: "0 -14px 13px -14px", borderRadius: 0, minWidth: "210px", width: "calc(100% + 28px)",
        boxSizing: "border-box", boxShadow: "0 2px 5px rgba(0, 105, 110, 0.14)", justifyContent: "flex-start", textAlign: "left", minHeight: "42px", paddingLeft: "14px"}}
>
    <span className="orbitz-section-icon-tile"
        style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "27px",
            height: "27px",
            borderRadius: "8px",
            background: "#087f83",
            color: "#ffffff",
            fontSize: "15px",
            lineHeight: 1,
            boxShadow: "0 2px 5px rgba(0,52,62,.18)"
        , minWidth: "27px", minHeight: "27px", flex: "0 0 27px", filter: "none", margin: 0, padding: 0}}
    ><span className="orbitz-section-icon-glyph" style={{ color: "#FF78C8", WebkitTextFillColor: "#FF78C8", filter: "none", display: "inline-block", lineHeight: 1 }}>
        ⚡
    </span></span>

    Quick Actions
</div>

    <div className="orbitz-quick-actions-grid"
        style={{
            display: "grid",
         gridTemplateColumns: "repeat(6, 1fr)",
            gap: "8px"
        }}
    >

        {/* WHATSAPP */}

        <button
            type="button"
            disabled={!selectedLead.mobile}
            onClick={() => {
                const mobile =
                    String(selectedLead.mobile || "")
                        .replace(/\D/g, "");

                if (!mobile) return;

                const whatsappNumber =
                    mobile.length === 10
                        ? `91${mobile}`
                        : mobile;

                window.open(
                    `https://wa.me/${whatsappNumber}`,
                    "_blank"
                );
            }}
            style={{
                border: "1px solid #cbd9e8",
                background: "linear-gradient(135deg, #ffffff, #edf4fb)",
                color: "#173653",
                borderRadius: "7px",
                padding: "9px 6px",
                cursor: selectedLead.mobile
                    ? "pointer"
                    : "default",
                fontSize: "11px",
                fontWeight: 700,
                opacity: selectedLead.mobile
                    ? 1
                    : 0.45
            }}
       >
    <span style={{ fontSize: "14px" }}>💬</span>
    WhatsApp
</button>


{/* AI TRAVEL PROPOSAL */}

<button
    type="button"
 onClick={() => {
    setAIProposalInputs({
        customer: selectedLead?.name || "",
        destination: selectedLead?.destination || "",
        travelMonth: selectedLead?.preferredMonth || "",
        duration: "",
        adults: selectedLead?.adults || 0,
        children: selectedLead?.children || 0,

        accommodationAdultPerNight: "",
        transferPerDay: "",

        travelFrom: selectedLead?.travelFrom || "",
        travelTo: selectedLead?.travelTo || "",

        travellerType: "",
        travelTheme: "",
        themeDetails: "",
        travelPace: "AI Recommended",
        accommodationPreference: "AI Recommended",
        transportPreference: "AI Recommended",

        mustVisit: [],
        specialPreferences: [],
        avoidPreferences: [],

        requirement:
            selectedLead?.requirement ||
            selectedLead?.notes ||
            ""
    });

    setAIProposalLeadId(
        selectedLead?.id || null
    );

    setAIProposalResult(null);
setAIProposalPreviewMode(false);
setAIProposalEditing(false);
setShowAIWhatsAppEditor(false);

    setShowAIProposal(true);
}}

    
    style={{
        border: "1px solid #cbd9e8",
        background: "linear-gradient(135deg, #ffffff, #edf4fb)",
        color: "#173653",
        borderRadius: "7px",
        padding: "9px 6px",
        cursor: "pointer",
        fontSize: "11px",
        fontWeight: 700
    }}
>
   <span style={{ fontSize: "14px" }}>✨</span>
Create Proposal
</button>



{/* RESUME PROPOSAL */}

<button
    type="button"
    disabled={!hasSavedAIProposal}
    onClick={() => {
    const leadId = selectedLead?.id;

    if (!leadId) {
        return;
    }

    const storageKey =
        getAIProposalStorageKey(leadId);

    if (!storageKey) {
        return;
    }

    try {
        const saved =
            localStorage.getItem(storageKey);

        if (!saved) {
            alert(
                "No saved proposal was found for this Lead."
            );
            return;
        }

        const savedProposal =
            JSON.parse(saved);

        setAIProposalLeadId(leadId);
        setAIProposalResult(savedProposal);

        setAIProposalInputs({
            customer:
                selectedLead?.name || "",
            destination:
                selectedLead?.destination || "",
            travelMonth:
                selectedLead?.preferredMonth || "",
            duration: "",
            adults:
                selectedLead?.adults || 0,
            children:
                selectedLead?.children || 0,

            accommodationAdultPerNight: "",
            transferPerDay: "",

            travelFrom:
                selectedLead?.travelFrom || "",

            travelTo:
                selectedLead?.travelTo || "",

            travellerType: "",
            travelTheme: "",
            themeDetails: "",
            travelPace: "AI Recommended",
            accommodationPreference: "AI Recommended",
            transportPreference: "AI Recommended",

            mustVisit: [],
            specialPreferences: [],
            avoidPreferences: [],

            requirement:
                selectedLead?.requirement ||
                selectedLead?.notes ||
                ""
        });

        setAIProposalPreviewMode(false);
        setAIProposalEditing(false);
        setShowAIProposal(false);
        setShowAIWhatsAppEditor(true);

    } catch (error) {
        console.error(
            "Could not resume AI proposal:",
            error
        );

        alert(
            "Could not resume the saved proposal."
        );
    }
}}
    style={{
        border: "1px solid #dbe3ea",
       background:
    hasSavedAIProposal
        ? "#f8fafc"
        : "#f1f5f9",
        color:
    hasSavedAIProposal
        ? "#334155"
        : "#94a3b8",
        borderRadius: "7px",
        padding: "9px 6px",
        cursor:
    hasSavedAIProposal
        ? "pointer"
        : "default",
        fontSize: "11px",
        fontWeight: 700
    }}
>
    <span style={{ fontSize: "14px" }}>↻</span>
    Resume Proposal
</button>



 
      {/* CALL */}

        <button
            type="button"
            disabled={!selectedLead.mobile}
            onClick={() => {
                if (!selectedLead.mobile) return;

                window.location.href =
                    `tel:${selectedLead.mobile}`;
            }}
            style={{
                border: "1px solid #dbe3ea",
                background: "#f8fafc",
                color: "#334155",
                borderRadius: "7px",
                padding: "9px 6px",
                cursor: selectedLead.mobile
                    ? "pointer"
                    : "default",
                fontSize: "11px",
                fontWeight: 700,
                opacity: selectedLead.mobile
                    ? 1
                    : 0.45
            }}
       >
    <span style={{ fontSize: "14px" }}>📞</span>
    Call
</button>

        {/* EMAIL */}

       <button
    type="button"
    disabled={!String(selectedLead.email || "").trim()}
    onClick={async () => {

    const email =
        String(
            selectedLead.email || ""
        ).trim();

    if (!email) return;

    try {

        const response =
            await fetch(
                "http://127.0.0.1:38765/prepare-email",
                {
                    method: "POST",
                    headers: {
                        "Content-Type":
                            "application/json"
                    },
                    body: JSON.stringify({
                        email
                    })
                }
            );

        const result =
            await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.error ||
                "Unable to open Gmail."
            );
        }

    } catch (error) {

        console.error(
            "Gmail preparation failed:",
            error
        );

        alert(
            "Unable to open Orbitz Gmail. Please make sure Orbitz Helper is running."
        );
    }
}}
    style={{
        border: "1px solid #dbe3ea",
        background: "#f8fafc",
        color: "#334155",
        borderRadius: "7px",
        padding: "9px 6px",
        cursor: String(selectedLead.email || "").trim()
            ? "pointer"
            : "default",
        fontSize: "11px",
        fontWeight: 700,
        opacity: String(selectedLead.email || "").trim()
            ? 1
            : 0.45
    }}
>
    <span style={{ fontSize: "14px" }}>✉️</span>
    Email
</button>

        {/* FOLLOW-UP */}

        <button
            type="button"
            onClick={() => {
                setEditingLead({
                    ...selectedLead
                });
            }}
            style={{
                border: "1px solid #dbe3ea",
                background: "#f8fafc",
                color: "#334155",
                borderRadius: "7px",
                padding: "9px 6px",
                cursor: "pointer",
                fontSize: "11px",
                fontWeight: 700
            }}
        >
    <span style={{ fontSize: "14px" }}>📅</span>
    Follow-up
</button>

    </div>
</div>

</div>

            <div className="orbitz-detail-lifecycle" style={{ marginTop: "18px" }}>
                <LeadLifecycleHistory leadId={selectedLead.id} />
            </div>

                        </>  

                         )}   

                    </div>

                </div>
            )}


            {showClientLinker && selectedLead && createPortal((
    <div role="presentation" onClick={() => setShowClientLinker(false)} style={{ position: "fixed", inset: 0, zIndex: 9998, display: "flex", justifyContent: "flex-end", background: "rgba(10, 25, 48, 0.48)", backdropFilter: "blur(3px)", WebkitBackdropFilter: "blur(3px)" }}>
    <div role="dialog" aria-modal="true" aria-label="Link Existing Client or Create New Client" onClick={event => event.stopPropagation()} style={{ position: "relative", height: "100%", width: "480px", maxWidth: "min(94vw, 520px)", background: "linear-gradient(180deg, #f8fbff 0%, #ffffff 28%)", boxShadow: "-16px 0 48px rgba(8, 25, 54, 0.28)", borderLeft: "1px solid #d5e1f0", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div
            onClick={(event) => event.stopPropagation()}
            style={{
                minHeight: "76px",
                padding: "14px 22px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: "1px solid #d7e4f2",
                background: "linear-gradient(105deg, #17365f 0%, #315b91 58%, #7fc8c4 100%)",
                color: "#ffffff",
                boxShadow: "0 4px 14px rgba(23, 54, 95, 0.14)"
            }}
        >
            <div>
                <div
                    style={{
                        fontSize: "18px",
                        fontWeight: 900,
                        color: "#ffffff"
                    }}
                >
                    Link / Add Client
                </div>

               <div
    style={{
        marginTop: "3px",
        fontSize: "11px",
        color: "#64748b"
    }}
>
    {isTemplateCreation
        ? "Create a reusable travel proposal without customer details"
        : (
            <>
                Lead:{" "}
                {linkedClient?.client?.clientName ||
                    selectedLead?.name ||
                    "—"}
                {" • "}
                {selectedLead?.destination ||
                    "Destination not specified"}
            </>
        )}
</div>
            </div>

            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    flexShrink: 0
                }}
            >
                <button
                    type="button"
                    onClick={(event) => { event.preventDefault(); event.stopPropagation(); setShowClientLinker(false); }}
                    style={{
                        minHeight: "32px",
                        padding: "6px 13px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "7px",
                        background: "#ffffff",
                        color: "#475569",
                        cursor: "pointer",
                        fontSize: "11px",
                        fontWeight: 800
                    }}
                >
                    Cancel
                </button>
                <button
                    type="button"
                    aria-label="Close Client linker"
                    title="Close"
                    onClick={(event) => { event.preventDefault(); event.stopPropagation(); setShowClientLinker(false); }}
                    style={{
                        width: "30px",
                        height: "30px",
                        border: "none",
                        borderRadius: "7px",
                        background: "#e2e8f0",
                        color: "#334155",
                        cursor: "pointer",
                        fontSize: "18px"
                    }}
                >
                    ×
                </button>
            </div>
        </div>

        <div
            style={{
                flex: 1,
                overflowY: "auto",
                padding: "22px",
                background: "#f7faff"
            }}
        >


            {linkedClient?.possibleClients?.length > 0 ? (
                <div>
                    <div
                        style={{
                            fontSize: "12px",
                            fontWeight: 800,
                            color: "#334155",
                            marginBottom: "8px"
                        }}
                    >
                        Link Existing Client
                    </div>

                    <div
                        style={{
                            padding: "12px",
                            border: "1px solid #dbe3ea",
                            borderRadius: "8px",
                            background: "#f8fafc"
                        }}
                    >
                        {linkedClient.possibleClients.map(
                            client => (
                                <div
                                    key={client.id}
                                    style={{
                                        marginBottom: "10px"
                                    }}
                                >
                                    <div
                                        style={{
                                            fontSize: "14px",
                                            fontWeight: 800,
                                            color: "#172033"
                                        }}
                                    >
                                        {client.clientName}
                                    </div>

                                    <div
                                        style={{
                                            marginTop: "3px",
                                            fontSize: "11px",
                                            color: "#64748b"
                                        }}
                                    >
                                        {client.clientId}
                                    </div>

                                    <div
                                        style={{
                                            marginTop: "3px",
                                            fontSize: "12px",
                                            color: "#475569"
                                        }}
                                    >
                                        📞 {client.mobile || "—"}
                                    </div>

                                    {client.matchReasons?.length > 0 && (
    <div
        style={{
            marginTop: "7px",
            fontSize: "10px",
            color: "#0f766e",
            fontWeight: 700
        }}
    >
        Match found:{" "}
        {client.matchReasons.join(" + ")}
    </div>
)}

<button
    type="button"
    onClick={() => {
        const leadMobile = String(selectedLead?.mobile || "").replace(/\D/g, "");
        const clientMobile = String(client?.mobile || "").replace(/\D/g, "");
        if (leadMobile && clientMobile && leadMobile !== clientMobile) {
            setPendingClientLink(client);
            return;
        }
        handleConfirmExistingClientLink(client, "unchanged");
    }}
    style={{
        marginTop: "10px",
        width: "100%",
        padding: "8px 10px",
        border: "1px solid #0f766e",
        borderRadius: "6px",
        background: "#f0fdfa",
        color: "#0f766e",
        fontSize: "11px",
        fontWeight: 700,
        cursor: "pointer"
    }}
>
    🔗 Link This Client
</button>

                                </div>
                            )
                        )}
                    </div>

                    {pendingClientLink && (
                        <div
                            style={{
                                marginTop: "14px",
                                padding: "14px",
                                border: "1px solid #f59e0b",
                                borderRadius: "9px",
                                background: "#fffbeb"
                            }}
                        >
                            <div style={{ fontSize: "13px", fontWeight: 800, color: "#92400e" }}>
                                Mobile number mismatch — choose which number to keep
                            </div>
                            <div style={{ marginTop: "8px", fontSize: "12px", color: "#475569", lineHeight: 1.6 }}>
                                <div><strong>Lead number:</strong> {selectedLead?.mobile || "—"}</div>
                                <div><strong>Existing Client number:</strong> {pendingClientLink.mobile || "—"}</div>
                                <div style={{ marginTop: "7px" }}>
                                    Your choice will update both the Lead and Client records so their contact details remain consistent.
                                </div>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "12px" }}>
                                <button
                                    type="button"
                                    onClick={() => handleConfirmExistingClientLink(pendingClientLink, "lead")}
                                    style={{ padding: "9px 11px", border: "1px solid #0f766e", borderRadius: "7px", background: "#0f766e", color: "#fff", fontSize: "11px", fontWeight: 800, cursor: "pointer" }}
                                >
                                    Use Lead number — update Client Master
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleConfirmExistingClientLink(pendingClientLink, "client")}
                                    style={{ padding: "9px 11px", border: "1px solid #64748b", borderRadius: "7px", background: "#fff", color: "#334155", fontSize: "11px", fontWeight: 800, cursor: "pointer" }}
                                >
                                    Use Client number — update Lead
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPendingClientLink(null)}
                                    style={{ padding: "7px 10px", border: "none", background: "transparent", color: "#64748b", fontSize: "11px", fontWeight: 700, cursor: "pointer" }}
                                >
                                    Cancel — do not link
                                </button>
                            </div>
                        </div>
                    )}
                </div>
           ) : (
    <div>
        <div
            style={{
                padding: "14px",
                border: "1px solid #dbe3ea",
                borderRadius: "8px",
                background: "#f8fafc",
                fontSize: "12px",
                color: "#64748b",
                lineHeight: 1.5,
                marginBottom: "14px"
            }}
        >
            No possible existing client was found
            using the Lead mobile number.
        </div>


    </div>
)}

            <button type="button" onClick={() => {
                setEditingClient({
                    clientId: "",
                    clientName: selectedLead?.name || "",
                    contactPerson: selectedLead?.name || "",
                    mobile: selectedLead?.mobile || "",
                    email: selectedLead?.email || "",
                    clientType: "Individual",
                    status: "Active",
                    city: "",
                    address: "",
                    source: selectedLead?.source || "",
                    notes: ""
                });
                setShowClientLinker(false);
            }} style={{ width: "100%", marginTop: "14px", background: "linear-gradient(105deg, #17365f 0%, #315b91 58%, #4aaaa5 100%)", color: "#fff", border: "none", borderRadius: "9px", padding: "12px 14px", cursor: "pointer", fontSize: "13px", fontWeight: 800 }}>
                ＋ Create New Client
            </button>





        </div>
    </div>
    </div>
), document.body)}



{showAIProposal && (selectedLead || isTemplateCreation) && createPortal(

    
    <div
        style={{
            position: "fixed",
            top: "4vh",
            left: "50%",
            transform: "translateX(-50%)",
            width: "1080px",
            maxWidth: "94vw",
            height: "92vh",
            maxHeight: "92vh",
            background: "#fff",
            border: "1px solid #dbe3ea",
            borderRadius: "16px",
            boxShadow:
                "0 20px 60px rgba(15, 23, 42, 0.24)",
            // Client create/edit form must remain above the sticky application topbar.
            zIndex: 1601,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden"
        }}
    >

        {/* HEADER */}

        <div
            style={{
                minHeight: "62px",
                padding: "10px 18px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: "1px solid #e2e8f0",
                background: "#f8fafc"
            }}
        >

            <div>

                <div
                    style={{
                        fontSize: "16px",
                        fontWeight: 800,
                        color: "#172033"
                    }}
                >
                    {isTemplateCreation
    ? "✨ Create Template Proposal"
    : "✨ Travel Proposal"}
                </div>

                <div
                    style={{
                        marginTop: "3px",
                        fontSize: "11px",
                        color: "#64748b"
                    }}
                >
                    {isTemplateCreation
    ? "Create a reusable travel proposal without customer details"
    : (
        <>
            Lead:{" "}
            {linkedClient?.client?.clientName ||
                selectedLead?.name ||
                "—"}
            {" • "}
            {selectedLead?.destination ||
                "Destination not specified"}
        </>
    )}
                </div>

            </div>


          
            <button
                type="button"
               onClick={() => {
    setShowAIProposal(false);

    if (isTemplateCreation) {
        if (typeof onBackToProposalLibrary === "function") {
            onBackToProposalLibrary();
        }
        setIsTemplateCreation(false);
    }
}}
                style={{
                    width: "32px",
                    height: "32px",
                    border: "none",
                    borderRadius: "7px",
                    background: "#e2e8f0",
                    color: "#334155",
                    cursor: "pointer",
                    fontSize: "19px",
                    lineHeight: 1
                }}
            >
                ×
            </button>

        </div>


        {/* CONTENT */}

        <div
    ref={el => {
        if (el) {
            console.log(
                "AI CONTENT:",
                "width =", el.clientWidth,
                "left =", el.getBoundingClientRect().left,
                "right =", el.getBoundingClientRect().right
            );
        }
    }}
   style={{
    flex: 1,
    minWidth: 0,
    width: "100%",
    overflowY: "scroll",
    padding: "18px",
    boxSizing: "border-box"
}}
>

            <div
                style={{
                    marginBottom: "14px",
                    fontSize: "12px",
                    color: "#64748b"
                }}
            >
                Review the information below before
                generating the AI travel proposal.
            </div>


{!aiProposalPreviewMode && (
    <>
        {/* PROPOSAL INPUTS */}

            <div
                style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    background: "#f8fafc",
                    padding: "14px"
                }}
            >

                <div
                    style={{
                        fontSize: "13px",
                        fontWeight: 800,
                        color: "#172033",
                        marginBottom: "12px"
                    }}
                >
                    Proposal Inputs
                </div>


                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns:
                            "repeat(4, minmax(0, 1fr))",
                        gap: "12px"
                    }}
                >

                   {/* CUSTOMER */}
<div>
    <div style={{
        fontSize: "10px",
        fontWeight: 700,
        color: "#64748b",
        marginBottom: "4px"
    }}>
        Customer
    </div>
    <input
        value={aiProposalInputs?.customer || ""}
        onChange={e =>
            setAIProposalInputs(prev => ({
                ...prev,
                customer: e.target.value
            }))
        }
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    />
</div>

{/* DESTINATION */}
<div>
    <div style={{
        fontSize: "10px",
        fontWeight: 700,
        color: "#64748b",
        marginBottom: "4px"
    }}>
        Destination
    </div>
    <input
        value={aiProposalInputs?.destination || ""}
        onChange={e => {
    const destination = e.target.value;

    setAIProposalInputs(prev => ({
        ...prev,
        destination,
        mustVisit: []
    }));
}}
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    />
</div>

{/* TRAVEL MONTH */}
<div>
    <div style={{
        fontSize: "10px",
        fontWeight: 700,
        color: "#64748b",
        marginBottom: "4px"
    }}>
        Travel Month
    </div>
    <input
        value={aiProposalInputs?.travelMonth || ""}
        onChange={e =>
            setAIProposalInputs(prev => ({
                ...prev,
                travelMonth: e.target.value
            }))
        }
        placeholder="e.g. October 2026"
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    />
</div>



{/* DURATION */}
<div>
    <div style={{
        fontSize: "10px",
        fontWeight: 700,
        color: "#64748b",
        marginBottom: "4px"
    }}>
        Duration
    </div>

    <div
        style={{
            display: "flex",
            alignItems: "center",
            gap: "7px"
        }}
    >
        <input
            type="number"
            min="1"
            value={aiProposalInputs?.duration || ""}
            onChange={e =>
                setAIProposalInputs(prev => ({
                    ...prev,
                    duration: e.target.value
                }))
            }
            placeholder="e.g. 6"
            style={{
                width: "100%",
                boxSizing: "border-box",
                border: "1px solid #cbd5e1",
                borderRadius: "6px",
                padding: "7px 8px",
                fontSize: "12px",
                color: "#334155",
                background: "#fff"
            }}
        />

        <span
            style={{
                fontSize: "11px",
                color: "#64748b",
                whiteSpace: "nowrap"
            }}
        >
            Nights
        </span>
    </div>
</div>




{/* ADULTS */}
<div>
    <div style={{
        fontSize: "10px",
        fontWeight: 700,
        color: "#64748b",
        marginBottom: "4px"
    }}>
        Adults
    </div>
    <input
        type="number"
        min="0"
        value={aiProposalInputs?.adults ?? 0}
        onChange={e =>
            setAIProposalInputs(prev => ({
                ...prev,
                adults: Number(e.target.value)
            }))
        }
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    />
</div>

{/* CHILDREN */}
<div>
    <div style={{
        fontSize: "10px",
        fontWeight: 700,
        color: "#64748b",
        marginBottom: "4px"
    }}>
        Children
    </div>
    <input
        type="number"
        min="0"
        value={aiProposalInputs?.children ?? 0}
        onChange={e =>
            setAIProposalInputs(prev => ({
                ...prev,
                children: Number(e.target.value)
            }))
        }
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    />
</div>




{/* PLANNING BUDGET */}
<div>
    <div style={{
        fontSize: "10px",
        fontWeight: 700,
        color: "#64748b",
        marginBottom: "4px"
    }}>
        Planning Budget
    </div>

    <div
        style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "7px"
        }}
    >

       {/* CP ACCOMMODATION / ADULT / NIGHT */}
<div>
    <input
        type="number"
        min="0"
        value={
            aiProposalInputs?.accommodationAdultPerNight || ""
        }
        onChange={e =>
            setAIProposalInputs(prev => ({
                ...prev,
                accommodationAdultPerNight:
                    e.target.value
            }))
        }
        placeholder="CP Accommodation / Adult / Night"
        title="Twin Share"
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    />
    <div
        style={{
            marginTop: "3px",
            fontSize: "9px",
            color: "#94a3b8"
        }}
    >
        Twin Share
    </div>
</div>

{/* TRANSFER / DAY */}
<div>
    <input
        type="number"
        min="0"
        value={
            aiProposalInputs?.transferPerDay || ""
        }
        onChange={e =>
            setAIProposalInputs(prev => ({
                ...prev,
                transferPerDay:
                    e.target.value
            }))
        }
        placeholder="Transfer / Day"
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    />
</div>

    </div>
</div>




{/* TRAVEL FROM */}
<div>
    <div style={{
        fontSize: "10px",
        fontWeight: 700,
        color: "#64748b",
        marginBottom: "4px"
    }}>
        Travel From
    </div>
    <input
        value={aiProposalInputs?.travelFrom || ""}
        onChange={e =>
            setAIProposalInputs(prev => ({
                ...prev,
                travelFrom: e.target.value
            }))
        }
        placeholder="e.g. Kolkata"
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    />
</div>

{/* TRAVEL TO */}
<div>
    <div style={{
        fontSize: "10px",
        fontWeight: 700,
        color: "#64748b",
        marginBottom: "4px"
    }}>
        Travel To
    </div>
    <input
        value={aiProposalInputs?.travelTo || ""}
        onChange={e =>
            setAIProposalInputs(prev => ({
                ...prev,
                travelTo: e.target.value
            }))
        }
        placeholder="e.g. Kochi"
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    />
</div>

{/* TRAVELLER TYPE */}
<div>
    <div
        style={{
            fontSize: "10px",
            fontWeight: 700,
            color: "#64748b",
            marginBottom: "4px"
        }}
    >
        Traveller Type
    </div>

    <OrbitzSelect
        value={aiProposalInputs?.travellerType || ""}
        onChange={e =>
            setAIProposalInputs(prev => ({
                ...prev,
                travellerType: e.target.value
            }))
        }
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    >
        <option value="">Select</option>
        <option value="Family">Family</option>
        <option value="Couple">Couple</option>
        <option value="Honeymoon">Honeymoon</option>
        <option value="Friends">Friends</option>
        <option value="Solo">Solo</option>
        <option value="Senior Citizens">Senior Citizens</option>
        <option value="Family with Children">
            Family with Children
        </option>
        <option value="Corporate / Group">
            Corporate / Group
        </option>
        <option value="Other">Other</option>
    </OrbitzSelect>
</div>

{/* TRAVEL THEME / OCCASION */}
<div>
    <div
        style={{
            fontSize: "10px",
            fontWeight: 700,
            color: "#64748b",
            marginBottom: "4px"
        }}
    >
        Travel Theme / Occasion
    </div>

    <OrbitzSelect
        value={aiProposalInputs?.travelTheme || ""}
        onChange={e =>
            setAIProposalInputs(prev => ({
                ...prev,
                travelTheme: e.target.value
            }))
        }
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    >
        <option value="">No Specific Theme</option>
        <option value="Festival / Celebration">
            Festival / Celebration
        </option>
        <option value="Seasonal Experience">
            Seasonal Experience
        </option>
        <option value="Flower / Nature Season">
            Flower / Nature Season
        </option>
        <option value="Honeymoon">Honeymoon</option>
        <option value="Family Holiday">
            Family Holiday
        </option>
        <option value="Adventure">Adventure</option>
        <option value="Wildlife">Wildlife</option>
        <option value="Spiritual / Pilgrimage">
            Spiritual / Pilgrimage
        </option>
        <option value="Cultural Experience">
            Cultural Experience
        </option>
        <option value="Food & Culinary">
            Food & Culinary
        </option>
        <option value="Shopping">Shopping</option>
        <option value="Luxury Experience">
            Luxury Experience
        </option>
        <option value="Custom">Custom</option>
    </OrbitzSelect>
</div>

{/* TRAVEL PACE */}
<div>
    <div
        style={{
            fontSize: "10px",
            fontWeight: 700,
            color: "#64748b",
            marginBottom: "4px"
        }}
    >
        Travel Pace
    </div>

    <OrbitzSelect
        value={aiProposalInputs?.travelPace || "AI Recommended"}
        onChange={e =>
            setAIProposalInputs(prev => ({
                ...prev,
                travelPace: e.target.value
            }))
        }
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    >
        <option value="AI Recommended">
            AI Recommended
        </option>
        <option value="Relaxed">Relaxed</option>
        <option value="Balanced">Balanced</option>
        <option value="Active">Active</option>
    </OrbitzSelect>
</div>


{/* ACCOMMODATION PREFERENCE */}
<div>
    <div
        style={{
            fontSize: "10px",
            fontWeight: 700,
            color: "#64748b",
            marginBottom: "4px"
        }}
    >
        Accommodation Preference
    </div>

    <OrbitzSelect
        value={
            aiProposalInputs?.accommodationPreference ||
            "AI Recommended"
        }
        onChange={e =>
            setAIProposalInputs(prev => ({
                ...prev,
                accommodationPreference: e.target.value
            }))
        }
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    >
        <option value="AI Recommended">
            AI Recommended
        </option>
        <option value="Budget">Budget</option>
        <option value="Standard">Standard</option>
        <option value="Premium">Premium</option>
        <option value="Luxury">Luxury</option>
        <option value="Villa / Resort">
            Villa / Resort
        </option>
    </OrbitzSelect>
</div>

{/* TRANSPORT PREFERENCE */}
<div>
    <div
        style={{
            fontSize: "10px",
            fontWeight: 700,
            color: "#64748b",
            marginBottom: "4px"
        }}
    >
        Transport Preference
    </div>

    <OrbitzSelect
        value={
            aiProposalInputs?.transportPreference ||
            "AI Recommended"
        }
        onChange={e =>
            setAIProposalInputs(prev => ({
                ...prev,
                transportPreference: e.target.value
            }))
        }
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    >
        <option value="AI Recommended">
            AI Recommended
        </option>
        <option value="Flight">Flight</option>
        <option value="Train">Train</option>
        <option value="Road">Road</option>
        <option value="Flight + Road">
            Flight + Road
        </option>
    </OrbitzSelect>
</div>


<div
    style={{
        marginTop: "14px",
        display: "grid",
        gridColumn: "1 / -1",
        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
        gap: "12px"
    }}
>
    {/* MUST VISIT */}
<div>
    <div
        style={{
            fontSize: "10px",
            fontWeight: 700,
            color: "#64748b",
            marginBottom: "4px"
        }}
    >
        Must Visit
    </div>

    <OrbitzSelect
        value=""
        onChange={e => {
            const value = e.target.value;

            if (!value) return;

            setAIProposalInputs(prev => {
                if (value === "AI Recommended") {
                    return {
                        ...prev,
                        mustVisit: ["AI Recommended"]
                    };
                }

                if (value === "Custom") {
                    return prev;
                }

                if ((prev.mustVisit || []).includes(value)) {
                    return prev;
                }

                return {
                    ...prev,
                    mustVisit: [
                        ...(prev.mustVisit || []).filter(
                            item => item !== "AI Recommended"
                        ),
                        value
                    ]
                };
            });
        }}
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    >
        <option value="">Select...</option>

<option value="AI Recommended">
    ✨ AI Recommended
</option>

{(
    MUST_VISIT_OPTIONS[
        Object.keys(MUST_VISIT_OPTIONS).find(
            key =>
                key.toLowerCase().trim() ===
                String(
                    aiProposalInputs?.destination || ""
                ).toLowerCase().trim()
        )
    ] || []
).map(place => (
    <option
        key={place}
        value={place}
    >
        {place}
    </option>
))}
    </OrbitzSelect>

    {aiProposalInputs?.mustVisit?.length > 0 && (
        <div
            style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "5px",
                marginTop: "7px"
            }}
        >
            {aiProposalInputs.mustVisit.map(item => (
                <span
                    key={item}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "4px 7px",
                        borderRadius: "12px",
                        background: "#f1f5f9",
                        border: "1px solid #dbe3ea",
                        fontSize: "10px",
                        color: "#334155"
                    }}
                >
                    {item}

                    <button
                        type="button"
                        onClick={() =>
                            setAIProposalInputs(prev => ({
                                ...prev,
                                mustVisit:
                                    (prev.mustVisit || []).filter(
                                        value => value !== item
                                    )
                            }))
                        }
                        style={{
                            border: "none",
                            background: "transparent",
                            padding: 0,
                            cursor: "pointer",
                            color: "#64748b",
                            fontSize: "11px"
                        }}
                    >
                        ×
                    </button>
                </span>
            ))}
        </div>
    )}

    <input
        type="text"
        placeholder="Add custom place / experience and press Enter"
        onKeyDown={e => {
            if (e.key !== "Enter") return;

            const value = e.target.value.trim();

            if (!value) return;

            setAIProposalInputs(prev => ({
                ...prev,
                mustVisit: [
                    ...(prev.mustVisit || []).filter(
                        item => item !== "AI Recommended"
                    ),
                    value
                ]
            }));

            e.target.value = "";
        }}
        style={{
            width: "100%",
            boxSizing: "border-box",
            marginTop: "7px",
            border: "1px solid #e2e8f0",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "11px",
            color: "#334155"
        }}
    />
</div>

   {/* SPECIAL PREFERENCES */}
<div>
    <div
        style={{
            fontSize: "10px",
            fontWeight: 700,
            color: "#64748b",
            marginBottom: "4px"
        }}
    >
        Special Preferences
    </div>

    <OrbitzSelect
        value=""
        onChange={e => {
            const value = e.target.value;

            if (!value) return;

            setAIProposalInputs(prev => {
                if ((prev.specialPreferences || []).includes(value)) {
                    return prev;
                }

                return {
                    ...prev,
                    specialPreferences: [
                        ...(prev.specialPreferences || []),
                        value
                    ]
                };
            });
        }}
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    >
        <option value="">Select...</option>
        <option value="Nature / Scenic">
            🌿 Nature / Scenic
        </option>
        <option value="Photography">
            📸 Photography
        </option>
        <option value="Food & Culinary">
            🍜 Food & Culinary
        </option>
        <option value="Shopping">
            🛍️ Shopping
        </option>
        <option value="Culture & Heritage">
            🏛️ Culture & Heritage
        </option>
        <option value="Adventure">
            🏔️ Adventure
        </option>
        <option value="Wildlife">
            🐘 Wildlife
        </option>
        <option value="Beaches">
            🏖️ Beaches
        </option>
        <option value="Nightlife">
            🌃 Nightlife
        </option>
        <option value="Family Friendly">
            👨‍👩‍👧 Family Friendly
        </option>
        <option value="Romantic">
            💕 Romantic
        </option>
        <option value="Relaxation">
            🧘 Relaxation
        </option>
        <option value="Spiritual / Pilgrimage">
            🛕 Spiritual / Pilgrimage
        </option>
        <option value="Festivals / Events">
            🎉 Festivals / Events
        </option>
        <option value="Vegetarian / Food Preference">
            🍽️ Vegetarian / Food Preference
        </option>
        <option value="Child Friendly">
            👶 Child Friendly
        </option>
    </OrbitzSelect>

    {aiProposalInputs?.specialPreferences?.length > 0 && (
        <div
            style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "5px",
                marginTop: "7px"
            }}
        >
            {aiProposalInputs.specialPreferences.map(item => (
                <span
                    key={item}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "4px 7px",
                        borderRadius: "12px",
                        background: "#f1f5f9",
                        border: "1px solid #dbe3ea",
                        fontSize: "10px",
                        color: "#334155"
                    }}
                >
                    {item}

                    <button
                        type="button"
                        onClick={() =>
                            setAIProposalInputs(prev => ({
                                ...prev,
                                specialPreferences:
                                    (prev.specialPreferences || []).filter(
                                        value => value !== item
                                    )
                            }))
                        }
                        style={{
                            border: "none",
                            background: "transparent",
                            padding: 0,
                            cursor: "pointer",
                            color: "#64748b",
                            fontSize: "11px"
                        }}
                    >
                        ×
                    </button>
                </span>
            ))}
        </div>
    )}

    <input
        type="text"
        placeholder="Add custom preference and press Enter"
        onKeyDown={e => {
            if (e.key !== "Enter") return;

            const value = e.target.value.trim();

            if (!value) return;

            setAIProposalInputs(prev => ({
                ...prev,
                specialPreferences: [
                    ...(prev.specialPreferences || []),
                    value
                ]
            }));

            e.target.value = "";
        }}
        style={{
            width: "100%",
            boxSizing: "border-box",
            marginTop: "7px",
            border: "1px solid #e2e8f0",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "11px",
            color: "#334155"
        }}
    />
</div>

    {/* AVOID / NOT INTERESTED IN */}
<div>
    <div
        style={{
            fontSize: "10px",
            fontWeight: 700,
            color: "#64748b",
            marginBottom: "4px"
        }}
    >
        Avoid / Not Interested In
    </div>

    <OrbitzSelect
        value=""
        onChange={e => {
            const value = e.target.value;

            if (!value) return;

            setAIProposalInputs(prev => {
                if ((prev.avoidPreferences || []).includes(value)) {
                    return prev;
                }

                return {
                    ...prev,
                    avoidPreferences: [
                        ...(prev.avoidPreferences || []),
                        value
                    ]
                };
            });
        }}
        style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "12px",
            color: "#334155",
            background: "#fff"
        }}
    >
        <option value="">Select...</option>
        <option value="Long travel days">
            Long travel days
        </option>
        <option value="Too many hotel changes">
            Too many hotel changes
        </option>
        <option value="Early morning departures">
            Early morning departures
        </option>
        <option value="Very packed sightseeing">
            Very packed sightseeing
        </option>
        <option value="Adventure activities">
            Adventure activities
        </option>
        <option value="Shopping">
            Shopping
        </option>
        <option value="Nightlife">
            Nightlife
        </option>
        <option value="Crowded attractions">
            Crowded attractions
        </option>
        <option value="High-altitude routes">
            High-altitude routes
        </option>
        <option value="Long walking">
            Long walking
        </option>
        <option value="Boat rides">
            Boat rides
        </option>
        <option value="Wildlife activities">
            Wildlife activities
        </option>
        <option value="Religious sites">
            Religious sites
        </option>
        <option value="Theme parks">
            Theme parks
        </option>
    </OrbitzSelect>

    {aiProposalInputs?.avoidPreferences?.length > 0 && (
        <div
            style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "5px",
                marginTop: "7px"
            }}
        >
            {aiProposalInputs.avoidPreferences.map(item => (
                <span
                    key={item}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "4px 7px",
                        borderRadius: "12px",
                        background: "#fef2f2",
                        border: "1px solid #fecaca",
                        fontSize: "10px",
                        color: "#7f1d1d"
                    }}
                >
                    {item}

                    <button
                        type="button"
                        onClick={() =>
                            setAIProposalInputs(prev => ({
                                ...prev,
                                avoidPreferences:
                                    (prev.avoidPreferences || []).filter(
                                        value => value !== item
                                    )
                            }))
                        }
                        style={{
                            border: "none",
                            background: "transparent",
                            padding: 0,
                            cursor: "pointer",
                            color: "#991b1b",
                            fontSize: "11px"
                        }}
                    >
                        ×
                    </button>
                </span>
            ))}
        </div>
    )}

    <input
        type="text"
        placeholder="Add custom avoidance and press Enter"
        onKeyDown={e => {
            if (e.key !== "Enter") return;

            const value = e.target.value.trim();

            if (!value) return;

            setAIProposalInputs(prev => ({
                ...prev,
                avoidPreferences: [
                    ...(prev.avoidPreferences || []),
                    value
                ]
            }));

            e.target.value = "";
        }}
        style={{
            width: "100%",
            boxSizing: "border-box",
            marginTop: "7px",
            border: "1px solid #e2e8f0",
            borderRadius: "6px",
            padding: "7px 8px",
            fontSize: "11px",
            color: "#334155"
        }}
    />
</div>
</div>





                </div>

            </div>


            {/* REQUIREMENT / NOTES */}

            <div
                style={{
                    marginTop: "14px",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "14px",
                    background: "#fff"
                }}
            >

                <div
                    style={{
                        fontSize: "11px",
                        fontWeight: 800,
                        color: "#64748b",
                        marginBottom: "6px"
                    }}
                >
                    REQUIREMENT / NOTES
                </div>

                <textarea
    value={aiProposalInputs?.requirement || ""}
    onChange={e =>
        setAIProposalInputs(prev => ({
            ...prev,
            requirement: e.target.value
        }))
    }
    placeholder="Enter any requirement, preference or planning note for this proposal..."
    rows={4}
    style={{
        width: "100%",
        boxSizing: "border-box",
        border: "1px solid #cbd5e1",
        borderRadius: "7px",
        padding: "9px 10px",
        fontSize: "12px",
        lineHeight: 1.5,
        color: "#334155",
        background: "#fff",
        resize: "vertical",
        fontFamily: "inherit"
    }}
/>

            </div>
              </>
)}


           {aiProposalResult && aiProposalPreviewMode && (
   <div
    ref={el => {
        if (el) {
            console.log(
                "STAFF PREVIEW OUTER:",
                "width =", el.clientWidth,
                "left =", el.getBoundingClientRect().left,
                "right =", el.getBoundingClientRect().right
            );
        }
    }}
    style={{
        marginTop: "18px",
        border: "1px solid #dbe3ec",
        borderRadius: "10px",
        background: "#f8fafc",
        padding: "16px"
    }}
>
        <div
            style={{
                fontSize: "13px",
                fontWeight: 800,
                color: "#0f172a",
                marginBottom: "14px"
            }}
        >
            ✨ Staff Preview
        </div>

        <div
    ref={el => {
        if (el) {
            console.log(
                "STAFF PREVIEW CARD:",
                "width =", el.clientWidth,
                "left =", el.getBoundingClientRect().left,
                "right =", el.getBoundingClientRect().right
            );
        }
    }}
    style={{
        background: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: "9px",
        padding: "12px"
    }}
>
            <div
                style={{
                    fontSize: "13px",
                    lineHeight: 1.6,
                    color: "#334155",
                    whiteSpace: "pre-line",
                    marginBottom: "8px"
                }}
            >
                {aiProposalResult.customerGreeting}
            </div>

           <div
    style={{
        position: "relative",
        width: "100%",
        fontSize: "18px",
        fontWeight: 800,
        color: "#0f172a",
        marginBottom: "8px",
        boxSizing: "border-box"
    }}
>
    <div
        style={{
            visibility: aiProposalEditing ? "hidden" : "visible",
            minHeight: "28px",
            lineHeight: 1.2
        }}
    >
        {aiProposalResult.proposalTitle || ""}
    </div>

    {aiProposalEditing && (
        <input
            type="text"
            value={aiProposalResult.proposalTitle || ""}
            onChange={e =>
                setAIProposalResult(prev => ({
                    ...prev,
                    proposalTitle: e.target.value
                }))
            }
            style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "28px",
                border: "1px solid #cbd5e1",
                borderRadius: "5px",
                padding: "2px 5px",
                margin: 0,
                fontSize: "18px",
                fontWeight: 800,
                lineHeight: 1.2,
                color: "#0f172a",
                background: "#fff",
                boxSizing: "border-box",
                outline: "none"
            }}
        />
    )}
</div>

            <div
                style={{
                    display: "grid",
                   gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                    gap: "7px",
                    marginBottom: "10px"
                }}
            >
                <div>
                    <div style={{ fontSize: "10px", color: "#64748b" }}>
                        Destination
                    </div>
                    <div style={{ fontSize: "12px", fontWeight: 700 }}>
                        {aiProposalResult.tripOverview.destination || "-"}
                    </div>
                </div>

                <div>
                    <div style={{ fontSize: "10px", color: "#64748b" }}>
                        Suggested Duration
                    </div>
                    <div style={{ fontSize: "12px", fontWeight: 700 }}>
                        {aiProposalResult.tripOverview.suggestedDuration || "-"}
                    </div>
                </div>

                <div>
                    <div style={{ fontSize: "10px", color: "#64748b" }}>
                        Travel Window
                    </div>
                    <div style={{ fontSize: "12px", fontWeight: 700 }}>
                        {aiProposalResult.tripOverview.recommendedTravelWindow ||
                            aiProposalResult.tripOverview.requestedTravelWindow ||
                            "-"}
                    </div>
                </div>

                <div>
                    <div style={{ fontSize: "10px", color: "#64748b" }}>
                        Travellers
                    </div>
                    <div style={{ fontSize: "12px", fontWeight: 700 }}>
                        {aiProposalResult.tripOverview.travellers.adults} Adults
                        {aiProposalResult.tripOverview.travellers.children > 0
                            ? ` · ${aiProposalResult.tripOverview.travellers.children} Children`
                            : ""}
                    </div>
                </div>
            </div>

            <div
                style={{
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: "6px",
                    marginBottom: "6px"
                }}
            >
                <div
                    style={{
                        fontSize: "10px",
                        color: "#64748b",
                        marginBottom: "3px",
                        textAlign: "left"
                    }}
                >
                    Recommended Route
                </div>

                <div
                    style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "#0f172a",
                        textAlign: "left"
                    }}
                >
                    {aiProposalResult.route.recommendedRoute?.length
                        ? aiProposalResult.route.recommendedRoute.join(" → ")
                        : "-"}
                </div>
            </div>


            {aiProposalInputs?.mustVisit?.length > 0 && (
    <div
        style={{
            marginTop: "5px",
            marginBottom: "6px",
            fontSize: "10px",
            color: "#475569",
             textAlign: "left"
        }}
    >
        <strong>Must Visit:</strong>{" "}
        {aiProposalInputs.mustVisit.join(" • ")}
    </div>
)}



           <div
    style={{
        display: "flex",
        alignItems: "center",
        gap: "28px",
        marginBottom: "7px",
        fontSize: "10px",
        color: "#64748b"
    }}
>
    <div>
        <strong style={{ color: "#475569" }}>Entry:</strong>{" "}
        <span style={{ color: "#0f172a", fontWeight: 700 }}>
            {aiProposalResult.route.entryPoint || "-"}
        </span>
    </div>

    <div>
        <strong style={{ color: "#475569" }}>Exit:</strong>{" "}
        <span style={{ color: "#0f172a", fontWeight: 700 }}>
            {aiProposalResult.route.exitPoint || "-"}
        </span>
    </div>
</div>

            <div
                style={{
                    fontSize: "11px",
                    lineHeight: 1.5,
                    color: "#475569",
                    marginBottom: "6px"
                }}
            >
                <strong>Why this route:</strong>{" "}
                {aiProposalResult.route.routeReason || "-"}
            </div>

            {aiProposalResult.budgetPlanningNote && (
                <div
                    style={{
                        background: "#f1f5f9",
                        borderRadius: "7px",
                        padding: "10px",
                        fontSize: "11px",
                        color: "#334155"
                    }}
                >
                    <strong>Budget Planning:</strong>{" "}
                    {aiProposalResult.budgetPlanningNote}
                </div>
            )}

            {aiProposalResult.dayWiseItinerary?.length > 0 && (
    <div
        style={{
            borderTop: "1px solid #e2e8f0",
            paddingTop: "10px",
            marginTop: "10px"
        }}
    >
        <div
            style={{
                fontSize: "12px",
                fontWeight: 800,
                color: "#0f172a",
                marginBottom: "10px"
            }}
        >
            Day-wise Itinerary
        </div>

        <div
            style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px"
            }}
        >
            {aiProposalResult.dayWiseItinerary.map((day, index) => (
                <div
                    key={`${day.day || index}-${index}`}
                    style={{
                        display: "grid",
                        gridTemplateColumns: "58px 1fr",
                        gap: "8px",
                        padding: "6px 8px",
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: "7px"
                    }}
                >
                    <div
                        style={{
                            fontSize: "11px",
                            fontWeight: 800,
                            color: "#475569"
                        }}
                    >
                        Day {day.day || index + 1}
                    </div>

                    <div>
                        <div
                            style={{
                                fontSize: "11px",
                                fontWeight: 800,
                                color: "#0f172a",
                                marginBottom: "3px"
                            }}
                        >
                            {day.title || "Itinerary"}
                        </div>

                        <div
                            style={{
                                fontSize: "11px",
                                lineHeight: 1.5,
                                color: "#475569"
                            }}
                        >
                            {day.description || "-"}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    </div>
)}

{aiProposalResult.whyThisItinerary?.length > 0 && (
    <div
        style={{
            borderTop: "1px solid #e2e8f0",
            paddingTop: "10px",
            marginTop: "10px"
        }}
    >
        <div
            style={{
                fontSize: "11px",
                fontWeight: 800,
                color: "#0f172a",
                marginBottom: "6px"
            }}
        >
            Why This Itinerary
        </div>

        <div
            style={{
                display: "flex",
                flexDirection: "column",
                gap: "3px"
            }}
        >
            {aiProposalResult.whyThisItinerary.map((reason, index) => (
                <div
                    key={`${reason}-${index}`}
                    style={{
                        fontSize: "10px",
                        lineHeight: 1.45,
                        color: "#475569"
                    }}
                >
                    • {reason}
                </div>
            ))}
        </div>
    </div>
)}


{aiProposalResult.seasonalInformation &&
    (
        aiProposalResult.seasonalInformation.season ||
        aiProposalResult.seasonalInformation.weather ||
        aiProposalResult.seasonalInformation.climateNote ||
        aiProposalResult.seasonalInformation.seasonalHighlights?.length ||
        aiProposalResult.seasonalInformation.seasonalAdvisory
    ) && (
        <div
            style={{
                borderTop: "1px solid #e2e8f0",
                paddingTop: "7px",
                marginTop: "7px"
            }}
        >
            <div
                style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    color: "#0f172a",
                    marginBottom: "4px"
                }}
            >
                Seasonal & Weather Information
            </div>

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "3px 18px"
                }}
            >
                {aiProposalResult.seasonalInformation.season && (
                    <div style={{ fontSize: "10px", color: "#475569" }}>
                        <strong>Season:</strong>{" "}
                        {aiProposalResult.seasonalInformation.season}
                    </div>
                )}

                {aiProposalResult.seasonalInformation.weather && (
                    <div style={{ fontSize: "10px", color: "#475569" }}>
                        <strong>Weather:</strong>{" "}
                        {aiProposalResult.seasonalInformation.weather}
                    </div>
                )}

                {aiProposalResult.seasonalInformation.climateNote && (
                    <div
                        style={{
                            gridColumn: "1 / -1",
                            fontSize: "10px",
                            lineHeight: 1.45,
                            color: "#475569"
                        }}
                    >
                        <strong>Climate:</strong>{" "}
                        {aiProposalResult.seasonalInformation.climateNote}
                    </div>
                )}
            </div>

            {aiProposalResult.seasonalInformation.seasonalHighlights?.length >
                0 && (
                <div
                    style={{
                        marginTop: "3px",
                        fontSize: "10px",
                        lineHeight: 1.45,
                        color: "#475569"
                    }}
                >
                    <strong>Seasonal Highlights:</strong>{" "}
                    {aiProposalResult.seasonalInformation.seasonalHighlights.join(
                        " • "
                    )}
                </div>
            )}

            {aiProposalResult.seasonalInformation.seasonalAdvisory && (
                <div
                    style={{
                        marginTop: "3px",
                        fontSize: "10px",
                        lineHeight: 1.45,
                        color: "#475569"
                    }}
                >
                    <strong>Advisory:</strong>{" "}
                    {aiProposalResult.seasonalInformation.seasonalAdvisory}
                </div>
            )}
        </div>
    )}


{aiProposalResult.destinationHighlights?.length > 0 && (
    <div
        style={{
            borderTop: "1px solid #e2e8f0",
            paddingTop: "7px",
            marginTop: "7px"
        }}
    >
        <div
            style={{
                fontSize: "11px",
                fontWeight: 800,
                color: "#0f172a",
                marginBottom: "4px",
                textAlign: "left"
            }}
        >
            Destination Highlights
        </div>

        <div
            style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "3px 14px"
            }}
        >
            {aiProposalResult.destinationHighlights.map(
                (highlight, index) => (
                    <div
                        key={`${highlight}-${index}`}
                        style={{
                            fontSize: "10px",
                            lineHeight: 1.4,
                            color: "#475569"
                        }}
                    >
                        • {highlight}
                    </div>
                )
            )}
        </div>
    </div>
)}


{aiProposalResult.travelTips?.length > 0 && (
    <div
        style={{
            borderTop: "1px solid #e2e8f0",
            paddingTop: "7px",
            marginTop: "7px"
        }}
    >
        <div
            style={{
                fontSize: "11px",
                fontWeight: 800,
                color: "#0f172a",
                marginBottom: "4px",
                textAlign: "left"
            }}
        >
            Travel Tips
        </div>

        <div
    style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "3px 14px"
    }}
>
            {aiProposalResult.travelTips.map((tip, index) => (
                <div
                    key={`${tip}-${index}`}
                    style={{
                        fontSize: "10px",
                        lineHeight: 1.4,
                        color: "#475569"
                    }}
                >
                    • {tip}
                </div>
            ))}
        </div>
    </div>
)}


{aiProposalResult.packingAdvice?.length > 0 && (
    <div
        style={{
            borderTop: "1px solid #e2e8f0",
            paddingTop: "7px",
            marginTop: "7px"
        }}
    >
        <div
            style={{
                fontSize: "11px",
                fontWeight: 800,
                color: "#0f172a",
                marginBottom: "4px",
                textAlign: "left"
            }}
        >
            Packing Advice
        </div>

        <div
            style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "3px 14px"
            }}
        >
            {aiProposalResult.packingAdvice.map((item, index) => (
                <div
                    key={`${item}-${index}`}
                    style={{
                        fontSize: "10px",
                        lineHeight: 1.4,
                        color: "#475569"
                    }}
                >
                    • {item}
                </div>
            ))}
        </div>
    </div>
)}


{aiProposalResult.optionalExperiences?.length > 0 && (
    <div
        style={{
            borderTop: "1px solid #e2e8f0",
            paddingTop: "7px",
            marginTop: "7px"
        }}
    >
        <div
            style={{
                fontSize: "11px",
                fontWeight: 800,
                color: "#0f172a",
                marginBottom: "4px",
                textAlign: "left"
            }}
        >
            Optional Experiences
        </div>

        <div
            style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "3px 14px"
            }}
        >
            {aiProposalResult.optionalExperiences.map(
                (experience, index) => (
                    <div
                        key={`${experience}-${index}`}
                        style={{
                            fontSize: "10px",
                            lineHeight: 1.4,
                            color: "#475569"
                        }}
                    >
                        • {experience}
                    </div>
                )
            )}
        </div>
    </div>
)}


{aiProposalResult.suggestedPace && (
    <div
        style={{
            borderTop: "1px solid #e2e8f0",
            paddingTop: "7px",
            marginTop: "7px",
            fontSize: "10px",
            lineHeight: 1.4,
            color: "#475569",
            textAlign: "left"
        }}
    >
        <strong style={{ color: "#0f172a" }}>
            Suggested Pace:
        </strong>{" "}
        {aiProposalResult.suggestedPace}
    </div>
)}


{aiProposalResult.finalPricingNote && (
    <div
        style={{
            marginTop: "5px",
            fontSize: "10px",
            lineHeight: 1.4,
            color: "#64748b",
            textAlign: "left"
        }}
    >
        <strong style={{ color: "#475569" }}>
            Pricing Note:
        </strong>{" "}
        {aiProposalResult.finalPricingNote}
    </div>
)}


{(aiProposalResult.packageIncludes?.length > 0 ||
    aiProposalResult.packageExcludes?.length > 0) && (
    <div
        style={{
            borderTop: "1px solid #e2e8f0",
            paddingTop: "7px",
            marginTop: "7px"
        }}
    >
        {aiProposalResult.packageIncludes?.length > 0 && (
            <div style={{ marginBottom: "6px" }}>
                <div
                    style={{
                        fontSize: "11px",
                        fontWeight: 800,
                        color: "#0f172a",
                        marginBottom: "3px",
                        textAlign: "left"
                    }}
                >
                    Suggested Includes
                </div>

                <div
                    style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "3px 14px"
                    }}
                >
                    {aiProposalResult.packageIncludes.map(
                        (item, index) => (
                            <div
                                key={`${item}-${index}`}
                                style={{
                                    fontSize: "10px",
                                    lineHeight: 1.4,
                                    color: "#475569"
                                }}
                            >
                                • {item}
                            </div>
                        )
                    )}
                </div>
            </div>
        )}

        {aiProposalResult.packageExcludes?.length > 0 && (
            <div>
                <div
                    style={{
                        fontSize: "11px",
                        fontWeight: 800,
                        color: "#0f172a",
                        marginBottom: "3px",
                        textAlign: "left"
                    }}
                >
                    Suggested Excludes
                </div>

                <div
                    style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "3px 14px"
                    }}
                >
                    {aiProposalResult.packageExcludes.map(
                        (item, index) => (
                            <div
                                key={`${item}-${index}`}
                                style={{
                                    fontSize: "10px",
                                    lineHeight: 1.4,
                                    color: "#475569"
                                }}
                            >
                                • {item}
                            </div>
                        )
                    )}
                </div>
            </div>
        )}
    </div>
)}









 </div>
    </div>
)}







        </div>


        {/* FOOTER */}

        <div
            style={{
                minHeight: "58px",
                padding: "10px 18px",
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: "8px",
                borderTop: "1px solid #e2e8f0",
                background: "#f8fafc"
            }}
        >

            <button
                type="button"
               onClick={() => {
    setShowAIProposal(false);

    if (isTemplateCreation) {
        if (typeof onBackToProposalLibrary === "function") {
            onBackToProposalLibrary();
        }
        setIsTemplateCreation(false);
    }
}}
                style={{
                    border: "1px solid #cbd5e1",
                    background: "#fff",
                    color: "#334155",
                    borderRadius: "7px",
                    padding: "9px 16px",
                    cursor: "pointer",
                    fontSize: "11px",
                    fontWeight: 700
                }}
            >
                Close
            </button>


<button
    type="button"
    onClick={() => {
        const confirmed = window.confirm(
            "Start over?\n\nThis will discard the current proposal changes and restore the original Lead information."
        );

        if (!confirmed) return;

        setAIProposalInputs({
            customer: selectedLead?.name || "",
            destination: selectedLead?.destination || "",
            travelMonth: selectedLead?.preferredMonth || "",
            duration: "",
           adults: selectedLead?.adults || 0,
children: selectedLead?.children || 0,

accommodationAdultPerNight: "",
transferPerDay: "",

travelFrom: selectedLead?.travelFrom || "",

            travelTo: selectedLead?.travelTo || "",

            travellerType: "",
            travelTheme: "",
            themeDetails: "",
            travelPace: "AI Recommended",
            accommodationPreference: "AI Recommended",
            transportPreference: "AI Recommended",

            mustVisit: [],
            specialPreferences: [],
            avoidPreferences: [],

            requirement:
                selectedLead?.requirement ||
                selectedLead?.notes ||
                ""
        });

        setAIProposalResult(null);
setAIProposalPreviewMode(false);

    }}

    
    style={{
        padding: "10px 16px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        background: "#fff",
        color: "#374151",
        fontWeight: 600,
        cursor: "pointer"
    }}
>
    ↺ Start Over
</button>


           <button
    type="button"
    disabled={aiProposalGenerating}
    onClick={async () => {
       const payload = buildAIProposalPayload(
    aiProposalInputs,
    isTemplateCreation
);


        setAIProposalResult(current => ({
    ...current,
    aiInputs: payload
}));


setError("");

               setAIProposalGenerating(true);

        try {
            const currentUser = auth.currentUser;

            if (!currentUser) {
                throw new Error(
                    "Please sign in before generating an AI proposal."
                );
            }

            const idToken = await currentUser.getIdToken();
            const prompt = buildAIProposalPrompt(payload);

            const response = await fetch(
                "http://127.0.0.1:38765/generate-ai-proposal",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "x-firebase-id-token": idToken
                    },
                    body: JSON.stringify({
                        prompt,
                        payload
                    })
                }
            );
                      
const result =
    await response.json();

if (!response.ok || !result.success) {

    throw new Error(
        result.error ||
        "AI proposal generation failed."
    );
}


const validation =
    validateAIProposalConsistency(result.proposal);

if (!validation.valid) {
    console.error(
        "AI PROPOSAL CONSISTENCY FAILURE:",
        validation.errors
    );

    setError(
        "The generated proposal contains itinerary inconsistencies. Please generate it again. " +
        validation.errors.join(" ")
    );

    return;
}



console.log(
    "TEMPLATE GENERATION RESULT:",
    {
        isTemplateCreation,
        hasProposal: Boolean(result.proposal),
        proposalKeys: result.proposal
            ? Object.keys(result.proposal)
            : []
    }
);



// The generated proposal belongs to the currently selected Lead
setAIProposalLeadId(
    selectedLead?.id || null
);

setAIProposalResult(
    result.proposal
);

setAIProposalPreviewMode(false);

setShowAIProposal(false);

setShowAIWhatsAppEditor(true);

        } finally {
            setAIProposalGenerating(false);
        }
    }}
    style={{
        border: "none",
        background: aiProposalGenerating
            ? "#94a3b8"
            : "#94a3b8",
        color: "#fff",
        borderRadius: "7px",
        padding: "9px 16px",
        cursor: aiProposalGenerating
            ? "default"
            : "pointer",
        fontSize: "11px",
        fontWeight: 700
    }}
>
    {aiProposalGenerating
        ? "⏳ Generating..."
        : "✨ Generate Proposal"}
</button>


<button
    type="button"
    onClick={e => {
    e.preventDefault();
    e.stopPropagation();

    if (!aiProposalResult) {
        return;
    }

    setShowAIProposal(false);
    setAIProposalPreviewMode(false);
    setShowAIWhatsAppEditor(true);
}}
    disabled={!aiProposalResult}
    style={{
        border: "1px solid #cbd5e1",
        background: aiProposalResult
            ? "#ffffff"
            : "#f1f5f9",
        color: aiProposalResult
            ? "#334155"
            : "#94a3b8",
        borderRadius: "7px",
        padding: "9px 16px",
        cursor: aiProposalResult
            ? "pointer"
            : "not-allowed",
        fontSize: "11px",
        fontWeight: 700,
        marginLeft: "8px"
    }}
>
    → Go to Generated Proposal
</button>




               </div>

    </div>,
    document.body
)}





{showAIWhatsAppEditor && aiProposalResult && (
    <ProposalEditor
        proposal={aiProposalResult}
        onChange={setAIProposalResult}
        isLibraryResume={isLibraryResume}
        isTemplateCreation={isTemplateCreation}


        
onSaveToLibrary={async (proposal) => {
    const savingTemplate = isTemplateCreation;



    try {
        await saveProposalToLibrary(
            {
                ...proposal,
                proposalType: savingTemplate
                    ? "Template"
                    : proposal?.proposalType
            },
            "",
            savingTemplate
                ? ""
                : selectedLead?.id || "",
            savingTemplate
                ? ""
                : selectedLead?.clientId || "",
                       userProfile,
            setAIProposalResult,
            savingTemplate ? "template" : "lead",
            false
        );

        alert(
            savingTemplate
                ? "Template saved to Proposal Library."
                : "Proposal saved to Proposal Library."
        );
    } catch (error) {
        console.error(
            "Save to Library error:",
            error
        );

        alert(
            savingTemplate
                ? "The template could not be saved to Proposal Library."
                : "The proposal could not be saved to Proposal Library."
        );
    }
}}

        
       onClose={() => {
    setShowAIWhatsAppEditor(false);

    if (isLibraryResume) {
        if (typeof onBackToProposalLibrary === "function") {
            onBackToProposalLibrary();
        }
        return;
    }

    setShowAIProposal(true);
}}

        onWhatsApp={async (proposal) => {

            const mobile =
                String(
                    selectedLead?.mobile || ""
                ).replace(/\D/g, "");

            if (!mobile) {
                alert(
                    "This lead does not have a valid mobile number."
                );
                return;
            }

            const message =
                buildProposalWhatsAppMessage(
                    proposal
                );

            if (!message) {
                alert(
                    "WhatsApp message could not be prepared."
                );
                return;
            }

            try {

                const response =
                    await fetch(
                        "http://127.0.0.1:38765/prepare-whatsapp-message",
                        {
                            method: "POST",
                            headers: {
                                "Content-Type":
                                    "application/json"
                            },
                            body: JSON.stringify({
                                mobile,
                                message
                            })
                        }
                    );

                const result =
                    await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message ||
                        "WhatsApp preparation failed."
                    );
                }

                console.log(
                    "WhatsApp message prepared:",
                    result
                );

            } catch (error) {

                console.error(
                    "WhatsApp preparation error:",
                    error
                );

                alert(
                    "Could not prepare WhatsApp message.\n\n" +
                    "Please make sure Orbitz Helper is running."
                );
            }
        }}

        onEmail={async (proposal) => {

            const email =
                String(
                    selectedLead?.email || ""
                ).trim();

            if (!email) {
                alert(
                    "This lead does not have an email address."
                );
                return;
            }

           const customerName =
    String(
        selectedLead?.name ||
        "Customer"
    )
        .replace(/\r?\n/g, " ")
        .trim();

            const proposalTitle =
                String(
                    proposal?.proposalTitle ||
                    "Your Travel Proposal"
                ).trim();

            const subject =
                `${proposalTitle} - Orbitz Holidays`;

            const message =
                `Dear ${customerName},\n\n` +
                `Thank you for giving Orbitz Holidays the opportunity to plan your trip.\n\n` +
                `We have prepared your ${proposalTitle} based on your travel requirements.\n\n` +
                `Please review the proposal and feel free to contact us if you would like any changes or further assistance.\n\n` +
                `Warm regards,\n` +
                `Team Orbitz Holidays`;

            try {

                const response =
                    await fetch(
                        "http://127.0.0.1:38765/prepare-proposal-email",
                        {
                            method: "POST",
                            headers: {
                                "Content-Type":
                                    "application/json"
                            },
                            body: JSON.stringify({
                                email,
                                subject,
                                message
                            })
                        }
                    );

                const result =
                    await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.error ||
                        result.message ||
                        "Email preparation failed."
                    );
                }

                console.log(
                    "Proposal email prepared:",
                    result
                );

            } catch (error) {

                console.error(
                    "Proposal email preparation error:",
                    error
                );

                alert(
                    "Could not prepare the proposal email.\n\n" +
                    "Please make sure Orbitz Helper is running."
                );
            }
        }}

       

onDownloadDocx={async (proposal) => {


    

    try {
        await saveProposalToLibrary(
            {
                ...proposal,
                proposalType: isTemplateCreation
                    ? "Template"
                    : proposal?.proposalType
            },
            "",
            isTemplateCreation
                ? ""
                : selectedLead?.id || "",
            isTemplateCreation
                ? ""
                : selectedLead?.clientId || "",
            userProfile,
            setAIProposalResult,
            isTemplateCreation ? "template" : "lead"
        );


                alert(
            isTemplateCreation
                ? "Template saved to Proposal Library and DOCX downloaded."
                : "Proposal saved to Proposal Library and DOCX downloaded."
        );



    } catch (error) {
        console.error(
            "Save & Generate DOCX error:",
            error
        );

        alert(
            "The proposal could not be saved to Proposal Library."
        );
    }
}}

    />
)}



{editingClient && createPortal((
    <div role="presentation" onClick={() => setEditingClient(null)} style={{ position: "fixed", inset: 0, zIndex: 9999, display: "flex", justifyContent: "flex-end", background: "rgba(10, 25, 48, 0.48)", backdropFilter: "blur(3px)", WebkitBackdropFilter: "blur(3px)" }}>
    <div role="dialog" aria-modal="true" aria-label="Add Client" onClick={event => event.stopPropagation()} style={{ position: "relative", height: "100%", width: "480px", maxWidth: "min(94vw, 520px)", background: "linear-gradient(180deg, #f8fbff 0%, #ffffff 28%)", boxShadow: "-16px 0 48px rgba(8, 25, 54, 0.28)", borderLeft: "1px solid #d5e1f0", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div
            style={{
                minHeight: "76px",
                padding: "14px 22px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: "1px solid #d7e4f2",
                background: "linear-gradient(105deg, #17365f 0%, #315b91 58%, #7fc8c4 100%)",
                color: "#ffffff",
                boxShadow: "0 4px 14px rgba(23, 54, 95, 0.14)"
            }}
        >
            <div>
                <div
                    style={{
                        fontSize: "18px",
                        fontWeight: 900,
                        color: "#ffffff"
                    }}
                >
                    Add Client
                </div>

                <div
                    style={{
                        marginTop: "2px",
                        fontSize: "11px",
                        color: "rgba(255,255,255,0.86)"
                    }}
                >
                    From Lead: {selectedLead?.name || "—"}
                </div>
            </div>

            <button
                type="button"
                onClick={() =>
                    setEditingClient(null)
                }
                style={{
                    width: "36px",
                    height: "36px",
                    border: "1px solid rgba(255,255,255,0.55)",
                    borderRadius: "10px",
                    background: "#ffffff",
                    color: "#17365f",
                    cursor: "pointer",
                    fontSize: "18px"
                }}
            >
                ×
            </button>
        </div>

        <div
            style={{
                flex: 1,
                overflowY: "auto",
                padding: "22px",
                background: "#f7faff"
            }}
        >
            <div
                style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px"
                }}
            >

                <div>
                    <label style={labelStyle}>
                        Client / Agency Name *
                    </label>

                    <input
                        value={
                            editingClient.clientName || ""
                        }
                        onChange={e =>
                            setEditingClient({
                                ...editingClient,
                                clientName:
                                    e.target.value
                            })
                        }
                        style={fieldStyle}
                    />
                </div>

                <div>
                    <label style={labelStyle}>
                        Contact Person
                    </label>

                    <input
                        value={
                            editingClient.contactPerson || ""
                        }
                        onChange={e =>
                            setEditingClient({
                                ...editingClient,
                                contactPerson:
                                    e.target.value
                            })
                        }
                        style={fieldStyle}
                    />
                </div>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns:
                            "1fr 1fr",
                        gap: "12px"
                    }}
                >
                    <div>
                        <label style={labelStyle}>
                            Mobile
                        </label>

                        <input
                            value={
                                editingClient.mobile || ""
                            }
                            onChange={e =>
                                setEditingClient({
                                    ...editingClient,
                                    mobile:
                                        e.target.value
                                })
                            }
                            style={fieldStyle}
                        />
                    </div>

                    <div>
                        <label style={labelStyle}>
                            Email
                        </label>

                        <input
                            type="email"
                            value={
                                editingClient.email || ""
                            }
                            onChange={e =>
                                setEditingClient({
                                    ...editingClient,
                                    email:
                                        e.target.value
                                })
                            }
                            style={fieldStyle}
                        />
                    </div>
                </div>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns:
                            "1fr 1fr",
                        gap: "12px"
                    }}
                >
                    <div>
                        <label style={labelStyle}>
                            Client Type
                        </label>

                        <OrbitzSelect
                            value={
                                editingClient.clientType ||
                                "Individual"
                            }
                            onChange={e =>
                                setEditingClient({
                                    ...editingClient,
                                    clientType:
                                        e.target.value
                                })
                            }
                            style={fieldStyle}
                        >
                            <option value="Individual">
                                Individual
                            </option>
                            <option value="Agency">
                                Agency
                            </option>
                            <option value="Corporate">
                                Corporate
                            </option>
                        </OrbitzSelect>
                    </div>

                    <div>
                        <label style={labelStyle}>
                            Status
                        </label>

                        <OrbitzSelect
                            value={
                                editingClient.status ||
                                "Active"
                            }
                            onChange={e =>
                                setEditingClient({
                                    ...editingClient,
                                    status:
                                        e.target.value
                                })
                            }
                            style={fieldStyle}
                        >
                            <option value="Active">
                                Active
                            </option>
                            <option value="Inactive">
                                Inactive
                            </option>
                        </OrbitzSelect>
                    </div>
                </div>

                <div>
                    <label style={labelStyle}>
                        City
                    </label>

                    <input
                        value={
                            editingClient.city || ""
                        }
                        onChange={e =>
                            setEditingClient({
                                ...editingClient,
                                city:
                                    e.target.value
                            })
                        }
                        style={fieldStyle}
                    />
                </div>

                <div>
                    <label style={labelStyle}>
                        Address
                    </label>

                    <textarea
                        value={
                            editingClient.address || ""
                        }
                        onChange={e =>
                            setEditingClient({
                                ...editingClient,
                                address:
                                    e.target.value
                            })
                        }
                        rows={3}
                        style={{
                            ...fieldStyle,
                            resize: "vertical"
                        }}
                    />
                </div>

                <div>
                    <label style={labelStyle}>
                        Source
                    </label>

                    <input
                        value={
                            editingClient.source || ""
                        }
                        onChange={e =>
                            setEditingClient({
                                ...editingClient,
                                source:
                                    e.target.value
                            })
                        }
                        style={fieldStyle}
                    />
                </div>

                <div>
                    <label style={labelStyle}>
                        Notes
                    </label>

                    <textarea
                        value={
                            editingClient.notes || ""
                        }
                        onChange={e =>
                            setEditingClient({
                                ...editingClient,
                                notes:
                                    e.target.value
                            })
                        }
                        rows={4}
                        style={{
                            ...fieldStyle,
                            resize: "vertical"
                        }}
                    />
                </div>

                <div
                    style={{
                        display: "flex",
                        justifyContent:
                            "flex-end",
                        gap: "8px",
                        paddingTop: "4px",
                        paddingBottom: "10px"
                    }}
                >
                    <button
                        type="button"
                        onClick={() =>
                            setEditingClient(null)
                        }
                        style={{
                            background: "#e2e8f0",
                            color: "#334155",
                            border: "none",
                            borderRadius: "7px",
                            padding: "9px 16px",
                            cursor: "pointer",
                            fontWeight: 700
                        }}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={async () => {
                            if (
                                !editingClient.clientName.trim()
                            ) {
                                alert(
                                    "Client / Agency Name is required."
                                );
                                return;
                            }

                           try {
    // The same editor is used for both new and existing Clients.
    // Existing records must go through updateClient so mobile indexes and
    // permanent clientChangeHistory remain consistent with Client Master.
    if (editingClient.id) {
        const currentUser = auth.currentUser;
        const actorUid = currentUser?.uid || userProfile?.uid || "";
        const actorUsername = userProfile?.username || userProfile?.userName ||
            userProfile?.staffUsername || userProfile?.loginUsername ||
            currentUser?.displayName || currentUser?.email || "";
        const actorRole = userProfile?.role || "unknown";

        if (!actorUid || !actorUsername || actorRole === "unknown") {
            alert("Unable to verify your staff identity. Please log in again and retry.");
            return;
        }

        await updateClient(
            editingClient.id,
            { ...editingClient },
            {
                uid: actorUid,
                username: actorUsername,
                role: actorRole,
                reason: "Client details updated from Lead Management"
            }
        );

        const savedClients = await getClients();
        setClients(savedClients);
        const savedClient = savedClients.find(client => client.id === editingClient.id) || editingClient;

        setLinkedClient(previous => previous?.client?.id === savedClient.id
            ? { ...previous, client: savedClient }
            : previous);
        setEditingClient(null);
        alert("Client details updated successfully.");
        return;
    }

    const newClient = await createClient(editingClient);
    const savedClients = await getClients();
    setClients(savedClients);

    const conversion = await recordLeadClientConversion(
        selectedLead,
        newClient,
        "created"
    );

    setLeads(previous => previous.map(lead =>
        lead.id === selectedLead.id
            ? {
                ...lead,
                clientId: newClient.clientId,
                clientDocId: newClient.id,
                clientRelationshipType: "created",
                convertedAt: conversion.convertedAtISO,
                convertedAtISO: conversion.convertedAtISO,
                clientConvertedAt: conversion.convertedAtISO,
                clientConvertedAtISO: conversion.convertedAtISO
            }
            : lead
    ));

    setSelectedLead(previous => previous ? {
        ...previous,
        clientId: newClient.clientId,
        clientDocId: newClient.id,
        clientRelationshipType: "created",
        convertedAt: conversion.convertedAtISO,
        convertedAtISO: conversion.convertedAtISO,
        clientConvertedAt: conversion.convertedAtISO,
        clientConvertedAtISO: conversion.convertedAtISO
    } : previous);

    setLinkedClient({ client: newClient, possibleClients: [], relationshipType: "created" });
    setEditingClient(null);

} catch (error) {

                                console.error(
                                    "Failed to create client:",
                                    error
                                );

                                const message = String(error?.message || error || "Unknown error");
                                if (message.includes("DUPLICATE_MOBILE")) {
                                    try {
                                        // Resolve directly through the mobile index first. The ordinary
                                        // getClients() query is ordered by createdAt and can omit legacy
                                        // Client documents that predate that field.
                                        const duplicateByIndex = await getClientByMobile(editingClient.mobile);
                                        const latestClients = await getClients();
                                        const duplicate = duplicateByIndex || latestClients.find(client =>
                                            String(client.mobile || "").replace(/\D/g, "") ===
                                            String(editingClient.mobile || "").replace(/\D/g, "")
                                        );
                                        const refreshedClients = duplicate && !latestClients.some(client => client.id === duplicate.id)
                                            ? [duplicate, ...latestClients]
                                            : latestClients;
                                        setClients(refreshedClients);
                                        setEditingClient(null);
                                        setPendingClientLink(null);
                                        setLinkedClient(previous => ({
                                            ...(previous || {}),
                                            possibleClients: duplicate
                                                ? [{ ...duplicate, matchReasons: ["Mobile number matches (duplicate protection)"] }]
                                                : findPossibleClients(selectedLead)
                                        }));
                                        setShowClientLinker(true);
                                        if (!duplicate) alert("The mobile number is already registered, but its Client record could not be loaded. Please check Client Master permissions and the mobile-number index.");
                                    } catch (refreshError) {
                                        console.error("Unable to refresh duplicate Client match:", refreshError);
                                        alert(`Mobile number is already registered. Could not load matching clients: ${refreshError?.message || refreshError}`);
                                    }
                                } else {
                                    alert(`Unable to create client: ${message}`);
                                }
                            }
                        }}
                        style={{
                            background: "#0f766e",
                            color: "#fff",
                            border: "none",
                            borderRadius: "7px",
                            padding: "9px 16px",
                            cursor: "pointer",
                            fontWeight: 700
                        }}
                    >
                        Save Client
                    </button>
                </div>


               



            </div>
        </div>
    </div>
    </div>
), document.body)}


 {viewedClient && (
    <ClientDetailsModal
        client={viewedClient}
        leads={leads.filter(lead =>
            (
                viewedClient.clientDocId &&
                lead.clientDocId ===
                    viewedClient.clientDocId
            ) ||
            (
                viewedClient.clientId &&
                lead.clientId ===
                    viewedClient.clientId
            )
        )}

            quotations={quotations.filter(quotation => {
                if (!quotation) {
                    return false;
                }

                // Match the same association rules used by Client Agency Master.
                // A Travel Package quotation may be linked through the Client,
                // the Lead's public ID, or the Lead's Firestore document ID.
                const relatedLeads = leads.filter(lead =>
                    (
                        viewedClient.clientDocId &&
                        lead.clientDocId === viewedClient.clientDocId
                    ) ||
                    (
                        viewedClient.clientId &&
                        lead.clientId === viewedClient.clientId
                    )
                );

                const relatedLeadIds = relatedLeads
                    .map(lead => lead.leadId)
                    .filter(Boolean);

                const relatedLeadDocIds = relatedLeads
                    .map(lead => lead.id)
                    .filter(Boolean);

                return (
                    (
                        viewedClient.clientId &&
                        quotation.clientId === viewedClient.clientId
                    ) ||
                    (
                        quotation.leadId &&
                        relatedLeadIds.includes(quotation.leadId)
                    ) ||
                    (
                        quotation.leadDocId &&
                        relatedLeadDocIds.includes(quotation.leadDocId)
                    )
                );
            })}

        serviceRecords={serviceRecords.filter(record =>
            (viewedClient.id && record.clientDocId === viewedClient.id) ||
            (viewedClient.clientId && record.clientId === viewedClient.clientId)
        )}

        onClose={() =>
            setViewedClient(null)
        }
        onEdit={client => {
            // Route edits launched from Lead Details through the same
            // Client Master editor used by the standalone Client Master view.
            // This avoids mounting the edit drawer beneath the Lead Details
            // overlay and preserves the full-height Client Master edit UI.
            setViewedClient(null);

            if (typeof onEditClient === "function") {
                onEditClient(client);
            } else {
                // Keep the existing in-context fallback for hosts that do not
                // provide the Client Master navigation callback.
                setEditingClient(client);
            }
        }}

        onOpenLead={lead => {
    setClientBeforeLead(viewedClient);
    setViewedClient(null);
    setSelectedLead(lead);
    acknowledgeInternalNoteOnOpen(lead);
}}

        showDelete={false}
    />
)}


        </div>
        
    );
}