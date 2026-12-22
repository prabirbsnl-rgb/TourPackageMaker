import OrbitzSelect from "../components/OrbitzSelect.jsx";
import React, { useEffect, useMemo, useState } from "react";
import { getAllLeads } from "../utils/leadStorage";
import "../styles/leadAnalytics.css";

function dateValue(value) {
  if (!value) return null;
  if (typeof value.toDate === "function") return value.toDate();
  if (value instanceof Date) return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
function localISO(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function isWebsiteLead(lead) {
  const origin = String(lead?.createdFrom || "").toLowerCase();
  return origin.includes("website") || Boolean(lead?.enquiryId);
}
function monthLabel(date) {
  return date.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}
function formatDateDMY(value) {
  const date = value instanceof Date ? value : dateValue(value);
  if (!date) return "—";
  return `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
}
function formatStoredDate(value) {
  if (!value) return "";
  const raw = String(value);
  if (/^\d{2}-\d{2}-\d{4}$/.test(raw)) return raw;
  return formatDateDMY(value); 
}
function addDays(date, count) { const d = new Date(date); d.setDate(d.getDate() + count); return d; }
function startOfDay(date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate()); }
function startOfMonth(date) { return new Date(date.getFullYear(), date.getMonth(), 1); }
function shiftMonth(date, delta) { return new Date(date.getFullYear(), date.getMonth() + delta, 1); }
function sameDay(a, b) { return a && b && localISO(a) === localISO(b); }

function RangeCalendar({ fromDate, toDate, onApply, onClose }) {
  const today = startOfDay(new Date());
  const [preset, setPreset] = useState("custom");
  const [draftFrom, setDraftFrom] = useState(fromDate);
  const [draftTo, setDraftTo] = useState(toDate);
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(new Date(`${fromDate}T00:00:00`)));
  const [choosingEnd, setChoosingEnd] = useState(false);
  const presets = [
    ["Today", 0], ["Yesterday", 1], ["Last 7 days", 7], ["Last 14 days", 14],
    ["Last 30 days", 30], ["This month", "month"], ["Custom", "custom"]
  ];
  const choosePreset = (name, value) => {
    setPreset(name);
    if (value === "custom") return;
    let start, end;
    if (value === 0) start = end = today;
    else if (value === 1) start = end = addDays(today, -1);
    else if (value === "month") { start = startOfMonth(today); end = today; }
    else { end = today; start = addDays(today, -(value - 1)); }
    setDraftFrom(localISO(start)); setDraftTo(localISO(end)); setChoosingEnd(false);
    setVisibleMonth(startOfMonth(start));
  };
  const selectDate = (date) => {
    const iso = localISO(date);
    setPreset("custom");
    if (!draftFrom || (draftFrom && draftTo && !choosingEnd)) {
      setDraftFrom(iso); setDraftTo(""); setChoosingEnd(true); return;
    }
    if (iso < draftFrom) { setDraftFrom(iso); setDraftTo(""); setChoosingEnd(true); }
    else { setDraftTo(iso); setChoosingEnd(false); }
  };
  const monthGrid = (month) => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const cells = Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) => {
      const day = i - offset + 1;
      return day > 0 && day <= days ? new Date(month.getFullYear(), month.getMonth(), day) : null;
    });
    return <div className="oa-calendar-month" key={month.toISOString()}>
      <div className="oa-calendar-month-title">{month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</div>
      <div className="oa-calendar-week">{["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d => <span key={d}>{d}</span>)}</div>
      <div className="oa-calendar-days">{cells.map((date, i) => {
        const iso = date && localISO(date);
        const selected = iso && (iso === draftFrom || iso === draftTo);
        const between = iso && draftFrom && draftTo && iso > draftFrom && iso < draftTo;
        return <button type="button" key={i} disabled={!date || date > today} className={`${selected ? "selected" : ""} ${between ? "between" : ""}`} onClick={() => date && selectDate(date)}>{date ? date.getDate() : ""}</button>;
      })}</div>
    </div>;
  };
  const secondMonth = shiftMonth(visibleMonth, 1);
  return <div className="oa-calendar-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="oa-calendar-popover" role="dialog" aria-modal="true" aria-label="Select reporting date range">
      <aside className="oa-calendar-presets">{presets.map(([name, value]) => <button type="button" key={name} className={preset === name ? "active" : ""} onClick={() => choosePreset(name, value)}><span className="oa-radio">{preset === name ? "●" : ""}</span>{name}</button>)}</aside>
      <div className="oa-calendar-main">
        <div className="oa-calendar-nav"><button type="button" aria-label="Previous month" onClick={() => setVisibleMonth(shiftMonth(visibleMonth, -1))}>‹</button><span>{visibleMonth.toLocaleDateString("en-IN",{month:"long",year:"numeric"})}</span><span>{secondMonth.toLocaleDateString("en-IN",{month:"long",year:"numeric"})}</span><button type="button" aria-label="Next month" onClick={() => setVisibleMonth(shiftMonth(visibleMonth, 1))}>›</button></div>
        <div className="oa-calendar-months">{monthGrid(visibleMonth)}{monthGrid(secondMonth)}</div>
        <div className="oa-calendar-bottom"><div><strong>{draftFrom ? formatDateDMY(draftFrom) : "Start date"} – {draftTo ? formatDateDMY(draftTo) : "End date"}</strong><small>Dates are shown in your local time</small></div><div className="oa-calendar-actions"><button type="button" onClick={onClose}>Cancel</button><button type="button" disabled={!draftFrom || !draftTo} onClick={() => { onApply(draftFrom, draftTo); onClose(); }}>Update</button></div></div>
      </div>
    </div>
  </div>;
}

function MetricComparisonChart({ current, previous, currentLabel, previousLabel }) {
  const items = [
    ["Total Leads", current.total, previous.total, "#159f83"],
    ["Website Enquiries", current.website, previous.website, "#27b9c4"],
    ["Staff Generated", current.staff, previous.staff, "#4387d8"],
    ["Converted Clients", current.converted, previous.converted, "#8666d8"],
    ["Confirmed Bookings", current.confirmed, previous.confirmed, "#e2a43b"],
    ["Service Completed", current.completed, previous.completed, "#e4778e"],
  ];
  const max = Math.max(1, ...items.flatMap(([, a, b]) => [a, b]));
  return <section className="orbitz-analytics-panel oa-metric-comparison">
    <div className="orbitz-analytics-panel-title oa-comparison-heading"><div><h2>Performance Comparison</h2><p>Compare all six lead performance indicators across the selected periods</p></div><span className="orbitz-analytics-chip">{current.total} current leads</span></div>
    <div className="oa-metric-legend"><span className="oa-current-period"><i className="current-key"/> <b>Current · {currentLabel}</b></span><span className="oa-previous-period"><i className="previous-key"/> <b>Comparison · {previousLabel}</b></span></div>
    <div className="oa-metric-chart" role="img" aria-label={items.map(([name,a,b]) => `${name}: current ${a}, comparison ${b}`).join(". ")}>
      {items.map(([label, a, b, color]) => <div className="oa-metric-group" key={label}>
        <div className="oa-metric-bars"><div className="oa-metric-bar-wrap"><b>{a}</b><i className="oa-metric-bar current" style={{height:`${a ? Math.max(5, a/max*100) : 0}%`, background:`linear-gradient(180deg, ${color}, ${color}bb)`}}/></div><div className="oa-metric-bar-wrap"><b>{b}</b><i className="oa-metric-bar previous" style={{height:`${b ? Math.max(5, b/max*100) : 0}%`}}/></div></div>
        <span>{label}</span>
      </div>)}
    </div>
    <div className="oa-metric-chart-scale"><span>Scale: 0–{max}</span><span>Values displayed above each column</span></div>
  </section>;
}

function LeadSourcePie3D({ current, previous, comparisonEnabled, currentLabel, previousLabel }) {
  const renderPie = (data, label, key) => {
    const websitePct = data.total ? data.website / data.total * 100 : 0;
    return <div className="oa-source-period" key={key}>
      <div className="oa-source-period-heading"><b>{label}</b><span>{data.total} records</span></div>
      <div className="oa-pie3d-layout">
        <div className="oa-pie3d-wrap">
          <div className="oa-pie3d-shadow"/>
          <div className="oa-pie3d" style={{"--website":`${websitePct}%`, background: data.total ? `conic-gradient(#29c6bf 0 ${websitePct}%,#159b70 ${websitePct}% 100%)` : "#dce7ec"}}><div className="oa-pie3d-hole"><strong>{data.total}</strong><small>Total Leads</small></div></div>
        </div>
        <div className="oa-pie3d-legend"><div><i className="website"/><span>Website Query</span><b>{data.website}</b><small>{data.total ? Math.round(websitePct) : 0}%</small></div><div><i className="staff"/><span>Staff Generated</span><b>{data.staff}</b><small>{data.total ? Math.round(100-websitePct) : 0}%</small></div></div>
      </div>
    </div>;
  };
  return <section className={`orbitz-analytics-panel oa-source-panel ${comparisonEnabled ? "is-comparing" : ""}`}>
    <div className="orbitz-analytics-panel-title"><div><h2>Lead Source Mix</h2><p className="oa-panel-subtitle">{comparisonEnabled ? "Compare lead origins across both selected periods" : "Origin of leads in the selected reporting period"}</p></div></div>
    <div className="oa-source-comparison-grid">
      {renderPie(current, comparisonEnabled ? `Current · ${currentLabel}` : currentLabel, "current")}
      {comparisonEnabled && renderPie(previous, `Comparison · ${previousLabel}`, "comparison")}
    </div>
  </section>;
}

export default function LeadAnalytics({ onBackToWorkspace, onOpenLeadManagement }) {
  const today = startOfDay(new Date());
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fromDate, setFromDate] = useState(() => localISO(startOfMonth(today)));
  const [toDate, setToDate] = useState(() => localISO(today));
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [comparisonEnabled, setComparisonEnabled] = useState(false);
  const [comparisonMode, setComparisonMode] = useState("previous");
  const [compareFrom, setCompareFrom] = useState("");
  const [compareTo, setCompareTo] = useState("");
  const [compareCalendarOpen, setCompareCalendarOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true); setError("");
        const records = await getAllLeads();
        if (active) setLeads(Array.isArray(records) ? records : []);
      } catch (err) {
        console.error("Lead Analytics load failed:", err);
        if (active) setError("Unable to load Lead records. Please check your portal connection and permissions.");
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  const currentStart = useMemo(() => new Date(`${fromDate}T00:00:00`), [fromDate]);
  const currentEnd = useMemo(() => addDays(new Date(`${toDate}T00:00:00`), 1), [toDate]);
  const duration = Math.max(1, Math.round((currentEnd.getTime() - currentStart.getTime()) / 86400000));
  const automaticCompareEnd = addDays(currentStart, -1);
  const automaticCompareStart = addDays(automaticCompareEnd, -(duration - 1));
  const effectiveCompareFrom = comparisonMode === "custom" && compareFrom ? compareFrom : localISO(automaticCompareStart);
  const effectiveCompareTo = comparisonMode === "custom" && compareTo ? compareTo : localISO(automaticCompareEnd);

  const report = useMemo(() => {
    const dated = leads.map(lead => ({ ...lead, _created: dateValue(lead.createdAt) })).filter(lead => lead._created);
    const start = new Date(`${fromDate}T00:00:00`);
    const end = addDays(new Date(`${toDate}T00:00:00`), 1);
    const summary = rows => ({
      total: rows.length,
      website: rows.filter(isWebsiteLead).length,
      staff: rows.filter(lead => !isWebsiteLead(lead)).length,
      converted: rows.filter(lead => Boolean(lead.clientId) || Boolean(lead.convertedToClient) || Boolean(lead.convertedAt)).length,
      confirmed: rows.filter(lead => lead.status === "Confirmed").length,
      completed: rows.filter(lead => ["Service Completed", "Tour Completed"].includes(lead.status)).length,
    });
    const inRange = (lead, a, b) => lead._created >= a && lead._created < b;
    const currentRows = dated.filter(lead => inRange(lead, start, end));
    let previousRows = [];
    let previousLabel = "Comparison not selected";
    if (comparisonEnabled && effectiveCompareFrom && effectiveCompareTo) {
      const previousStart = new Date(`${effectiveCompareFrom}T00:00:00`);
      const previousEnd = addDays(new Date(`${effectiveCompareTo}T00:00:00`), 1);
      previousRows = dated.filter(lead => inRange(lead, previousStart, previousEnd));
      previousLabel = `${formatDateDMY(previousStart)} – ${formatDateDMY(addDays(previousEnd,-1))}`;
    }
    return {
      current: summary(currentRows),
      previous: summary(previousRows),
      currentRows,
      currentLabel: `${formatDateDMY(start)} – ${formatDateDMY(addDays(end,-1))}`,
      previousLabel,
    };
  }, [leads, fromDate, toDate, comparisonEnabled, effectiveCompareFrom, effectiveCompareTo]);

  const percent = (a, b) => b === 0 ? (a ? "+100%" : "0%") : `${a >= b ? "+" : ""}${(((a - b) / b) * 100).toFixed(1)}%`;
  const metrics = [
    ["Total Leads", report.current.total, report.previous.total, "◉", "#159f83"],
    ["Website Enquiries", report.current.website, report.previous.website, "◎", "#27b9c4"],
    ["Staff Generated", report.current.staff, report.previous.staff, "↗", "#4387d8"],
    ["Converted Clients", report.current.converted, report.previous.converted, "♙", "#8666d8"],
    ["Confirmed Bookings", report.current.confirmed, report.previous.confirmed, "▦", "#e2a43b"],
    ["Service Completed", report.current.completed, report.previous.completed, "✓", "#e4778e"],
  ];

  const downloadCsv = () => {
    const headers = ["Lead ID", "Created Date", "Client Name", "Mobile", "Email", "Destination", "Lead Source", "Assigned Staff", "Follow-up Status", "Follow-up Date", "Client Conversion"];
    const rows = report.currentRows.map(lead => [lead.leadId || lead.id, formatDateDMY(lead._created), lead.name, lead.mobile, lead.email, lead.destination, isWebsiteLead(lead) ? "Website Query" : "Staff Generated", lead.assignedTo, lead.status, lead.nextFollowUp ? formatStoredDate(lead.nextFollowUp) : "", lead.clientId ? "Converted to Client" : "Not Converted"]);
    const csv = [headers, ...rows].map(row => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a"); link.href = url; link.download = `Orbitz_Lead_Report_${fromDate}_to_${toDate}.csv`; link.click(); URL.revokeObjectURL(url);
  };

  const applyRange = (from, to) => {
    setFromDate(from); setToDate(to);
    if (comparisonMode === "custom") { setCompareFrom(""); setCompareTo(""); }
  };
  const dateSummary = `${formatDateDMY(fromDate)} – ${formatDateDMY(toDate)}`;

  return <div className="orbitz-analytics-page">
    <header className="orbitz-analytics-top">
      <div className="orbitz-analytics-brandline">
        <div><div className="orbitz-analytics-brand">ORBITZ ANALYTICS</div><div className="orbitz-analytics-eyebrow">LEAD INTELLIGENCE & PERFORMANCE</div></div>
        <div className="orbitz-analytics-mark" aria-hidden="true"><svg viewBox="0 0 64 64"><path d="M8 49V36h8v13M23 49V25h8v24M38 49V14h8v35M53 49V7h4v42" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round"/><path d="m8 27 15-9 11 5L54 5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
      </div>
      <div className="oa-hero-layout">
        <div className="oa-hero-copy"><h1>Business Performance Overview</h1><p>Lead generation · Conversion · Growth insights</p></div>
        <div className="oa-hero-visual" aria-label="Lead activity visualization">
          <div className="oa-hero-visual-head"><span>LEAD ACTIVITY</span><b>LIVE PORTAL DATA</b></div>
          <div className="oa-hero-spark">{[report.current.total,report.current.website,report.current.staff,report.current.converted,report.current.confirmed,report.current.completed].map((value,i)=><i key={i} style={{height:`${Math.max(8, value / Math.max(1,report.current.total) * 100)}%`}}/>)}</div>
          <div className="oa-hero-visual-foot"><span>GENERATE</span><span>TRACK</span><span>GROW</span></div>
        </div>
      </div>
      <div className="orbitz-analytics-subline"><span>LIVE PORTAL DATA</span>{comparisonEnabled ? <div className="oa-live-periods"><b>Current · {dateSummary}</b><i>Comparison · {report.previousLabel}</i></div> : <span>Selected reporting period · {dateSummary}</span>}</div>
    </header>
    <div className="orbitz-analytics-content">
      <div className="orbitz-analytics-toolbar">
        <div><button className="orbitz-analytics-back" onClick={onBackToWorkspace}>← Dashboard</button><button className="orbitz-analytics-back" onClick={onOpenLeadManagement}>Lead Management ↗</button></div>
        <div className="orbitz-analytics-filters">
          <button className="oa-date-range-button" type="button" onClick={() => setCalendarOpen(true)}><span>{dateSummary}</span><b>▦</b></button>
          <label className="oa-compare-toggle"><input type="checkbox" checked={comparisonEnabled} onChange={e => setComparisonEnabled(e.target.checked)}/><span className="oa-toggle-track"/><strong>Compare periods</strong></label>
        </div>
      </div>
      {comparisonEnabled && <div className="oa-comparison-controls">
        <span>Compare selected period with</span>
        <OrbitzSelect value={comparisonMode} onChange={e => setComparisonMode(e.target.value)}><option value="previous">Previous equivalent period</option><option value="custom">Custom comparison period</option></OrbitzSelect>
        {comparisonMode === "custom" && <button className="oa-date-range-button" type="button" onClick={() => setCompareCalendarOpen(true)}><span>{compareFrom && compareTo ? `${formatDateDMY(compareFrom)} – ${formatDateDMY(compareTo)}` : "Select comparison dates"}</span><b>▦</b></button>}
      </div>}
      {error && <div className="orbitz-analytics-error">{error}</div>}
      {loading ? <div className="orbitz-analytics-loading">Loading cloud Lead records…</div> : <>
        <div className="orbitz-analytics-kpis">{metrics.map(([label,value,previous,icon,color]) => <div className="orbitz-analytics-kpi" key={label} style={{"--metric-accent":color}}><div className="orbitz-analytics-kpi-head"><span>{label}</span><span className="orbitz-analytics-kpi-icon">{icon}</span></div><strong>{value}</strong>{comparisonEnabled && <div className="oa-kpi-comparison"><div className="oa-kpi-period-values"><span><small>Current · {report.currentLabel}</small><b>{value}</b></span><span><small>Comparison · {report.previousLabel}</small><b>{previous}</b></span></div><small className={value >= previous ? "oa-up" : "oa-down"}>{percent(value,previous)} <span>vs comparison period</span></small></div>}</div>)}</div>
        <div className="orbitz-analytics-panels">
          {comparisonEnabled ? <MetricComparisonChart current={report.current} previous={report.previous} currentLabel={report.currentLabel} previousLabel={report.previousLabel}/> : <section className="orbitz-analytics-panel oa-period-summary"><div className="orbitz-analytics-panel-title"><div><h2>Lead Generation Summary</h2><p>Leads generated during the selected reporting period</p></div><span className="orbitz-analytics-chip">{report.current.total} leads</span></div><div className="oa-summary-total"><strong>{report.current.total}</strong><span>Total leads generated</span></div><div className="oa-summary-breakdown"><div><i className="website"/><span>Website Query</span><b>{report.current.website}</b></div><div><i className="staff"/><span>Staff Generated</span><b>{report.current.staff}</b></div></div></section>}
          <LeadSourcePie3D current={report.current} previous={report.previous} comparisonEnabled={comparisonEnabled} currentLabel={report.currentLabel} previousLabel={report.previousLabel}/>
        </div>
        <section className="orbitz-analytics-panel orbitz-analytics-register"><div className="orbitz-analytics-panel-title"><div><h2>Lead Register</h2><p>{report.currentRows.length} records · {dateSummary}</p></div><button className="orbitz-analytics-export" onClick={downloadCsv}>↓ Download CSV</button></div><div className="orbitz-analytics-table-wrap"><table className="oa-lead-table"><colgroup><col className="oa-col-id"/><col className="oa-col-date"/><col className="oa-col-client"/><col className="oa-col-destination"/><col className="oa-col-source"/><col className="oa-col-status"/></colgroup><thead><tr><th>Lead ID</th><th>Created Date</th><th>Client</th><th>Destination</th><th>Lead Source</th><th>Status</th></tr></thead><tbody>{report.currentRows.slice().sort((a,b)=>b._created-a._created).map(lead=><tr key={lead.id || lead.leadId}><td className="oa-cell-id">{lead.leadId || lead.id}</td><td className="oa-cell-date">{formatDateDMY(lead._created)}</td><td className="oa-cell-client">{lead.name || "—"}</td><td className="oa-cell-destination">{lead.destination || "—"}</td><td><span className={`orbitz-analytics-source-tag ${isWebsiteLead(lead) ? "website" : "staff"}`}>{isWebsiteLead(lead) ? "Website Query" : "Staff Generated"}</span></td><td><span className={`oa-status-tag ${String(lead.status || "New").toLowerCase().replace(/\s+/g,"-")}`}>{lead.status === "Tour Completed" ? "Service Completed" : (lead.status || "New")}</span></td></tr>)}</tbody></table>{report.currentRows.length === 0 && <div className="orbitz-analytics-empty">No Leads were generated in this reporting period.</div>}</div></section>
      </>}
      <div className="orbitz-analytics-footer">ORBITZ HOLIDAYS · Anywhere, Anytime, Around the World</div>
    </div>
    {calendarOpen && <RangeCalendar fromDate={fromDate} toDate={toDate} onApply={applyRange} onClose={() => setCalendarOpen(false)}/>}
    {compareCalendarOpen && <RangeCalendar fromDate={compareFrom || localISO(automaticCompareStart)} toDate={compareTo || localISO(automaticCompareEnd)} onApply={(from,to)=>{setCompareFrom(from);setCompareTo(to);}} onClose={() => setCompareCalendarOpen(false)}/>}
  </div>;
}
