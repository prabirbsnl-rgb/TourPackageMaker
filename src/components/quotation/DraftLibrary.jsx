import OrbitzSelect from "../OrbitzSelect.jsx";

import { useState, useRef, useEffect } from "react";
import orbitzLogo from "../../assets/orbitz-logo.png";

import {

    quotationStatuses,

    filterStatuses,

    statusTransitions

} from "../../data/quotationStatuses";


import {
    displayQuotationNo,
    formatRelativeDate
} from "../../utils/quotationUtils";

function getStatus(status) {

    return quotationStatuses.find(

        item => item.value === status

    ) || quotationStatuses[0];

}

// Display-only labels. Stored Firestore status values remain unchanged.
function getDisplayStatusLabel(label) {
    const normalized = String(label || "").replace(/[🟢🔵]/g, "").trim().toLowerCase();
    if (normalized.includes("booking confirmed")) return "Confirmed";
    if (normalized.includes("sent to client")) return "Sent";
    return label;
}

const menuItemStyle = {

    padding: "11px 14px",

    cursor: "pointer",

    fontSize: "14px",

    color: "#374151",

    transition: "background .2s"

};

export default function DraftLibrary({

    open,

    drafts,

    userProfile,

    onOpen,

    onDuplicate,

    onDelete,

    onStatusChange,

    onReviewPdf,

    onRevisionHistory,

    onClose

})

{

    const normalizeSearchValue = (value) => {

    let normalized =
        String(value || "")
            .toLowerCase()
            .replace(/\s+/g, "")
            .replace(/[-()]/g, "");

    // Normalize Indian mobile numbers
    // so +91 98765 43210 matches 9876543210
    if (
        normalized.startsWith("+91") &&
        normalized.length === 13
    ) {
        normalized =
            normalized.slice(3);
    }

    return normalized;
};

    
    const [searchText, setSearchText] = useState("");

    const [sortBy, setSortBy] = useState("");

    const [statusFilter, setStatusFilter] =
    useState("All");

    
    const [actionMenuFor, setActionMenuFor] =
    useState(null);

   const [expandedStatusFor, setExpandedStatusFor] =
    useState(null);

    const searchRef = useRef(null);

    useEffect(() => {

    if (open) {

        searchRef.current?.focus();

    }

}, [open]);

const statusCounts = {

    All: drafts.length

};

quotationStatuses.forEach(status => {

    statusCounts[status.value] = drafts.filter(

        draft =>

            draft.status === status.value

    ).length;

});




    const filteredDrafts = drafts.filter((draft) => {

    const search =
    normalizeSearchValue(searchText);

    

   const matchesSearch =

    normalizeSearchValue(
        displayQuotationNo(
            draft.quotationNo
        )
    ).includes(search)

    ||

    normalizeSearchValue(
        draft.clientName
    ).includes(search)

    ||

    normalizeSearchValue(
        draft.destination
    ).includes(search)

    ||

    normalizeSearchValue(
        draft.mobile
        || draft.commonData?.mobile
    ).includes(search);

    const matchesStatus =

        statusFilter === "All"

         ||

        draft.status === statusFilter;

    return matchesSearch && matchesStatus;

});

const sortedDrafts = [...filteredDrafts].sort((a, b) => {

    switch (sortBy) {

        case "newest":
            return (
                new Date(b.savedAt) -
                new Date(a.savedAt)
            );

        case "oldest":
            return (
                new Date(a.savedAt) -
                new Date(b.savedAt)
            );

        case "clientAZ":
            return (
                (a.clientName || "")
                    .toLowerCase()
                    .localeCompare(
                        (b.clientName || "")
                            .toLowerCase()
                    )
            );

        case "clientZA":
            return (
                (b.clientName || "")
                    .toLowerCase()
                    .localeCompare(
                        (a.clientName || "")
                            .toLowerCase()
                    )
            );

        case "quotationAsc":
            return (
                displayQuotationNo(a.quotationNo)
                    .localeCompare(
                        displayQuotationNo(
                            b.quotationNo
                        ),
                        undefined,
                        {
                            numeric: true
                        }
                    )
            );

        case "quotationDesc":
            return (
                displayQuotationNo(b.quotationNo)
                    .localeCompare(
                        displayQuotationNo(
                            a.quotationNo
                        ),
                        undefined,
                        {
                            numeric: true
                        }
                    )
            );

        case "destinationAZ":
            return (
                (a.destination || "")
                    .toLowerCase()
                    .localeCompare(
                        (b.destination || "")
                            .toLowerCase()
                    )
            );

        case "destinationZA":
            return (
                (b.destination || "")
                    .toLowerCase()
                    .localeCompare(
                        (a.destination || "")
                            .toLowerCase()
                    )
            );

        default:
            return 0;
    }

});

const latestDraft =
    drafts.length > 0
        ? drafts[0]
        : null;

if (!open) return null;


    return (

        <div
            style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,0.45)",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                zIndex: 9999
            }}
        >

          <div
    style={{
       width: "98vw",
       maxWidth: "none",
        height: "97vh",
        maxHeight: "97vh",
        background: "#fff",
        borderRadius: "12px",
        boxShadow:
            "0 15px 40px rgba(0,0,0,.25)",
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        overflow: "hidden"
    }}
