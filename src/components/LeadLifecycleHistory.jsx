import React, { useEffect, useMemo, useState } from "react";
import { backfillLeadLifecycleHistory, getLeadLifecycleEvents } from "../utils/leadStorage";

const PHASES = {
    lead_created: { title: "Lead Created", badge: "CREATED", icon: "✚", tone: "green", description: "Lead record created and registered." },
    quotation_created: { title: "Quotation Created – Saved as Draft", badge: "DRAFT", icon: "▤", tone: "teal", description: "Quotation created and saved in Draft Library." },
    quotation_sent: { title: "Quotation Sent", badge: "SENT", icon: "➤", tone: "blue", description: "Quotation sent to the client." },
    quotation_confirmed: { title: "Quotation Confirmed", badge: "CONFIRMED", icon: "✓", tone: "gold", description: "Quotation status updated to Confirmed." },
    converted_to_client: { title: "Converted to Client", badge: "CONVERTED", icon: "⇄", tone: "purple", description: "Lead converted into a Client record." },
    service_completed: { title: "Service Completed", badge: "COMPLETED", icon: "⚑", tone: "green", description: "Tour/Service marked as completed. Lead lifecycle closed." },
    followup_status_changed: { title: "Follow-up Status Changed", badge: "UPDATED", icon: "↻", tone: "slate", description: "Follow-up status updated." },
    followup_date_changed: { title: "Follow-up Date Changed", badge: "UPDATED", icon: "▦", tone: "slate", description: "Follow-up date updated." }
};

const TONES = {
    green: { icon: "#20b85b", badgeBg: "#e4f4ff", badgeColor: "#0756b8", row: "linear-gradient(100deg,#f2f8ff 0%,#edf8f7 100%)" },
    teal: { icon: "#11a9b7", badgeBg: "#dff9fb", badgeColor: "#087184", row: "linear-gradient(100deg,#f1f9fc 0%,#edf8fb 100%)" },
    blue: { icon: "#2685e8", badgeBg: "#e3f1ff", badgeColor: "#0759b7", row: "linear-gradient(100deg,#f1f7ff 0%,#edf5ff 100%)" },
    gold: { icon: "#d3a000", badgeBg: "#fff1c9", badgeColor: "#8b5b00", row: "linear-gradient(100deg,#fffafa 0%,#fbf5f5 100%)" },
    purple: { icon: "#8445e9", badgeBg: "#eee5ff", badgeColor: "#6530bd", row: "linear-gradient(100deg,#f5f2ff 0%,#eff9f7 100%)" },
    slate: { icon: "#73899a", badgeBg: "#edf2f6", badgeColor: "#42566b", row: "linear-gradient(100deg,#f5f8fa 0%,#eff5f7 100%)" }
};

function toDate(value) {
    if (!value) return null;
    if (typeof value?.toDate === "function") return value.toDate();
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function eventTimestamp(event) {
    // Action events are written at the moment the workflow action occurs.
    // If occurredAt is absent on an action event, its Firestore createdAt is
    // the server-recorded action time. Do not use createdAt for backfill
    // placeholders because that would show the backfill time as historical.
    return event?.occurredAt || (!event?.isHistoricalBackfill ? event?.createdAt : null) || null;
}

function formatDate(value) {
    const date = toDate(value);
    if (!date) return "Timestamp Unavailable";
    return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

function formatTime(value) {
    const date = toDate(value);
    if (!date) return "Original time not stored";
    return new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }).format(date);
}

