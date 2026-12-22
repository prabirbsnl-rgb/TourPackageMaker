import { useEffect, useMemo, useState } from "react";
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

    const { orderedEvents, mainPhaseEvents } = useMemo(() => {
        const phaseOrder = {
            lead_created: 0,
            quotation_created: 1,
            quotation_sent: 2,
            quotation_confirmed: 3,
            converted_to_client: 4,
            service_completed: 5,
            followup_status_changed: 6,
            followup_date_changed: 7
        };
        const byPhase = [...events].sort((a, b) => {
            const phaseDiff = (phaseOrder[a.eventType] ?? 99) - (phaseOrder[b.eventType] ?? 99);
            if (phaseDiff !== 0) return phaseDiff;
            const aDate = toDate(eventTimestamp(a))?.getTime() ?? -1;
            const bDate = toDate(eventTimestamp(b))?.getTime() ?? -1;
            return aDate - bDate;
        });
        const canonical = [
            "lead_created", "quotation_created", "quotation_sent",
            "quotation_confirmed", "converted_to_client", "service_completed"
        ];
        const latestByPhase = canonical.map(type => {
            const matches = byPhase.filter(event => event.eventType === type);
            if (!matches.length) return null;
            // A real action event with a timestamp outranks an older null-timestamp
            // backfill placeholder; among real occurrences, use the latest timestamp.
            return matches.reduce((best, candidate) => {
                const bestTime = toDate(eventTimestamp(best))?.getTime() ?? -1;
                const candidateTime = toDate(eventTimestamp(candidate))?.getTime() ?? -1;
                if (candidateTime > bestTime) return candidate;
                if (candidateTime === bestTime && candidate.isHistoricalBackfill && !best.isHistoricalBackfill) return best;
                return best;
            });
        }).filter(Boolean);
        return { orderedEvents: byPhase, mainPhaseEvents: latestByPhase };
    }, [events]);
    // The six canonical lifecycle milestones are represented once each. Historical
    // backfill placeholders must not appear beside the real action record in the
    // expanded view; keep non-canonical audit events intact.
    const canonicalPhaseTypes = new Set([
        "lead_created", "quotation_created", "quotation_sent",
        "quotation_confirmed", "converted_to_client", "service_completed"
    ]);
    const visibleEvents = expanded
        ? orderedEvents.filter(event => {
            if (!canonicalPhaseTypes.has(event.eventType)) return true;
            return mainPhaseEvents.includes(event);
        })
        : mainPhaseEvents;
    // FOLLOW-UP HISTORY is a separate audit view of every manual follow-up
    // status transition, including reversals such as Service Completed -> New.
    const followUpEvents = events
        .filter(event =>
            event.eventType === "followup_status_changed" ||
            (event.eventType === "service_completed" &&
                (event.previousValue != null || event.newValue != null))
        )
        .sort((a, b) => {
            const aTime = toDate(eventTimestamp(a))?.getTime() ?? 0;
            const bTime = toDate(eventTimestamp(b))?.getTime() ?? 0;
            return bTime - aTime;
        });

    return (
        <>
        <section className="orbitz-lifecycle-glass-card" style={{ marginTop: 16, border: "1px solid #cfe1e9", borderRadius: 15, background: "rgba(5, 29, 43, 0.24)", boxShadow: "0 8px 24px rgba(0,18,32,.12)", overflow: "hidden" }}>
            <header className="orbitz-lifecycle-glass-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, padding: "15px 18px", background: "linear-gradient(100deg,#e6f8f5 0%,#e2f6f3 55%,#d7f4ed 100%)", borderBottom: "1px solid #d8eee8" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 13, minWidth: 0 }}>
                    <span aria-hidden="true" style={{ width: 40, height: 40, flex: "0 0 40px", display: "grid", placeItems: "center", borderRadius: "50%", color: "#087449", fontSize: 29, fontWeight: 800 }}>◴</span>
                    <div>
                        <div style={{ color: "#10284b", fontSize: 17, fontWeight: 900, letterSpacing: ".015em", lineHeight: 1.2 }}>STATUS &amp; FOLLOW-UP HISTORY</div>
                        <div style={{ marginTop: 5, color: "#24496a", fontSize: 11 }}>Complete Lead lifecycle&nbsp; · &nbsp;{events.length} recorded {events.length === 1 ? "event" : "events"}</div>
                    </div>
                </div>
                <span style={{ flex: "0 0 auto", border: "1px solid #a5e7c2", borderRadius: 999, padding: "8px 13px", background: "linear-gradient(180deg,#e4fbe9,#c9f5d4)", color: "#08713d", fontSize: 11, fontWeight: 900, whiteSpace: "nowrap" }}>{events.length} EVENTS</span>
            </header>

            <div style={{ padding: "12px 17px 15px" }}>
                {loading ? <div style={{ padding: 18, color: "#718397", fontSize: 12 }}>Loading lifecycle history…</div> :
                 loadError ? <div style={{ padding: 18, color: "#b42318", fontSize: 12 }}>{loadError}</div> :
                 orderedEvents.length === 0 ? <div style={{ padding: 18, color: "#718397", fontSize: 12 }}>No verifiable lifecycle events were found for this Lead.</div> : (
                    <div style={{ display: "grid", gap: 9 }}>
                        {visibleEvents.map((event, index) => {
                            const phase = PHASES[event.eventType] || PHASES.followup_status_changed;
                            const tone = TONES[phase.tone];
                            const title = phase.title;
                            const detail = event.details || phase.description;
                            const isLast = index === visibleEvents.length - 1;
                            return (
                                <div className="orbitz-lifecycle-glass-row" key={event.id || `${event.eventType}-${index}`} style={{ position: "relative", display: "grid", gridTemplateColumns: "54px minmax(260px,1.45fr) minmax(220px,.85fr) auto", alignItems: "center", columnGap: 14, minHeight: 82, padding: "10px 14px", borderRadius: 19, background: tone.row, textAlign: "left" }}>
                                    <div style={{ position: "relative", height: "100%", minHeight: 56, display: "flex", justifyContent: "center", alignItems: "center" }}>
                                        <span style={{ width: 48, height: 48, borderRadius: "50%", display: "grid", placeItems: "center", color: "#fff", background: `linear-gradient(145deg,${tone.icon},${tone.icon}dd)`, boxShadow: `0 3px 8px ${tone.icon}44`, fontSize: 24, fontWeight: 900 }}>{phase.icon}</span>
                                        {!isLast && <span aria-hidden="true" style={{ position: "absolute", top: "calc(50% + 25px)", left: "50%", transform: "translateX(-50%)", color: "#16843d", fontSize: 23, fontWeight: 900, lineHeight: 1, zIndex: 1 }}>↓</span>}
                                    </div>
                                    <div style={{ minWidth: 0, padding: "2px 0" }}>
                                        <div style={{ color: "#101f49", fontSize: 15, fontWeight: 900, lineHeight: 1.25 }}>{title}</div>
                                        <div style={{ marginTop: 4, color: "#263e5d", fontSize: 11.5, lineHeight: 1.4 }}>{detail}</div>
                                        {event.quotationNo && <div style={{ marginTop: 3, color: "#60768b", fontSize: 10 }}>Quotation: {event.quotationNo}</div>}
                                    </div>
                                    <div style={{ minWidth: 0, borderLeft: "2px solid #b5d7df", paddingLeft: 14, color: "#12233d", display: "grid", gap: 5 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 800 }}><span style={{ color: "#087b83", fontSize: 15 }}>▦</span><span>{formatDate(eventTimestamp(event))}{toDate(eventTimestamp(event)) ? `, ${formatTime(eventTimestamp(event))}` : ""}</span></div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#263e5d", fontSize: 11 }}><span style={{ color: "#28556a", fontSize: 15 }}>♙</span><span>{event.actorName || "Staff member"}</span></div>
                                    </div>
                                    <span style={{ justifySelf: "end", borderRadius: 999, padding: "9px 13px", minWidth: 78, textAlign: "center", background: tone.badgeBg, color: tone.badgeColor, fontSize: 10, fontWeight: 900, whiteSpace: "nowrap" }}>{phase.badge}</span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
            {!loading && orderedEvents.length > mainPhaseEvents.length && <div style={{ padding: "0 18px 13px", textAlign: "right" }}><button type="button" onClick={() => setExpanded(value => !value)} style={{ border: "1px solid #c8dce6", background: "#f5fafb", color: "#24516e", borderRadius: 8, padding: "7px 12px", fontSize: 11, fontWeight: 800, cursor: "pointer" }}>{expanded ? "Show First 6 Phases" : "View Full History"}</button></div>}
        
        <div className="orbitz-followup-history-subsection" style={{ marginTop: 14, paddingTop: 13, borderTop: "1px solid rgba(157,222,224,.22)" }}>
            <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "3px 2px 10px" }}>
                <div>
                    <div style={{ color: "#e8fbfc", fontSize: 13, fontWeight: 900, letterSpacing: ".035em" }}>FOLLOW-UP HISTORY</div>
                    <div style={{ marginTop: 3, color: "#b5d6dc", fontSize: 10.5 }}>Every manual follow-up status change, including reversals</div>
                </div>
                <span style={{ borderRadius: 999, padding: "6px 10px", background: "rgba(26,133,132,.22)", border: "1px solid rgba(132,220,211,.28)", color: "#c7f6ed", fontSize: 10, fontWeight: 900, whiteSpace: "nowrap" }}>{followUpEvents.length} CHANGES</span>
            </header>
            <div style={{ padding: "2px 0 3px" }}>
                {loading ? <div style={{ padding: 10, color: "#b5d6dc", fontSize: 12 }}>Loading follow-up history…</div> :
                 loadError ? <div style={{ padding: 10, color: "#ffc5bd", fontSize: 12 }}>{loadError}</div> :
                 followUpEvents.length === 0 ? <div style={{ padding: 10, color: "#c1d8dc", fontSize: 11 }}>No follow-up status changes have been recorded yet.</div> : (
                    <div style={{ display: "grid", gap: 7 }}>
                        {followUpEvents.map((event, index) => {
                            const previous = String(event.previousValue || "New");
                            const next = String(event.newValue || (event.eventType === "service_completed" ? "Service Completed" : "Updated"));
                            const reverted = ["New", "Follow-up"].includes(next) && !["New", "Follow-up"].includes(previous);
                            return (
                                <div key={`followup-${event.id || index}`} className="orbitz-followup-history-row" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(190px,auto)", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 10, background: reverted ? "rgba(145,91,34,.18)" : "rgba(128,190,199,.10)", border: `1px solid ${reverted ? "rgba(238,184,111,.32)" : "rgba(151,218,222,.20)"}` }}>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ color: "#f0fbfc", fontSize: 12, fontWeight: 850 }}>{previous} <span style={{ color: "#8fe1d5", padding: "0 5px" }}>→</span> {next}</div>
                                        <div style={{ marginTop: 3, color: "#c0dce0", fontSize: 10 }}>{reverted ? "Status reverted" : "Status changed"} · {event.actorName || "Staff member"}</div>
                                    </div>
                                    <div style={{ color: "#d8edf0", fontSize: 11, fontWeight: 750, textAlign: "right" }}>{formatDate(eventTimestamp(event))}{toDate(eventTimestamp(event)) ? `, ${formatTime(eventTimestamp(event))}` : " · Timestamp unavailable"}</div>
                                </div>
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