>

                <style>{`
                    .draft-library-grid-header,
                    .draft-library-grid-row {
                        width: 100%;
                        box-sizing: border-box;
                        grid-template-columns: minmax(115px, 1.05fr) minmax(110px, 1.05fr) minmax(110px, 1.05fr) minmax(88px, 0.82fr) minmax(145px, 1.18fr) minmax(135px, 1.18fr) minmax(100px, 0.90fr) minmax(140px, 1.08fr);
                        min-width: 943px;
                        column-gap: 1px;
                    }
                    .draft-library-grid-header > div,
                    .draft-library-grid-row > div {
                        min-width: 0;
                        box-sizing: border-box;
                        padding: 9px 10px;
                        border-right: 1px solid rgba(130, 157, 174, 0.42);
                    }
                    .draft-library-grid-header > div {
                        display: flex;
                        align-items: center;
                        min-height: 54px;
                        text-transform: uppercase;
                        color: #fff;
                        font-size: 13px;
                        font-weight: 900;
                        letter-spacing: .25px;
                        justify-content: center;
                        text-align: center;
                        white-space: nowrap;
                        padding-left: 6px;
                        padding-right: 6px;
                    }
                    .draft-library-grid-header > div:nth-child(4),
                    .draft-library-grid-header > div:nth-child(5) {
                        white-space: nowrap;
                        overflow: visible;
                    }
                    .draft-library-grid-header > div:last-child,
                    .draft-library-grid-row > div:last-child {
                        border-right: 0;
                    }
                    .draft-library-grid-row > div {
                        overflow-wrap: anywhere;
                    }
                    /* High-contrast, crisp table typography matching the approved reference */
                    .draft-library-grid-row > div {
                        color: #10263d !important;
                        font-size: 14px !important;
                        font-weight: 600 !important;
                        line-height: 1.35;
                        -webkit-font-smoothing: antialiased;
                    }
                    .draft-library-grid-row > div:first-child {
                        color: #071f36 !important;
                        font-weight: 800 !important;
                    }
                    .draft-library-grid-row > div:nth-child(2),
                    .draft-library-grid-row > div:nth-child(3) {
                        font-weight: 650 !important;
                    }
                    .draft-library-grid-header > div:nth-child(5),
                    .draft-library-grid-row > div:nth-child(5) {
                        white-space: nowrap;
                        overflow-wrap: normal;
                    }
                    .draft-library-grid-header > div:nth-child(7),
                    .draft-library-grid-row > div:nth-child(7) {
                        border-right: 1px solid rgba(92, 125, 146, .72);
                    }
                    .draft-library-grid-header > div:nth-child(8),
                    .draft-library-grid-row > div:nth-child(8) {
                        border-right: 0;
                        padding-left: 18px;
                        padding-right: 10px;
                    }
                    .draft-library-grid-row:nth-child(even) {
                        background: #e8f2f9 !important;
                    }
                    .draft-library-grid-row:nth-child(odd) {
                        background: #ffffff !important;
                    }
                    @media (max-width: 760px) {
                        .draft-library-grid-header,
                        .draft-library-grid-row {
                            min-width: 900px;
                        }
                    }
                    @media (max-width: 700px) {
                        .draft-library-summary-panel { flex-wrap: wrap; }
                        .draft-library-summary-panel > div:last-child { min-width: 100% !important; }
                    }
                `}</style>

                <div
    style={{
        position: "relative",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "5px 14px",
        minHeight: "48px",
        flexShrink: 0,
        borderBottom: "1px solid #e2e8f0",
        background: "#fff",
        zIndex: 10
    }}