export default function LeadLifecycleHistory({ leadId }) {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState(false);
    const [loadError, setLoadError] = useState("");

    useEffect(() => {
        let active = true;
        const load = async () => {
            setLoading(true);
            setLoadError("");
            try {
                // Load the already-recorded timeline first. A failure in optional
                // legacy backfill (for example, reading drafts or service records)
                // must not hide lifecycle events that the user can already read.
                const initialEvents = await getLeadLifecycleEvents(leadId);
                if (active) setEvents(initialEvents);

                try {
                    await backfillLeadLifecycleHistory(leadId);
                    const refreshedEvents = await getLeadLifecycleEvents(leadId);
                    if (active) setEvents(refreshedEvents);
                } catch (backfillError) {
                    console.warn("Lead lifecycle historical backfill was skipped:", backfillError);
                    // Keep the successfully loaded event history visible.
                }
            } catch (error) {
                console.error("Lead lifecycle history read failed:", error);
                const code = error?.code ? ` (${error.code})` : "";
                const message = error?.message ? ` ${error.message}` : "";
                if (active) setLoadError(`Unable to read lifecycle events${code}.${message}`);
            } finally {
                if (active) setLoading(false);
            }
        };
        load();
        return () => { active = false; };
    }, [leadId]);

    const { orderedEvents, lifecycleCycles, leadCreatedEvent, displayedEventCount } = useMemo(() => {
        // Collapse duplicate audit writes that render as the same milestone.
        // Some legacy writers differ by seconds, actor field or description even
        // though the UI shows the same minute and same quotation. Those are one
        // visible event; distinct minutes or quotation numbers remain separate.
        const uniqueBySignature = new Map();
        for (const event of events) {
            const date = toDate(eventTimestamp(event));
            const minuteBucket = date
                ? Math.floor(date.getTime() / 60000)
                : "no-time";
            const rawType = String(event.eventType || "unknown").trim().toLowerCase();
            const displayType = ({
                follow_up_status_changed: "followup_status_changed",
                quotation_saved: "quotation_created",
                draft_saved: "quotation_created"
            })[rawType] || rawType;
            const displayTitle = PHASES[displayType]?.title
                || String(event.title || displayType).trim().toLowerCase();
            const quotation = String(event.quotationNo || event.quotationNumber || "").trim().toLowerCase();
            const signature = [displayTitle, minuteBucket, quotation].join("|");
            if (!uniqueBySignature.has(signature)) uniqueBySignature.set(signature, event);
        }
        const deduplicatedEvents = [...uniqueBySignature.values()];

        // First order every event with a real timestamp. Historical backfill
        // entries without timestamps are then inserted by canonical booking
        // phase, rather than being incorrectly pushed to the very end.
        const phaseOrder = {
            lead_created: 0,
            quotation_created: 10,
            quotation_sent: 20,
            quotation_confirmed: 30,
            converted_to_client: 40,
            service_completed: 50,
            followup_status_changed: 60,
            follow_up_status_changed: 60,
            followup_date_changed: 61
        };
        const phaseRank = (event) => {
            const type = String(event.eventType || "").trim().toLowerCase();
            if (phaseOrder[type] != null) return phaseOrder[type];
            const title = String(event.title || "").toLowerCase();
            if (title.includes("quotation") && title.includes("sent")) return 20;
            if (title.includes("quotation") && title.includes("confirm")) return 30;
            if (title.includes("converted")) return 40;
            if (title.includes("service completed")) return 50;
            return 45;
        };
        const datedEvents = deduplicatedEvents
            .filter(event => toDate(eventTimestamp(event)))
            .sort((a, b) => toDate(eventTimestamp(a)).getTime() - toDate(eventTimestamp(b)).getTime());
        const undatedEvents = deduplicatedEvents
            .filter(event => !toDate(eventTimestamp(event)))
            .sort((a, b) => phaseRank(a) - phaseRank(b));

        const chronological = [...datedEvents];
        for (const event of undatedEvents) {
            const rank = phaseRank(event);
            // Insert before the first dated milestone that follows this
            // undated milestone in the canonical booking sequence.
            let insertAt = chronological.findIndex(existing => phaseRank(existing) > rank);
            if (insertAt < 0) {
                // If there is no later milestone, place it after the last
                // dated milestone of the same/earlier phase, not after a later
                // completion/closure event.
                insertAt = chronological.length;
            }
            chronological.splice(insertAt, 0, event);
        }

        // A new booking lifecycle begins only after a previously confirmed
        // booking is reset and a subsequent Draft quotation is created.
        // Pre-confirmation revisions therefore remain in the same cycle.
        const cycles = [];
        let currentCycle = null;
        let confirmedInCurrentCycle = false;
        let leadCreated = null;

        for (const event of chronological) {
            if (event.eventType === "lead_created") {
                if (!leadCreated) leadCreated = event;
                continue;
            }

            const resetText = `${event.eventType || ""} ${event.title || ""} ${event.details || ""}`.toLowerCase();
            const isConfirmedBookingReset = /quotation.{0,30}reopen|reopen.{0,30}quotation|status reset|reopened.{0,30}draft/.test(resetText);

            // The explicit Reopened – Status Reset record is the authoritative
            // boundary. Put that reset record at the head of the next cycle.
            if (isConfirmedBookingReset && confirmedInCurrentCycle) {
                currentCycle = null;
                confirmedInCurrentCycle = false;
            } else if (event.eventType === "quotation_created" && confirmedInCurrentCycle) {
                // Compatibility fallback for older records where the reset audit
                // record was not stored but a fresh Draft was recorded.
                currentCycle = null;
                confirmedInCurrentCycle = false;
            }

            if (!currentCycle) {
                currentCycle = {
                    id: `cycle-${cycles.length + 1}`,
                    title: `Booking Lifecycle ${cycles.length + 1}`,
                    events: []
                };
                cycles.push(currentCycle);
            }

            // Normalize the historical naming variants for display without
            // changing stored Firestore records.
            const normalizedEvent = event.eventType === "follow_up_status_changed"
                ? { ...event, eventType: "followup_status_changed" }
                : event;
            currentCycle.events.push(normalizedEvent);

            if (event.eventType === "quotation_confirmed") {
                confirmedInCurrentCycle = true;
            }
        }

        return {
            orderedEvents: chronological,
            lifecycleCycles: cycles,
            leadCreatedEvent: leadCreated,
            displayedEventCount: chronological.length
        };
    }, [events]);

    // FOLLOW-UP HISTORY is a separate audit view of every manual follow-up
    // status transition, including reversals such as Service Completed -> New.
    const followUpEvents = orderedEvents
        .filter(event =>
            (event.eventType === "followup_status_changed" || event.eventType === "follow_up_status_changed") ||
            (event.eventType === "service_completed" &&
                (event.previousValue != null || event.newValue != null))
        )
        .sort((a, b) => {
            // Follow-up history is an occurrence timeline: oldest first.
            // Keep undated historical entries after dated entries without
            // assigning them a fabricated timestamp.
            const aDate = toDate(eventTimestamp(a));
            const bDate = toDate(eventTimestamp(b));
            const aTime = aDate ? aDate.getTime() : Number.MAX_SAFE_INTEGER;
            const bTime = bDate ? bDate.getTime() : Number.MAX_SAFE_INTEGER;
            return aTime - bTime;
        });

    return (
        <>
        <section style={{ marginTop: 16, border: "1px solid rgba(151,224,222,.34)", borderRadius: 18, background: "transparent", boxShadow: "0 0 0 1px rgba(91,190,190,.07),0 8px 22px rgba(0,18,32,.10)", overflow: "hidden" }}>
            <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, padding: "15px 18px", backgroundColor: "transparent", backgroundImage: "linear-gradient(90deg, rgba(4,75,91,.76) 0%, rgba(5,64,80,.54) 24%, rgba(5,54,70,.25) 48%, rgba(5,45,61,.055) 70%, rgba(5,45,61,0) 88%)", borderBottom: "1px solid rgba(139,218,216,.10)", backdropFilter: "none", WebkitBackdropFilter: "none" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 13, minWidth: 0 }}>
                    <span aria-hidden="true" style={{ width: 40, height: 40, flex: "0 0 40px", display: "grid", placeItems: "center", borderRadius: "50%", color: "#8ee5d9", fontSize: 29, fontWeight: 800 }}>◴</span>
                    <div>
                        <div style={{ color: "#f0ffff", fontSize: 17, fontWeight: 900, letterSpacing: ".015em", lineHeight: 1.2 }}>STATUS &amp; FOLLOW-UP HISTORY</div>
                        <div style={{ marginTop: 5, color: "#b9dfe3", fontSize: 11 }}>Complete Lead lifecycle&nbsp; · &nbsp;{displayedEventCount} unique events</div>
                    </div>
                </div>
                <span style={{ flex: "0 0 auto", border: "1px solid rgba(132,235,220,.58)", borderRadius: 999, padding: "9px 15px", background: "linear-gradient(135deg,rgba(24,139,137,.48),rgba(8,72,88,.66))", color: "#effffd", boxShadow: "0 3px 12px rgba(0,25,38,.18),inset 0 1px 0 rgba(255,255,255,.18)", fontSize: 11, fontWeight: 950, letterSpacing: ".035em", whiteSpace: "nowrap" }}>{displayedEventCount} EVENTS</span>
            </header>

            <div style={{ padding: "12px 17px 15px" }}>
                {loading ? <div style={{ padding: 18, color: "#718397", fontSize: 12 }}>Loading lifecycle history…</div> :
                 loadError ? <div style={{ padding: 18, color: "#b42318", fontSize: 12 }}>{loadError}</div> :
                 orderedEvents.length === 0 ? <div style={{ padding: 18, color: "#718397", fontSize: 12 }}>No verifiable lifecycle events were found for this Lead.</div> : (
                    <div style={{ display: "grid", gap: 16 }}>
                        {leadCreatedEvent && (() => {
                            const phase = PHASES.lead_created;
                            const tone = TONES[phase.tone];
                            return (
                                <div key={leadCreatedEvent.id || "lead-created"} className="orbitz-lifecycle-glass-row" style={{ display: "grid", gridTemplateColumns: "54px minmax(0,1fr)", alignItems: "center", gap: 14, minHeight: 76, padding: "11px 14px", borderRadius: 16, background: "linear-gradient(90deg,rgba(7,91,103,.58) 0%,rgba(7,72,87,.36) 32%,rgba(7,55,72,.13) 58%,rgba(7,42,58,.02) 82%,rgba(7,42,58,0) 100%)", border: "0", borderLeft: "3px solid rgba(91,220,201,.72)", boxShadow: "none" }}>
                                    <span style={{ width: 48, height: 48, borderRadius: "50%", display: "grid", placeItems: "center", color: "#fff", background: tone.icon, fontSize: 23, fontWeight: 900 }}>{phase.icon}</span>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ color: "#f1ffff", fontSize: 14, fontWeight: 900 }}>{phase.title}</div>
                                        <div style={{ color: "#c4e3e7", fontSize: 11, marginTop: 2 }}>{leadCreatedEvent.details || phase.description}</div>
                                        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "5px 12px", marginTop: 7, color: "#e4f5f6", fontSize: 10.5, fontWeight: 800 }}>
                                            <span>{formatDate(eventTimestamp(leadCreatedEvent))}{toDate(eventTimestamp(leadCreatedEvent)) ? `, ${formatTime(eventTimestamp(leadCreatedEvent))}` : " · Timestamp unavailable"}</span>
                                            <span style={{ color: "rgba(173,221,221,.65)" }}>•</span>
                                            <span style={{ color: "#7fe0d5" }}>{leadCreatedEvent.actorName || "Staff member"}</span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}
                        <div aria-label="Booking lifecycle journeys" style={{ display: "grid", gap: 15, width: "100%", minWidth: 0, padding: "2px 0 8px" }}>
                            {lifecycleCycles.map((cycle, cycleIndex) => (
                                <section key={cycle.id} style={{ width: "100%", minWidth: 0, padding: "9px 0 14px", borderBottom: cycleIndex < lifecycleCycles.length - 1 ? "1px solid rgba(111,207,204,.34)" : "0" }}>
                                    <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "2px 4px 10px" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                                            <span style={{ minWidth: 30, height: 30, padding: "0 8px", display: "grid", placeItems: "center", borderRadius: 10, background: "linear-gradient(145deg,rgba(38,174,164,.42),rgba(9,91,107,.62))", border: "1px solid rgba(125,235,220,.56)", color: "#f0fffc", fontSize: 12, fontWeight: 950, boxShadow: "0 3px 10px rgba(0,20,32,.18)" }}>{cycleIndex + 1}</span>
                                            <strong style={{ color: "#f0ffff", fontSize: 13, letterSpacing: ".025em" }}>{cycle.title}</strong>
                                        </div>
                                        <span style={{ color: "#e8fffc", background: "rgba(18,112,119,.38)", border: "1px solid rgba(130,224,215,.48)", borderRadius: 999, padding: "6px 11px", fontSize: 9.5, fontWeight: 950, letterSpacing: ".045em", boxShadow: "inset 0 1px 0 rgba(255,255,255,.10)" }}>{cycle.events.length} EVENTS</span>
                                    </header>
                                    <div style={{ display: "flex", alignItems: "stretch", gap: 0, width: "100%", minWidth: 0, overflowX: "auto", overflowY: "hidden", padding: "3px 2px 10px", scrollbarWidth: "thin" }}>
                                        {cycle.events.map((event, index) => {
                                            const phase = PHASES[event.eventType] || PHASES.followup_status_changed;
                                            const tone = TONES[phase.tone];
                                            const title = event.title || phase.title;
                                            const detail = event.details || phase.description;
                                            return (
                                                <React.Fragment key={event.id || `${event.eventType}-${index}`}>
                                                    <article className="orbitz-lifecycle-glass-row" style={{ flex: "0 0 226px", width: 226, minWidth: 0, alignSelf: "stretch", padding: "12px 13px", borderRadius: 12, background: "linear-gradient(145deg,rgba(7,35,51,.88),rgba(8,43,58,.82))", border: "1px solid rgba(160,219,222,.22)", borderTop: `3px solid ${tone.icon}`, boxShadow: "0 7px 18px rgba(0,18,32,.20),inset 0 1px 0 rgba(255,255,255,.07)", backdropFilter: "blur(5px)", WebkitBackdropFilter: "blur(5px)" }}>
                                                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                                                            <span style={{ width: 29, height: 29, flex: "0 0 29px", borderRadius: "50%", display: "grid", placeItems: "center", color: "#fff", background: tone.icon, fontSize: 15, fontWeight: 900 }}>{phase.icon}</span>
                                                            <span style={{ color: "#f0fcfc", fontSize: 11.5, fontWeight: 900, lineHeight: 1.25 }}>{title}</span>
                                                        </div>
                                                        <div style={{ color: "#c4e0e4", fontSize: 10, lineHeight: 1.4, minHeight: 42 }}>{detail}</div>
                                                        {event.quotationNo && <div style={{ marginTop: 5, color: "#9fcbd2", fontSize: 9 }}>Quotation: {event.quotationNo}</div>}
                                                        <div style={{ marginTop: 9, color: "#e4f5f6", fontSize: 10, fontWeight: 800 }}>
                                                            {formatDate(eventTimestamp(event))}{toDate(eventTimestamp(event)) ? `, ${formatTime(eventTimestamp(event))}` : ""}
                                                        </div>
                                                        <div style={{ marginTop: 3, color: "#7fe0d5", fontSize: 10, fontWeight: 800 }}>{event.actorName || "Staff member"}</div>
                                                        <span style={{ display: "inline-block", marginTop: 7, borderRadius: 999, padding: "4px 8px", background: tone.badgeBg, color: tone.badgeColor, fontSize: 8.5, fontWeight: 900 }}>{phase.badge}</span>
                                                    </article>
                                                    {index < cycle.events.length - 1 && (
                                                        <div aria-hidden="true" style={{ flex: "0 0 50px", width: 50, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                                                            <div style={{ width: 32, height: 26, flex: "0 0 32px", borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", background: "linear-gradient(145deg,rgba(7,25,42,.96),rgba(17,35,54,.94))", border: "1px solid rgba(190,92,121,.42)", boxShadow: "0 3px 9px rgba(0,10,24,.28),inset 0 1px 0 rgba(255,255,255,.09)" }}>
                                                                <span style={{ width: 15, height: 2, background: "linear-gradient(90deg,#9F1239,#F04470)", boxShadow: "0 0 5px rgba(240,68,112,.42)" }} />
                                                                <span style={{ position: "absolute", right: 8, width: 7, height: 7, borderTop: "2px solid #F04470", borderRight: "2px solid #F04470", transform: "rotate(45deg)", filter: "drop-shadow(0 0 2px rgba(240,68,112,.55))" }} />
                                                            </div>
                                                        </div>
                                                    )}
                                                </React.Fragment>
                                            );
                                        })}
                                    </div>
                                </section>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        
        <div className="orbitz-followup-history-subsection" style={{ marginTop: 18, padding: "14px 14px 13px", border: "1px solid rgba(183,164,244,.28)", borderLeft: "3px solid rgba(174,145,244,.78)", borderRadius: 14, background: "linear-gradient(105deg,rgba(46,35,91,.34),rgba(35,31,75,.18) 58%,rgba(28,29,62,.055))", boxShadow: "0 5px 16px rgba(0,18,32,.08)" }}>
            <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "2px 1px 10px" }}>
                <div>
                    <div style={{ color: "#f0ffff", fontSize: 13, fontWeight: 950, letterSpacing: ".04em" }}>FOLLOW-UP HISTORY</div>
                    <div style={{ marginTop: 4, color: "#c6e5e8", fontSize: 10.5 }}>Every manual follow-up status change, including reversals</div>
                </div>
                <span style={{ borderRadius: 999, padding: "7px 12px", background: "linear-gradient(135deg,rgba(117,91,190,.58),rgba(48,42,104,.78))", border: "1px solid rgba(205,188,255,.56)", color: "#f6f1ff", boxShadow: "0 3px 10px rgba(0,20,32,.18)", fontSize: 10.5, fontWeight: 950, letterSpacing: ".035em", whiteSpace: "nowrap" }}>{followUpEvents.length} CHANGES</span>
            </header>
            <div style={{ padding: "3px 0 4px" }}>
                {loading ? <div style={{ padding: 10, color: "#d4c9f4", fontSize: 12 }}>Loading follow-up history…</div> :
                 loadError ? <div style={{ padding: 10, color: "#ffc5bd", fontSize: 12 }}>{loadError}</div> :
                 followUpEvents.length === 0 ? <div style={{ padding: 10, color: "#d4c9f4", fontSize: 11 }}>No follow-up status changes have been recorded yet.</div> : (
                    <div style={{ display: "flex", alignItems: "stretch", gap: 0, width: "100%", minWidth: 0, overflowX: "auto", overflowY: "hidden", padding: "3px 2px 10px", scrollbarWidth: "thin" }}>
                        {followUpEvents.map((event, index) => {
                            const previous = String(event.previousValue || "New");
                            const next = String(event.newValue || (event.eventType === "service_completed" ? "Service Completed" : "Updated"));
                            const reverted = ["New", "Follow-up"].includes(next) && !["New", "Follow-up"].includes(previous);
                            return (
                                <React.Fragment key={`followup-${event.id || index}`}>
                                    <article className="orbitz-followup-history-row" style={{ flex: "0 0 224px", width: 224, minWidth: 0, alignSelf: "stretch", padding: "13px 13px 12px", borderRadius: 12, background: reverted ? "linear-gradient(145deg,rgba(91,65,111,.92),rgba(54,42,79,.88))" : "linear-gradient(145deg,rgba(54,45,101,.91),rgba(35,38,78,.87))", border: "1px solid rgba(198,180,246,.30)", borderTop: `3px solid ${reverted ? "rgba(239,185,113,.95)" : "rgba(178,151,246,.92)"}`, boxShadow: "0 7px 17px rgba(0,12,28,.20),inset 0 1px 0 rgba(255,255,255,.09)", backdropFilter: "blur(5px)", WebkitBackdropFilter: "blur(5px)" }}>
                                        <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                                            <span style={{ width: 25, height: 25, flex: "0 0 25px", display: "grid", placeItems: "center", borderRadius: "50%", background: reverted ? "rgba(193,129,63,.34)" : "rgba(153,127,224,.38)", border: "1px solid rgba(224,211,255,.35)", color: "#fff5ff", fontSize: 10, fontWeight: 950 }}>{index + 1}</span>
                                            <div style={{ color: "#fbf8ff", fontSize: 11.5, fontWeight: 900, lineHeight: 1.35 }}>{previous} <span style={{ color: reverted ? "#f2c18c" : "#c8b5ff", padding: "0 3px" }}>→</span> {next}</div>
                                        </div>
                                        <div style={{ marginTop: 9, color: "#ded5f5", fontSize: 10, lineHeight: 1.35 }}>{reverted ? "Status reverted" : "Status changed"}</div>
                                        <div style={{ marginTop: 7, color: "#b9f0e5", fontSize: 10, fontWeight: 800 }}>{event.actorName || event.actorEmail || "Staff member"}</div>
                                        <div style={{ marginTop: 9, paddingTop: 8, borderTop: "1px solid rgba(213,200,248,.17)", color: "#f1eaff", fontSize: 10.5, fontWeight: 850 }}>{formatDate(eventTimestamp(event))}{toDate(eventTimestamp(event)) ? `, ${formatTime(eventTimestamp(event))}` : " · Timestamp unavailable"}</div>
                                    </article>
                                    {index < followUpEvents.length - 1 && (
                                        <div aria-hidden="true" style={{ flex: "0 0 28px", width: 28, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                                            <span style={{ width: 20, height: 2, background: "linear-gradient(90deg,rgba(180,155,245,.48),rgba(204,187,255,.86))" }} />
                                            <span style={{ position: "absolute", right: 3, width: 7, height: 7, borderTop: "2px solid #d0bdff", borderRight: "2px solid #d0bdff", transform: "rotate(45deg)" }} />
                                        </div>
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                 )}
            </div>
        </div>
        </section>
        </>
    );
}