>

    <div>

        <div
            style={{
                fontSize: "20px",
                fontWeight: 700,
                color:"#1f2937"
            }}
        >
            📂 Quotation Library
        </div>

        <div
            style={{
                marginTop: "1px",
                color: "#6b7280",
                fontSize: "11px"
            }}
        >
            Quotation Management Workspace
        </div>

    </div>

    <div
    style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        display: "flex",
        alignItems: "center"
    }}
>
    <img
        src={orbitzLogo}
        alt="Orbitz Holidays"
        style={{
            width: "150px",
            height: "auto",
            opacity: 0.9
        }}
    />
</div>

<button
    onClick={onClose}
    title="Close Quotation Library"
    style={{
        background: "#dc2626",
        color: "#fff",
        border: "none",
        padding: "6px 14px",
        borderRadius: "999px",
        cursor: "pointer",
        fontSize: "12px",
        fontWeight: 700,
        lineHeight: 1,
        marginLeft: "auto"
    }}
>
    Close
</button>

</div>

<div
    style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        margin: "4px 10px 5px",
        gap: "8px",
        flexShrink: 0
    }}
>

   <div
    style={{
        position: "relative",
        flex: 1,
        minHeight: 0,
        display: "block",
        overflow: "hidden"
    }}
>
    <input
        type="text"
        placeholder="🔍 Search quotation, client or destination..."
        value={searchText}
        ref={searchRef}
        onChange={(e) =>
            setSearchText(e.target.value)
        }
        style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "7px 42px 7px 14px",
            borderRadius: "8px",
            border: "1px solid #d1d5db",
            fontSize: "14px",
            outline: "none"
        }}
    />

    {searchText && (
        <button
            type="button"
            title="Clear Search"
            onClick={() => {
                setSearchText("");
                searchRef.current?.focus();
            }}
            

             onMouseEnter={(e) => {
        e.currentTarget.style.background = "#e5e7eb";
    }}
    onMouseLeave={(e) => {
        e.currentTarget.style.background = "#f3f4f6";
    }}

            style={{
    position: "absolute",
    right: "8px",
    top: "50%",
    transform: "translateY(-50%)",
    width: "28px",
    height: "28px",
    border: "1px solid #d1d5db",
    background: "#f3f4f6",
    color: "#374151",
    cursor: "pointer",
    fontSize: "18px",
    fontWeight: 800,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    lineHeight: 1,
    padding: 0
}}
        >
            ×
        </button>
    )}
</div>

<OrbitzSelect
    value={sortBy}
    onChange={(e) =>
        setSortBy(e.target.value)
    }
    style={{
        padding: "7px 12px",
        minWidth: "150px",
        maxWidth: "230px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        background: "#fff",
        fontSize: "14px",
        cursor: "pointer",
        outline: "none"
    }}
>
    <option value="">
    Default Order
</option>

    <option value="newest">
        Newest First
    </option>

    <option value="oldest">
        Oldest First
    </option>

    <option value="clientAZ">
        Client A–Z
    </option>

    <option value="clientZA">
        Client Z–A
    </option>

    <option value="quotationAsc">
    Quotation No. — Low to High
</option>

<option value="quotationDesc">
    Quotation No. — High to Low
</option>

    <option value="destinationAZ">
        Destination A–Z
    </option>

    <option value="destinationZA">
        Destination Z–A
    </option>
</OrbitzSelect>

</div>



<div
    style={{
        display: "flex",
        gap: "10px",
        padding: "0 12px",
        marginBottom: "5px",
        flexWrap: "wrap",
        flexShrink: 0
    }}
>

    {filterStatuses.map(filter => (

        <button

            key={filter.value}

            onClick={() =>
                setStatusFilter(filter.value)
            }

            style={{

               padding: "4px 9px",

                borderRadius: "999px",

                border:

    statusFilter === filter.value

        ? `2px solid ${filter.color}`

        : "1px solid #d1d5db",

                background:

    statusFilter === filter.value

        ? `${filter.color}18`

        : "#fff",

                cursor: "pointer",

                fontWeight:700,

                fontSize: "12px",

color:

    statusFilter === filter.value

        ? filter.color

        : "#374151",

            }}

        >

          <>
    {getDisplayStatusLabel(filter.label)}

    {" ("}

    {statusCounts[filter.value]}

    {")"}
</>

        </button>

    ))}

</div>

                <div
    className="draft-library-summary-panel"
    style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        margin: "4px 10px 6px",
        padding: "5px 12px",
        background: "linear-gradient(100deg, #eaf2f8 0%, #dceaf3 100%)",
        border: "1px solid #cbdbe7",
        borderRadius: "7px",
        minHeight: "42px",
        flexShrink: 0,
        gap: "12px"
    }}
>

    <div>

        <div
            style={{
                fontSize: "15px",
                fontWeight: 800,
                color: "#1f2937"
            }}
        >
            {drafts.length} Draft{drafts.length !== 1 ? "s" : ""}
        </div>

        <div
            style={{
                fontSize: "10px",
                color: "#52697b",
                marginTop: "1px"
            }}
        >
            Saved quotations available for editing
        </div>

    </div>

    <div
    style={{
        textAlign: "right",
        display: "grid",
        gridTemplateColumns: "auto auto",
        columnGap: "8px",
        alignItems: "center",
        justifyItems: "end",
        minWidth: "min(340px, 52%)",
        padding: "5px 11px",
        background: "linear-gradient(135deg,#c8dfed 0%,#e5f0f7 100%)",
        border: "1px solid #a8c5d8",
        borderRadius: "7px",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,.8)"
    }}
>

   <div
    style={{
        fontSize: "11px",
        fontWeight: 800,
        letterSpacing: ".3px",
        color: "#234b65",
        lineHeight: 1.15,
        gridColumn: "1 / -1"
    }}
>
    Latest Quotation
</div>

    {latestDraft ? (

        <>

           <div
    style={{
        fontWeight: 900,
        color: "#123b55",
        marginTop: "2px",
        lineHeight: 1.1,
        fontSize: "16px"
    }}
>
                {displayQuotationNo(latestDraft.quotationNo)}
            </div>

            <div
                style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "#173f59",
                    lineHeight: 1.15
                }}
            >
                {latestDraft.clientName || "No Client"}
            </div>

            <div
                style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#234b65",
                    lineHeight: 1.15
                }}
            >
                {latestDraft.destination || "-"}
            </div>

            <div
                style={{
                    fontSize: "11px",
                    fontWeight: 600,
                    color: "#36566b",
                    marginTop: "2px",
                    lineHeight: 1.15
                }}
            >
                {formatRelativeDate(latestDraft.savedAt)}
            </div>

        </>

    ) : (

        "-"

    )}

</div>

</div>

<hr
    style={{
        margin: "0 8px 5px",
        border: 0,
        borderTop: "1px solid #e5e7eb",
        flexShrink: 0
    }}
/>

{filteredDrafts.length === 0 ? (

    <p>No drafts found.</p>

) : (

    <>

    

       

   <div
    style={{
        flex: 1,
        minHeight: 0,
        overflowY: "auto",
        overflowX: "auto",
        width: "100%",
        minWidth: 0,
        padding: "0 8px 8px",
        boxSizing: "border-box",
        background: "#f4f7fa",
        scrollPaddingInline: "0"
    }}
>

    <div
    className="draft-library-grid-header"
    style={{
        display: "grid",
        width: "100%",
        minWidth: "943px",
        columnGap: "1px",
      gridTemplateColumns:
    "minmax(115px, 1.05fr) minmax(110px, 1.05fr) minmax(110px, 1.05fr) minmax(88px, 0.82fr) minmax(145px, 1.18fr) minmax(135px, 1.18fr) minmax(100px, 0.90fr) minmax(140px, 1.08fr)",
        padding: "0",
        background: "linear-gradient(180deg, #15536b 0%, #103f54 100%)",
        borderBottom: "2px solid #0c3447",
        color: "#ffffff",
        letterSpacing: "0.35px",
        fontSize: "12px",
        fontWeight: 800,
        position: "sticky",
        top: 0,
        zIndex: 10,
        boxSizing: "border-box"
    }}
>
    <div style={{ textAlign: "left" }}>
    Quotation
</div>

<div style={{ textAlign: "left" }}>
    Client
</div>

<div style={{ textAlign: "left" }}>
    Destination
</div>

<div style={{ textAlign: "left" }}>
    Duration
</div>

<div style={{ textAlign: "center" }}>
    Quotation Date
</div>



<div style={{ textAlign: "center" }}>
    Saved
</div>

<div style={{ textAlign: "center" }}>
    Status
</div>

<div style={{ textAlign: "center", paddingLeft: "18px" }}>
    Actions
</div>

</div>

    {sortedDrafts.map((draft, index) => {

    const status = getStatus(draft.status);

    const availableStatuses = quotationStatuses.filter(
        item =>
            statusTransitions[draft.status]?.includes(item.value)
    );

    return (

       <div
    className="draft-library-grid-row"

    key={draft.quotationNo}

    onDoubleClick={() => onOpen(draft)}

    onMouseEnter={(e) => {
        e.currentTarget.style.background = "#f9fafb"
    }}

    onMouseLeave={(e) => {

   e.currentTarget.style.background =
    index % 2 === 0
        ? "#ffffff"
        : "#fafafa";

}}
    
                style={{
                    background:
    index % 2 === 0
        ? "#ffffff"
        : "#fafafa",
                    display: "grid",
                    width: "100%",
                    minWidth: "943px",
                    columnGap: "1px",
                   gridTemplateColumns:
    "minmax(115px, 1.05fr) minmax(110px, 1.05fr) minmax(110px, 1.05fr) minmax(88px, 0.82fr) minmax(145px, 1.18fr) minmax(135px, 1.18fr) minmax(100px, 0.90fr) minmax(140px, 1.08fr)",
                    alignItems: "center",
                    padding: "0",
                    borderBottom: "1px solid #d7e1e8",
                    fontSize: "13px",
                    minHeight: "48px",
                    boxSizing: "border-box",
                    cursor:"pointer",
                    transition:"background 0.2s"
                }}
            >

               <div
    style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "center",
        gap: "2px"
    }}
>

    <div
        style={{
            fontWeight: 700
        }}
    >
        {displayQuotationNo(draft.quotationNo)}
    </div>

    <div
        style={{
            fontSize: "10px",
            fontWeight: 600,
            color: "#64748b",
            lineHeight: 1.1
        }}
    >
        Lead: {draft.leadId || "—"}
    </div>

    {draft.revisionNo > 0 && (
        <div
            style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#7c3aed",
                lineHeight: 1.1
            }}
        >
            Revision {draft.revisionNo}
        </div>
    )}

</div>



                <div
    style={{
        minWidth: 0,
        textAlign: "left"
    }}
>
    {draft.clientName || "-"}
</div>


                <div
    style={{
        minWidth: 0,
        textAlign: "left"
    }}
>
    {draft.destination || "-"}
</div>

<div
    style={{
        minWidth: 0,
        textAlign: "left"
    }}
>
    {draft.commonData?.totalDays || 0}D / {draft.commonData?.totalNights || 0}N
</div>


{/* QUOTATION DATE */}
<div
    style={{
        minWidth: 0,
        textAlign: "center"
    }}
>
    {(
        draft.quotationDate ||
        draft.commonData?.quotationDate ||
        (
            draft.savedAt
                ? new Date(draft.savedAt)
                    .toISOString()
                    .slice(0, 10)
                : ""
        )
    )
        ? new Date(
            (
                draft.quotationDate ||
                draft.commonData?.quotationDate ||
                (
                    draft.savedAt
                        ? new Date(draft.savedAt)
                            .toISOString()
                            .slice(0, 10)
                        : ""
                )
            ) + "T00:00:00"
        ).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        })
        : "—"}
</div>

{/* SAVED */}
<div
    style={{
        minWidth: 0,
        textAlign: "center"
    }}
>
    {formatRelativeDate(draft.savedAt)}
</div>



<div
    style={{
        display: "flex",
        justifyContent: "center",
        minWidth: 0,
        alignItems: "center"
    }}
>

    <span
        style={{
        display: "inline-block",
        background: `${status.color}22`,
        color: status.color,
        padding: "5px 12px",
        borderRadius: "999px",
        fontSize: "12px",
        fontWeight: 700,
        whiteSpace: "nowrap"
    }}
>
    {getDisplayStatusLabel(status.label)}
</span>

</div>



               <div
    style={{
        position: "relative",
        display: "flex",
        gap: "8px",
        alignItems: "center",
        justifyContent: "center"
    }}
>

                    <button
                     title="Open Draft"
                        onClick={() => onOpen(draft)}
                        style={{
    background:"#2563eb",
    color:"#fff",
    border:"none",
    padding:"6px 10px",
    fontSize:"12px",
    borderRadius:"5px",
    cursor:"pointer",
    fontWeight:600
}}
                    >
                        📂 
                    </button>

                    <button
    title="More Actions"
    onClick={() => {

        setActionMenuFor(

            actionMenuFor === draft.quotationNo

                ? null

                : draft.quotationNo

        );

    }}

    style={{

        background:"#f59e0b",

        color:"#fff",

        border:"none",

        padding:"6px 10px",

        fontSize:"12px",

        borderRadius:"5px",

        cursor:"pointer",

        fontWeight:600

    }}

>

    ⋮

</button>

{actionMenuFor === draft.quotationNo && (

    <div
        style={{
    position: "absolute",
    top: "115%",
    right: "0",
    minWidth: "220px",
    padding: "8px",
    background: "#ffffff",
    border: "2px solid #374151",
    borderRadius: "12px",
    boxShadow: "0 12px 30px rgba(0,0,0,.18)",
    zIndex: 500
}}
    >

        <div
    onClick={() => {

        const confirmed = window.confirm(
            `Duplicate Quotation?\n\n` +

            `${displayQuotationNo(draft.quotationNo)}\n` +

            `Client: ${draft.clientName || "No client"}\n` +

            `Destination: ${draft.destination || "No destination"}\n\n` +

            `A new quotation will be created as a separate quotation.\n\n` +

            `Revision history will NOT be copied.\n\n` +

            `The new quotation will start as an Original Draft ` +
            `with no revisions.\n\n` +

            `Continue?`
        );

        if (!confirmed) {
            return;
        }

        onDuplicate(draft);

        setActionMenuFor(null);

    }}
    style={{
    background: "#1e3a8a",
    color: "#fff",
    padding: "9px 12px",
    borderRadius: "999px",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: 700,
    textAlign: "left",
    marginBottom: "6px",
    whiteSpace: "nowrap"
}}

>
    📄 Duplicate Quotation
</div>

        <div
            style={{
                height: "1px",
                background: "#e5e7eb"
            }}
        />

       <div
    style={{
        padding: "0",
        marginBottom: "6px"
    }}
>

    <div

    onClick={() =>

    setExpandedStatusFor(

        expandedStatusFor === draft.quotationNo

            ? null

            : draft.quotationNo

    )

}

    style={{
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    cursor: "pointer",
    fontWeight: 700,
    color: "#fff",
   background: "#1e3a8a",
    padding: "9px 12px",
    borderRadius: "999px",
    fontSize: "13px",
    marginBottom: "6px"
}}

>

    <span>
    🔄 Change Status
</span>

    <span>

       {expandedStatusFor === draft.quotationNo

    ? "▼"

    : "▶"}

    </span>

</div>

  {expandedStatusFor === draft.quotationNo && (

    availableStatuses.length === 0 ? (

        <div
            style={{
                padding: "8px 10px",
                color: "#6b7280",
                fontSize: "13px",
                fontStyle: "italic"
            }}
        >
            ✓ No further status changes
        </div>

    ) : (

        availableStatuses.map((item) => (

            <div

                key={item.value}

              onClick={async () => {

    const confirmed = window.confirm(
        `Change Quotation Status?\n\n` +

        `${displayQuotationNo(draft.quotationNo)}\n` +

        `Client: ${draft.clientName || "No client"}\n\n` +

        `Current Status: ${draft.status || "Draft"}\n` +

        `New Status: ${item.label}\n\n` +

        `Change status to ${item.label}?`
    );

    if (!confirmed) {
        return;
    }

    await onStatusChange(
        draft.quotationNo,
        item.value,
        userProfile || null
    );

    setActionMenuFor(null);
    setExpandedStatusFor(null);

}}

                style={{
    padding: "7px 12px",
    marginTop: "5px",
    background: "#fff",
    color: "#111827",
    border: "1px solid #111827",
    borderRadius: "999px",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: 600
}}

                onMouseEnter={(e) =>
                    e.currentTarget.style.background = "#f9fafb"
                }

                onMouseLeave={(e) =>
                    e.currentTarget.style.background = "#fff"
                }

            >

                {item.label}

            </div>

        ))

    )

)}

</div>

        <div
            style={{
                height: "1px",
                background: "#e5e7eb"
            }}
        />

        <div

    onClick={() => {

        onReviewPdf(draft);

        setActionMenuFor(null);

    }}

    style={{
   background: "#1e3a8a",
    color: "#fff",
    padding: "9px 12px",
    borderRadius: "999px",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: 700,
    textAlign: "left",
    marginBottom: "6px",
    whiteSpace: "nowrap"
}}

>

    📄 Review PDF

</div>

        <div
            style={{
                height: "1px",
                background: "#e5e7eb"
            }}
        />

       <div
    style={{
    background: "#1e3a8a",
    color: "#fff",
    padding: "9px 12px",
    borderRadius: "999px",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: 700,
    textAlign: "left",
    whiteSpace: "nowrap"
}}
    onClick={() => {
    onRevisionHistory(draft);
}}
>
    🕒 Revision History
</div>

    </div>

)}

                   <button
    title={
        userProfile?.role === "admin"
            ? "Delete Draft"
            : "Only Admin can delete drafts"
    }

    disabled={userProfile?.role !== "admin"}

    onClick={() => {

        const confirmed = window.confirm(
            `Delete Quotation?\n\n` +

            `${displayQuotationNo(draft.quotationNo)}\n` +

            `Client: ${draft.clientName || "No client"}\n` +

            `Destination: ${draft.destination || "No destination"}\n\n` +

            `This will permanently delete the quotation ` +
            `and its complete revision history.\n\n` +

            `This action cannot be undone.`
        );

        if (confirmed) {

            onDelete(
                draft.quotationNo
            );

        }

    }}

    style={{
        background:
            userProfile?.role === "admin"
                ? "#dc2626"
                : "#9CA3AF",

        color: "#fff",
        border: "none",
        padding: "6px 10px",
        fontSize: "12px",
        borderRadius: "5px",

        cursor:
            userProfile?.role === "admin"
                ? "pointer"
                : "not-allowed",

        fontWeight: 600,

        opacity:
            userProfile?.role === "admin"
                ? 1
                : 0.6
    }}
>
    🗑
</button>

                </div>

          </div>

);

})}

</div>

</>
)}


                

            </div>

        </div>

    );

}
