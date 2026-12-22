import OrbitzSelect from "../OrbitzSelect.jsx";
import React, { useEffect, useMemo, useState } from "react";
import { auth } from "../../firebase";
import {
  createHotelSupplierReply,
  getHotelSupplierReplies,
  updateHotelSupplierReply,
  deleteHotelSupplierReply,
} from "../../utils/hotelSupplierReplyStorage";

const palette = {
  navy: "#17324D",
  teal: "#347C80",
  muted: "#64748B",
  line: "#E2E8F0",
  soft: "#F7FAFA",
  white: "#FFFFFF",
};

const blankRow = (kind) => {
  if (kind === "accommodation") return { property: "", roomCategory: "", rooms: "", occupancy: "", mealPlan: "", checkIn: "", checkOut: "", remarks: "" };
  if (kind === "rate") return { description: "", basis: "", quantity: "", amount: "", currency: "INR", tax: "", remarks: "" };
  if (kind === "transport") return { vehicleType: "", quantity: "", capacity: "", route: "", usage: "", rate: "", remarks: "" };
  return { activity: "", date: "", duration: "", inclusions: "", rate: "", remarks: "" };
};

const blankOffer = (index = 1) => ({
  id: `offer-${Date.now()}-${index}`,
  optionName: `Option ${index}`,
  accommodationRows: [],
  rateRows: [],
  transportRows: [],
  activityRows: [],
  activeSections: [],
  otherServices: [],
  inclusions: "",
  exclusions: "",
  quotedTotal: "",
  currency: "INR",
  quotedBasis: "",
  paymentTerms: "",
  cancellationTerms: "",
  amendmentTerms: "",
  validity: "",
  specialConditions: "",
  customFields: [],
});

const blankForm = () => ({
  replyDate: new Date().toISOString().slice(0, 10),
  contactPerson: "",
  contactDetails: "",
  replyReference: "",
  propertyName: "",
  offerOptions: [blankOffer(1)],
  selectedOfferId: "",
  finalSelectedAmount: "",
  finalSelectedCurrency: "INR",
  finalSelectedBasis: "",
  finalSelectedNote: "",
  finalSelectionDate: "",
  accommodationRows: [], rateRows: [], transportRows: [], activityRows: [],
  inclusions: "", exclusions: "", paymentTerms: "", cancellationTerms: "",
  amendmentTerms: "", rateValidity: "", blackoutDates: "", supplierRemarks: "",
  supplierQuotedTotal: "", supplierQuotedBasis: "", currency: "INR",
  isFinalSelected: false, customFields: [],
});
const cleanForm = (value = {}) => {
  const base = { ...blankForm(), ...(value || {}) };
  if (Array.isArray(value.offerOptions) && value.offerOptions.length) {
    return {
      ...base,
      offerOptions: value.offerOptions.map((option) => ({
        ...option,
        activeSections: Array.isArray(option.activeSections) ? option.activeSections : [
          ...(option.accommodationRows?.length ? ["accommodationRows"] : []),
          ...(option.transportRows?.length ? ["transportRows"] : []),
          ...(option.activityRows?.length ? ["activityRows"] : []),
          ...(option.rateRows?.length ? ["rateRows"] : []),
        ],
      })),
    };
  }
  const legacyOption = {
    ...blankOffer(1),
    optionName: value.propertyName || "Existing supplier offer",
    accommodationRows: value.accommodationRows || [],
    rateRows: value.rateRows || [],
    transportRows: value.transportRows || [],
    activityRows: value.activityRows || [],
    quotedTotal: value.supplierQuotedTotal || "",
    currency: value.currency || "INR",
    quotedBasis: value.supplierQuotedBasis || "",
    inclusions: value.inclusions || "",
    exclusions: value.exclusions || "",
    paymentTerms: value.paymentTerms || "",
    cancellationTerms: value.cancellationTerms || "",
    amendmentTerms: value.amendmentTerms || "",
    validity: value.rateValidity || "",
    specialConditions: [value.blackoutDates, value.supplierRemarks].filter(Boolean).join("\n"),
  };
  return {
    ...base,
    offerOptions: [legacyOption],
    selectedOfferId: value.isFinalSelected ? legacyOption.id : "",
    finalSelectedAmount: value.finalSelectedAmount || "",
    finalSelectedCurrency: value.currency || "INR",
    finalSelectedBasis: value.finalSelectedBasis || "",
    finalSelectedNote: value.finalSelectedNote || "",
  };
};
const hasValue = (value) => value !== "" && value !== null && value !== undefined && (!Array.isArray(value) || value.length > 0);

function formatDate(value) {
  if (!value) return "";
  const text = String(value).trim();
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return `${iso[3]}-${iso[2]}-${iso[1]}`;
  const dmy = text.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (dmy) return text;
  return text;
}

function dateValue(value) {
  if (!value) return "";
  const text = String(value).trim();
  const dmy = text.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  return text;
}

function dateInputValue(value) {
  const formatted = formatDate(value);
  return formatted;
}

function optionLabel(option, index) {
  return option?.optionName?.trim() || `Option ${index + 1}`;
}

function optionAmount(option) {
  if (!hasValue(option?.quotedTotal)) return "";
  return `${option.currency || "INR"} ${option.quotedTotal}`;
}

function downloadRecord(record) {
  const data = record.details || {};
  const lines = [
    "ORBITZ HOLIDAYS",
    "SUPPLIER REPLY & SETTLED QUERY",
    `Supplier: ${record.supplierName || ""}`,
    `Supplier ID: ${record.supplierId || ""}`,
    `Reply Date: ${formatDate(data.replyDate) || ""}`,
    `Recorded By: ${record.createdBy || ""}`,
    "",
  ];
  const labels = {
    contactPerson: "Contact Person", contactDetails: "Contact Details", replyReference: "Supplier Reply Reference",
    propertyName: "Property Name", inclusions: "Inclusions", exclusions: "Exclusions",
    paymentTerms: "Payment Terms", cancellationTerms: "Cancellation Terms", amendmentTerms: "Amendment Terms",
    rateValidity: "Rate Validity", blackoutDates: "Blackout Dates", supplierRemarks: "Supplier Remarks",
    supplierQuotedTotal: "Supplier Quoted Total", supplierQuotedBasis: "Supplier Quoted Basis",
    finalSelectedAmount: "Orbitz Final Selected Amount", finalSelectedBasis: "Final Selected Basis",
    finalSelectedNote: "Final Selected Offer Note",
  };
  Object.entries(labels).forEach(([key, label]) => {
    if (hasValue(data[key])) lines.push(`${label}: ${data[key]}`);
  });
  (data.offerOptions || []).forEach((option, index) => {
    lines.push("", `OFFER OPTION ${index + 1}: ${optionLabel(option, index)}`, `Quoted total: ${optionAmount(option) || ""}`, `Quoted basis: ${option.quotedBasis || ""}`);
    [["accommodationRows","ACCOMMODATION"],["transportRows","TRANSPORT"],["activityRows","ACTIVITIES"],["rateRows","RATE / TAX BREAKDOWN"]].forEach(([key,title]) => {
      const rows = option[key] || []; if (!rows.length) return; lines.push(title);
      rows.forEach((row,i)=>{ lines.push(`Entry ${i+1}`); Object.entries(row).forEach(([field,value])=>{if(hasValue(value)) lines.push(`  ${field}: ${["checkIn","checkOut","date"].includes(field)?formatDate(value):value}`);}); });
    });
    [["otherServicesText","Other services"],["inclusions","Inclusions"],["exclusions","Exclusions"],["paymentTerms","Payment terms"],["cancellationTerms","Cancellation terms"],["amendmentTerms","Amendment terms"],["validity","Offer validity"],["specialConditions","Special conditions"]].forEach(([key,label])=>{if(hasValue(option[key])) lines.push(`${label}: ${option[key]}`);});
  });
  if (data.selectedOfferId) {
    const selected=(data.offerOptions||[]).find(o=>o.id===data.selectedOfferId);
    lines.push("", `CUSTOMER SELECTED OPTION: ${selected ? optionLabel(selected,(data.offerOptions||[]).indexOf(selected)) : data.selectedOfferId}`);
    if(hasValue(data.finalSelectedAmount)) lines.push(`Final agreed amount: ${data.finalSelectedCurrency||"INR"} ${data.finalSelectedAmount}`);
    if(hasValue(data.finalSelectedBasis)) lines.push(`Final agreed basis: ${data.finalSelectedBasis}`);
    if(hasValue(data.finalSelectionDate)) lines.push(`Selection date: ${formatDate(data.finalSelectionDate)}`);
    if(hasValue(data.finalSelectedNote)) lines.push(`Final agreed terms: ${data.finalSelectedNote}`);
  }
  ["accommodationRows", "rateRows", "transportRows", "activityRows"].forEach((key) => {
    const rows = data[key] || [];
    if (!rows.length) return;
    lines.push("", key.replace("Rows", "").toUpperCase());
    rows.forEach((row, index) => {
      lines.push(`Entry ${index + 1}`);
      Object.entries(row).forEach(([field, value]) => { if (hasValue(value)) lines.push(`  ${field}: ${["checkIn","checkOut","date"].includes(field) ? formatDate(value) : value}`); });
    });
  });
  if (data.customFields?.length) {
    lines.push("", "ADDITIONAL INFORMATION");
    data.customFields.forEach((field) => { if (hasValue(field.label) || hasValue(field.value)) lines.push(`${field.label || "Custom field"}: ${field.value || ""}`); });
  }
  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `Orbitz_Supplier_Reply_${record.queryId || "record"}_${record.id || ""}.txt`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function Field({ label, value, onChange, type = "text", placeholder = "" }) {
  const isDate = type === "date";
  return <label style={{ display: "grid", gap: 5, minWidth: 0, color: "#526174", fontSize: 10, fontWeight: 800, letterSpacing: ".2px", textAlign: "left" }}>
    {label.toUpperCase()}
    <input type="text" inputMode={isDate ? "numeric" : undefined} value={isDate ? dateInputValue(value) : (value ?? "")} onChange={(event) => onChange(event.target.value)} placeholder={placeholder || (isDate ? "DD-MM-YYYY" : "")}
      style={{ width: "100%", boxSizing: "border-box", minHeight: 36, padding: "8px 10px", border: "1px solid #D8E0E7", borderRadius: 6, background: "#FFFFFF", color: "#243B53", fontSize: 12, fontWeight: 550 }} />
  </label>;
}

function Area({ label, value, onChange, rows = 3 }) {
  return <label style={{ display: "grid", gap: 5, minWidth: 0, color: "#526174", fontSize: 10, fontWeight: 800, letterSpacing: ".2px" }}>
    {label.toUpperCase()}
    <textarea rows={rows} value={value ?? ""} onChange={(event) => onChange(event.target.value)}
      style={{ width: "100%", boxSizing: "border-box", padding: "9px 10px", border: "1px solid #D8E0E7", borderRadius: 6, background: "#FFFFFF", color: "#243B53", fontSize: 12, fontWeight: 550, resize: "vertical" }} />
  </label>;
}

function Group({ title, children, defaultOpen = false }) {
  return <details open={defaultOpen} style={{ border: `1px solid ${palette.line}`, borderBottom: "3px solid #B8D9D9", borderLeft: "3px solid #347C80", borderRadius: 8, padding: "0 13px 12px", marginBottom: 13, background: "linear-gradient(180deg,#FFFFFF 0%,#FCFEFE 100%)", boxShadow: "0 2px 7px rgba(23,50,77,.045)", textAlign: "left" }}>
    <summary style={{ cursor: "pointer", listStyle: "none", color: palette.navy, fontSize: 11, fontWeight: 900, letterSpacing: ".25px", padding: "13px 2px 11px", textAlign: "left", display: "flex", alignItems: "center", gap: 9 }}>
      <span aria-hidden="true" style={{ width: 3, height: 16, borderRadius: 3, background: palette.teal, flex: "0 0 auto" }} />
      <span style={{ textAlign: "left" }}>{title}</span>
    </summary>
    <div style={{ padding: "8px 2px 2px", display: "grid", gap: 13, textAlign: "left" }}>{children}</div>
  </details>;
}

function RepeatRows({ title, rows, kind, onChange }) {
  const columns = {
    accommodation: [["property", "Property"], ["roomCategory", "Room category"], ["rooms", "Rooms"], ["occupancy", "Occupancy"], ["mealPlan", "Meal plan"], ["checkIn", "Check-in"], ["checkOut", "Check-out"], ["remarks", "Remarks"]],
    rate: [["description", "Rate item"], ["basis", "Rate basis"], ["quantity", "Quantity"], ["amount", "Amount"], ["currency", "Currency"], ["tax", "Tax"], ["remarks", "Remarks"]],
    transport: [["vehicleType", "Vehicle type"], ["quantity", "Vehicles"], ["capacity", "Capacity"], ["route", "Route / transfers"], ["usage", "Usage / hours"], ["rate", "Rate"], ["remarks", "Remarks"]],
    activity: [["activity", "Activity"], ["date", "Date"], ["duration", "Duration"], ["inclusions", "Inclusions"], ["rate", "Rate"], ["remarks", "Remarks"]],
  }[kind];
  return <div style={{ display: "grid", gap: 9 }}>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
      <div style={{ color: "#43566B", fontSize: 10, fontWeight: 900 }}>{title}</div>
      <button type="button" onClick={() => onChange([...(rows || []), blankRow(kind)])} style={{ border: "1px solid #D5E0E7", borderRadius: 6, padding: "6px 9px", background: "#FFFFFF", color: "#347C80", fontSize: 10, fontWeight: 850, cursor: "pointer" }}>+ ADD ROW</button>
    </div>
    {(rows || []).map((row, index) => <div key={`${kind}-${index}`} style={{ padding: 10, border: "1px solid #E3E9EE", borderRadius: 7, background: "#FBFCFD", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,170px),1fr))", gap: 9 }}>
      {columns.map(([key, label]) => <Field key={key} label={label} value={row[key]} onChange={(value) => onChange(rows.map((item, i) => i === index ? { ...item, [key]: value } : item))} type={["checkIn", "checkOut", "date"].includes(key) ? "date" : "text"} />)}
      <div style={{ display: "flex", justifyContent: "flex-end", gridColumn: "1 / -1" }}>
        <button type="button" onClick={() => onChange(rows.filter((_, i) => i !== index))} style={{ border: 0, background: "transparent", color: "#8A5B58", fontSize: 10, fontWeight: 800, cursor: "pointer" }}>REMOVE ROW</button>
      </div>
    </div>)}
    {!rows?.length && <div style={{ color: "#8794A2", fontSize: 11 }}>No entries added. Add rows only when relevant to this supplier reply.</div>}
  </div>;
}

function OfferOptionEditor({ option, index, onChange, onRemove, canRemove }) {
  const update = (key, value) => onChange({ ...option, [key]: value });
  const rows = (key, value) => update(key, value);
  const serviceRows = option.otherServices || [];
  return <div style={{ border: "1px solid #D8E4E8", borderRadius: 9, overflow: "hidden", background: "#FFFFFF", boxShadow: "0 2px 8px rgba(23,50,77,.035)" }}>
    <div style={{ padding: "10px 12px", background: "linear-gradient(100deg,#EAF5F5 0%,#F6FAFA 60%,#FFFFFF 100%)", borderBottom: "1px solid #DFE9EB", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
      <div style={{ color: palette.navy, fontSize: 11, fontWeight: 950, textAlign: "left" }}>OFFER OPTION {String(index + 1).padStart(2,"0")}</div>
      {canRemove && <button type="button" onClick={onRemove} style={removeButton}>DELETE OPTION</button>}
    </div>
    <div style={{ padding: 12, display: "grid", gap: 13 }}>
      <div style={gridStyle}>
        <Field label="Option / package name" value={option.optionName} onChange={v=>update("optionName",v)} placeholder="e.g. 3 Star Deluxe Package" />
        <Field label="Supplier quoted total" value={option.quotedTotal} onChange={v=>update("quotedTotal",v)} />
        <Field label="Currency" value={option.currency} onChange={v=>update("currency",v)} placeholder="INR / USD" />
        <Field label="Quoted rate basis" value={option.quotedBasis} onChange={v=>update("quotedBasis",v)} placeholder="Per person / room / vehicle / package" />
      </div>
      <div style={{display:"grid",gap:9,padding:11,border:"1px solid #DCE7EA",borderRadius:8,borderBottom:"3px solid #B8D9D9",background:"linear-gradient(110deg,#F8FBFC,#FFFFFF)"}}>
        <div style={{color:palette.navy,fontSize:10,fontWeight:900}}>SELECT RELEVANT SERVICE DETAILS</div>
        <details>
          <summary style={{cursor:"pointer",padding:"10px 12px",border:"1px solid #AFC9CD",borderRadius:7,background:"#F2F8F8",color:"#244E61",fontSize:11,fontWeight:850,display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}>
            <span>＋ {(option.activeSections||[]).length ? `${option.activeSections.length} service section(s) selected` : "Choose service sections to add"}</span>
            <span aria-hidden="true" style={{padding:"4px 7px",borderRadius:4,background:"#DDECEC",color:"#286D72",fontSize:12,fontWeight:950}}>▼</span>
          </summary>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:8,padding:11,marginTop:5,border:"1px solid #DCE5E9",borderRadius:7,background:"#FFFFFF",boxShadow:"0 5px 15px rgba(23,50,77,.08)"}}>
            {[["accommodationRows","Accommodation & room details"],["transportRows","Transport & transfers"],["activityRows","Activities & sightseeing"],["rateRows","Rate / tax breakdown"]].map(([key,label])=><label key={key} style={{display:"flex",alignItems:"center",gap:7,color:palette.navy,fontSize:10,fontWeight:750}}><input type="checkbox" checked={(option.activeSections||[]).includes(key)} onChange={e=>update("activeSections",e.target.checked?[...(option.activeSections||[]),key]:(option.activeSections||[]).filter(x=>x!==key))}/>{label}</label>)}
          </div>
        </details>
        {[["accommodationRows","ACCOMMODATION & ROOM DETAILS","accommodation"],["transportRows","TRANSPORT & TRANSFERS","transport"],["activityRows","ACTIVITIES & SIGHTSEEING","activity"],["rateRows","RATE / TAX BREAKDOWN","rate"]].filter(([key])=>(option.activeSections||[]).includes(key)).map(([key,title,kind])=><RepeatRows key={key} title={title} kind={kind} rows={option[key]||[]} onChange={v=>rows(key,v)} />)}
      </div>
      <div style={gridStyle}>
        <Area label="Other services included" value={option.otherServicesText || ""} onChange={v=>update("otherServicesText",v)} rows={2} />
        <Area label="Inclusions" value={option.inclusions} onChange={v=>update("inclusions",v)} rows={2} />
        <Area label="Exclusions" value={option.exclusions} onChange={v=>update("exclusions",v)} rows={2} />
      </div>
      <div style={gridStyle}>
        <Area label="Payment / advance terms" value={option.paymentTerms} onChange={v=>update("paymentTerms",v)} rows={2} />
        <Area label="Cancellation / refund terms" value={option.cancellationTerms} onChange={v=>update("cancellationTerms",v)} rows={2} />
        <Area label="Amendment terms" value={option.amendmentTerms} onChange={v=>update("amendmentTerms",v)} rows={2} />
      </div>
      <div style={gridStyle}>
        <Field label="Offer validity" value={option.validity} onChange={v=>update("validity",v)} placeholder="Valid until / period" />
        <Area label="Special conditions / remarks" value={option.specialConditions} onChange={v=>update("specialConditions",v)} rows={2} />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button type="button" onClick={()=>update("customFields",[...(option.customFields||[]),{label:"",value:""}])} style={secondaryButton}>+ ADD OPTION-SPECIFIC DETAIL</button>
      </div>
      {(option.customFields||[]).map((field,i)=><div key={i} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,2fr) auto",gap:8,alignItems:"end"}}><Field label="Detail name" value={field.label} onChange={v=>update("customFields",option.customFields.map((x,j)=>j===i?{...x,label:v}:x))}/><Field label="Detail" value={field.value} onChange={v=>update("customFields",option.customFields.map((x,j)=>j===i?{...x,value:v}:x))}/><button type="button" onClick={()=>update("customFields",option.customFields.filter((_,j)=>j!==i))} style={removeButton}>REMOVE</button></div>)}
    </div>
  </div>;
}

export default function SupplierReplyWorkspace({ queryRecord, isAdmin = false, replyCount, onReplyCountChange }) {
  const [open, setOpen] = useState(false);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");

  const supplier = queryRecord?.supplierSnapshots?.[0] || {};
  const queryId = queryRecord?.id || "";
  const supplierName = supplier.companyName || supplier.supplierName || "Supplier";
  const supplierId = supplier.supplierId || supplier.supplierDocId || "";

  const refresh = async () => {
    if (!queryId) return;
    setLoading(true);
    setError("");
    try {
      const result = await getHotelSupplierReplies(queryId);
      setRecords(result);
      onReplyCountChange?.(result.length);
    } catch (loadError) {
      console.error("Unable to load supplier reply records:", loadError);
      setError("Unable to load supplier reply records. Please check Firestore access.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (open) refresh(); }, [open, queryId]);

  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const startAdd = () => { setEditing(null); setViewing(null); setFormOpen(true); setForm(blankForm()); setError(""); };
  const startEdit = (record) => { setEditing(record); setViewing(null); setFormOpen(true); setForm(cleanForm(record.details)); setError(""); };

  const removeRecord = async (record) => {
    const ok = window.confirm("Permanently delete this supplier reply record? This cannot be undone.");
    if (!ok) return;
    setDeletingId(record.id);
    setError("");
    try {
      await deleteHotelSupplierReply(record.id);
      await refresh();
    } catch (deleteError) {
      console.error("Unable to delete supplier reply:", deleteError);
      setError("Unable to delete this record. Firestore currently permits permanent deletion for Admin users only.");
    } finally {
      setDeletingId("");
    }
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const payload = {
        queryId,
        queryType: queryRecord.queryType || "",
        supplierDocId: supplier.supplierDocId || supplier.id || "",
        supplierId,
        supplierName,
        details: { ...form, isFinalSelected: !!form.selectedOfferId || !!form.isFinalSelected },
        ...(editing ? {} : { createdBy: auth.currentUser?.displayName || auth.currentUser?.email || auth.currentUser?.uid || "Unknown user" }),
      };
      if (editing?.id) await updateHotelSupplierReply(editing.id, payload);
      else await createHotelSupplierReply(payload);
      await refresh();
      setEditing(null);
      setFormOpen(false);
      setForm(blankForm());
    } catch (saveError) {
      console.error("Unable to save supplier reply:", saveError);
      setError("Unable to save this reply. Please check Firestore permissions and try again.");
    } finally {
      setSaving(false);
    }
  };

  const recordSummary = useMemo(() => records.reduce((result, record) => {
    if (record.details?.isFinalSelected || record.details?.selectedOfferId) result.final += 1;
    return result;
  }, { final: 0 }), [records]);

  const overlay = (children, z = 1500) => <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) { setEditing(null); setViewing(null); } }}
    style={{ position: "fixed", inset: 0, zIndex: z, display: "flex", alignItems: "center", justifyContent: "center", padding: "2vh 2vw", background: "rgba(15,23,42,.58)", backdropFilter: "blur(3px)" }}>
    {children}
  </div>;

  return <>
    <section style={{
      marginTop: 0,
      padding: "11px 13px",
      border: "1px solid #D7E8EA",
      borderRadius: 9,
      background: "linear-gradient(90deg, #DDF3F3 0%, #EAF8F8 38%, #F7FCFC 72%, #FFFFFF 100%)",
      display: "flex",
      flexDirection: "column",
      alignItems: "stretch",
      gap: 7,
      textAlign: "left",
      boxShadow: "inset 0 1px 0 rgba(255,255,255,.85)",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0, textAlign: "left" }}>
        <svg aria-hidden="true" viewBox="0 0 32 32" width="23" height="23" style={{ flex: "0 0 auto", display: "block" }}>
          <path d="M16 3.2C8.9 3.2 3.2 8 3.2 14c0 3.1 1.5 5.9 4 7.8l-.9 5.1 5.2-2.7c1.4.4 2.9.7 4.5.7 7.1 0 12.8-4.8 12.8-10.8S23.1 3.2 16 3.2Z" fill="#176F73" />
          <circle cx="10.3" cy="14.1" r="1.65" fill="#FFFFFF" />
          <circle cx="16" cy="14.1" r="1.65" fill="#FFFFFF" />
          <circle cx="21.7" cy="14.1" r="1.65" fill="#FFFFFF" />
        </svg>
        <span aria-hidden="true" style={{ width: 3, height: 20, borderRadius: 3, background: "#27868A", flex: "0 0 auto" }} />
        <div style={{ color: palette.navy, fontSize: 10, fontWeight: 950, lineHeight: 1.25, letterSpacing: ".12px", textAlign: "left" }}>SUPPLIER REPLY &amp; SETTLED QUERY</div>
      </div>
      <div style={{ color: "#31566B", fontSize: 12, fontWeight: 650, lineHeight: 1.4, textAlign: "left", paddingLeft: 32 }}>
        Record supplier responses and the final offer selected by Orbitz Holidays.
      </div>
      <div style={{ display: "flex", justifyContent: "flex-start", alignItems: "center", paddingLeft: 32 }}>
        <button type="button" onClick={() => setOpen(true)} style={{ border: "1px solid #176F73", borderRadius: 6, padding: "7px 11px", color: "#FFFFFF", background: "linear-gradient(180deg,#27878A 0%,#176F73 100%)", boxShadow: "0 1px 2px rgba(23,111,115,.16)", fontSize: 9, fontWeight: 950, whiteSpace: "nowrap", cursor: "pointer" }}>
          {(Number.isFinite(replyCount) ? replyCount : records.length) > 0 ? `OPEN REPLY RECORDS · ${Number.isFinite(replyCount) ? replyCount : records.length}` : "ADD SUPPLIER REPLY"} <span aria-hidden="true">›</span>
        </button>
      </div>
    </section>

    {open && overlay(<section role="dialog" aria-modal="true" aria-label="Supplier Reply and Settled Query" style={{ width: "min(1120px,96vw)", height: "min(90vh,900px)", display: "flex", flexDirection: "column", overflow: "hidden", borderRadius: 12, background: "#FFFFFF", border: "1px solid #DCE5E8", boxShadow: "0 22px 70px rgba(15,35,50,.24)" }}>
      <header style={{ padding: "16px 20px", borderBottom: "1px solid #E3E9EC", background: "linear-gradient(105deg,#F8FBFB,#FFFFFF)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ color: palette.navy, fontSize: 14, fontWeight: 950, letterSpacing: ".25px", textAlign: "left" }}>📨 SUPPLIER REPLY & SETTLED QUERY</div>
          <div style={{ marginTop: 4, color: palette.muted, fontSize: 10, textAlign: "left" }}>{supplierName}</div>
        </div>
        <button type="button" onClick={() => { setOpen(false); setEditing(null); setViewing(null); setFormOpen(false); }} aria-label="Close" style={{ border: "1px solid #D8E1E6", borderRadius: 6, padding: "7px 10px", color: "#526174", background: "#FFFFFF", cursor: "pointer" }}>✕</button>
      </header>

      <div style={{ padding: 18, overflowY: "auto", flex: 1, background: "#FFFFFF" }}>
        {error && <div role="alert" style={{ marginBottom: 12, padding: 10, border: "1px solid #E8D5D2", borderRadius: 6, background: "#FBF6F5", color: "#8C514B", fontSize: 11 }}>{error}</div>}

        {formOpen || viewing ? <section style={{ maxWidth: 1020, margin: "0 auto", textAlign: "left" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 15 }}>
            <div>
              <div style={{ color: palette.navy, fontSize: 13, fontWeight: 900, textAlign: "left" }}>{viewing ? "📩 VIEW SUPPLIER REPLY" : editing?.id ? "✏️ EDIT SUPPLIER REPLY" : "✉️ ADD SUPPLIER REPLY"}</div>
              <div style={{ color: palette.muted, fontSize: 10, marginTop: 3, textAlign: "left" }}>All commercial and reply fields are optional. Enter only the information received.</div>
            </div>
            <button type="button" onClick={() => { setEditing(null); setViewing(null); setFormOpen(false); setError(""); }} style={{ border: "1px solid #2D6E72", borderRadius: 6, padding: "8px 12px", color: "#FFFFFF", background: "linear-gradient(105deg,#347C80 0%,#285F69 100%)", boxShadow: "0 2px 5px rgba(38,96,105,.18)", fontSize: 10, fontWeight: 900, cursor: "pointer" }}>↩ BACK TO RECORDS</button>
          </div>

          {viewing ? <div style={{ display: "grid", gap: 13, textAlign: "left" }}>
            {(() => {
              const d = viewing.details || {};
              const selected = (d.offerOptions || []).find(option => option.id === d.selectedOfferId);
              const summaryFields = [
                ["Reply date", formatDate(d.replyDate)], ["Contact person", d.contactPerson], ["Contact details", d.contactDetails],
                ["Supplier reply reference", d.replyReference], ["Property / service provider", d.propertyName],
                ["Recorded by", viewing.createdBy],
              ].filter(([,value])=>hasValue(value));
              const valueCard = (label,value) => hasValue(value) ? <div key={label} style={{display:"inline-flex",alignItems:"baseline",gap:6,flexWrap:"wrap",maxWidth:"100%",padding:"7px 9px",border:"1px solid #E1E9EC",borderRadius:6,background:"linear-gradient(110deg,#F5F8FA,#FBFDFD)",minWidth:0}}><span style={{color:palette.muted,fontSize:9,fontWeight:850}}>{label.toUpperCase()}:</span><span style={{color:palette.navy,fontSize:11,fontWeight:700,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{String(value)}</span></div> : null;
              return <>
                <div style={{padding:14,border:"1px solid #DCE6EA",borderRadius:9,background:"linear-gradient(110deg,#F5F9FA 0%,#FFFFFF 100%)"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}><div style={{color:palette.navy,fontSize:12,fontWeight:950}}>SUPPLIER REPLY DETAILS</div>{selected && <span style={{padding:"5px 8px",borderRadius:5,color:"#28634D",background:"#EEF7F1",border:"1px solid #D7E8DE",fontSize:9,fontWeight:900}}>CUSTOMER-SELECTED OFFER</span>}</div>
                  <div style={{marginTop:13,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(175px,1fr))",gap:13}}>{summaryFields.map(([label,value])=>valueCard(label,value))}</div>
                </div>
                {(d.offerOptions||[]).length>0 ? <div style={{display:"grid",gap:10}}><div style={{color:palette.navy,fontSize:12,fontWeight:950}}>🧾 SUPPLIER OFFER OPTIONS</div>
                  {(d.offerOptions||[]).map((option,index)=>{
                    const isSelected=option.id===d.selectedOfferId;
                    const groups=[ ["Accommodation & room details",option.accommodationRows], ["Transport & transfers",option.transportRows], ["Activities & sightseeing",option.activityRows], ["Rate / tax breakdown",option.rateRows] ].filter(([,rows])=>rows?.some(row=>Object.values(row||{}).some(hasValue)));
                    const optionFields=[["Quoted total",option.quotedTotal ? `${option.currency||"INR"} ${option.quotedTotal}` : ""],["Quoted basis",option.quotedBasis],["Other services",option.otherServicesText],["Inclusions",option.inclusions],["Exclusions",option.exclusions],["Payment terms",option.paymentTerms],["Cancellation terms",option.cancellationTerms],["Amendment terms",option.amendmentTerms],["Offer validity",option.validity],["Special conditions",option.specialConditions],...(option.customFields||[]).filter(f=>hasValue(f.label)||hasValue(f.value)).map((f,i)=>[f.label||`Additional detail ${i+1}`,f.value])].filter(([,v])=>hasValue(v));
                    return <div key={option.id||index} style={{border:`1px solid ${isSelected?"#9FC9B5":"#DCE5E9"}`,borderRadius:9,overflow:"hidden",background:isSelected?"#FCFEFD":"#FFFFFF"}}>
                      <div style={{padding:"10px 13px",background:isSelected?"linear-gradient(100deg,#EAF6EF,#FFFFFF)":"linear-gradient(100deg,#EFF6F7,#FFFFFF)",display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}><div style={{color:palette.navy,fontSize:11,fontWeight:950}}>{optionLabel(option,index)}</div><div style={{display:"flex",alignItems:"center",gap:10}}>{optionAmount(option)&&<strong style={{color:palette.navy,fontSize:12}}>{optionAmount(option)}</strong>}{isSelected&&<span style={{color:"#28634D",fontSize:9,fontWeight:950}}>CUSTOMER SELECTED</span>}</div></div>
                      <div style={{padding:12,display:"grid",gap:12,borderBottom:"3px solid #D4E5E7"}}>
                        {groups.map(([title,rows])=><div key={title}><div style={{color:palette.navy,fontSize:10,fontWeight:900,marginBottom:7}}>{title.toUpperCase()}</div><div style={{display:"grid",gap:7}}>{rows.map((row,i)=><div key={i} style={{padding:9,borderRadius:7,background:"#F8FAFB",display:"flex",flexWrap:"wrap",alignItems:"flex-start",gap:7,border:"1px solid #E8EEF0"}}>{Object.entries(row||{}).filter(([,v])=>hasValue(v)).map(([k,v])=>valueCard(k.replace(/([A-Z])/g," $1"),["checkIn","checkOut","date"].includes(k)?formatDate(v):v))}</div>)}</div></div>)}
                        {optionFields.length>0&&<div style={{display:"flex",flexWrap:"wrap",alignItems:"flex-start",gap:7}}>{optionFields.map(([label,value])=>valueCard(label,value))}</div>}
                      </div>
                    </div>;
                  })}
                </div> : <div style={{padding:12,border:"1px dashed #D8E1E6",borderRadius:8,color:palette.muted,fontSize:10}}>This is a legacy reply record. Its previously saved details are shown below where available.</div>}
                {selected && <div style={{padding:14,border:"1px solid #CFE2D7",borderRadius:9,background:"linear-gradient(105deg,#EFF8F2,#FFFFFF)"}}><div style={{color:"#28634D",fontSize:11,fontWeight:950}}>ORBITZ FINAL SELECTED OFFER</div><div style={{marginTop:8,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:12}}>{valueCard("Customer-selected option",optionLabel(selected,(d.offerOptions||[]).indexOf(selected)))}{valueCard("Original supplier quote",optionAmount(selected))}{valueCard("Final agreed amount",d.finalSelectedAmount?`${d.finalSelectedCurrency||selected.currency||"INR"} ${d.finalSelectedAmount}`:"")}{valueCard("Final agreed basis",d.finalSelectedBasis)}{valueCard("Selection date",formatDate(d.finalSelectionDate))}</div>{hasValue(d.finalSelectedNote)&&<div style={{marginTop:10}}>{valueCard("Final agreed changes / terms",d.finalSelectedNote)}</div>}</div>}
                {!(d.offerOptions||[]).length && <div style={{padding:13,border:"1px solid #E3E9ED",borderRadius:8,display:"grid",gap:10}}><div style={{color:palette.navy,fontSize:11,fontWeight:900}}>LEGACY REPLY DETAILS</div><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:11}}>{Object.entries(d).filter(([k,v])=>!(["accommodationRows","rateRows","transportRows","activityRows","customFields","isFinalSelected"].includes(k))&&hasValue(v)).map(([k,v])=>valueCard(k.replace(/([A-Z])/g," $1"),["replyDate","finalSelectionDate"].includes(k)?formatDate(v):v))}</div>{["accommodationRows","rateRows","transportRows","activityRows"].map(key=>(d[key]||[]).length>0&&<div key={key}><div style={{color:palette.navy,fontSize:10,fontWeight:900}}>{key.replace("Rows","").toUpperCase()}</div>{d[key].map((row,i)=><div key={i} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:8,padding:8,background:"#F7FAFB",marginTop:6}}>{Object.entries(row).filter(([,v])=>hasValue(v)).map(([k,v])=>valueCard(k.replace(/([A-Z])/g," $1"),["checkIn","checkOut","date"].includes(k)?formatDate(v):v))}</div>)}</div>)}</div>}
                {(d.customFields||[]).filter(f=>hasValue(f.label)||hasValue(f.value)).length>0&&<div style={{padding:12,border:"1px solid #E3E9ED",borderRadius:8}}><div style={{color:palette.navy,fontSize:10,fontWeight:900,marginBottom:8}}>ADDITIONAL INFORMATION</div><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:10}}>{d.customFields.filter(f=>hasValue(f.label)||hasValue(f.value)).map((f,i)=>valueCard(f.label||`Additional detail ${i+1}`,f.value))}</div></div>}
                <div style={{display:"flex",justifyContent:"flex-end",gap:8}}><button type="button" onClick={()=>downloadRecord(viewing)} style={{...primaryButton,background:"linear-gradient(105deg,#245A70 0%,#347C80 100%)",borderColor:"#245A70"}}>⇩ EXPORT RECORD</button><button type="button" onClick={()=>startEdit(viewing)} style={primaryButton}>EDIT RECORD</button></div>
              </>;
            })()}
          </div> : <>
            <Group title="01 · SUPPLIER RESPONSE & REFERENCE" defaultOpen>
              <div style={gridStyle}>
                <Field label="Reply date" type="date" value={form.replyDate} onChange={v=>updateForm("replyDate",v)} />
                <Field label="Contact person" value={form.contactPerson} onChange={v=>updateForm("contactPerson",v)} />
                <Field label="Contact details" value={form.contactDetails} onChange={v=>updateForm("contactDetails",v)} placeholder="Phone / email / WhatsApp" />
                <Field label="Supplier reply reference" value={form.replyReference} onChange={v=>updateForm("replyReference",v)} />
                <Field label="Property / service provider" value={form.propertyName} onChange={v=>updateForm("propertyName",v)} />
              </div>
            </Group>
            <Group title="02 · SUPPLIER OFFER OPTIONS & CUSTOMER SELECTION" defaultOpen>
              <div style={{ color: palette.muted, fontSize: 10, textAlign: "left" }}>Add each complete supplier package or service combination separately. Every option has its own services, pricing and terms.</div>
              {(form.offerOptions || []).map((option,index)=><OfferOptionEditor key={option.id || index} option={option} index={index}
                onChange={updated=>updateForm("offerOptions",form.offerOptions.map((item,i)=>i===index?updated:item))}
                onRemove={()=>{const removed=form.offerOptions[index];updateForm("offerOptions",form.offerOptions.filter((_,i)=>i!==index));if(form.selectedOfferId===removed?.id)updateForm("selectedOfferId","");}}
                canRemove={(form.offerOptions||[]).length>1} />)}
              <div style={{ display: "flex", justifyContent: "flex-start" }}>
                <button type="button" onClick={()=>updateForm("offerOptions",[...(form.offerOptions||[]),blankOffer((form.offerOptions||[]).length+1)])} style={primaryButton}>+ ADD ANOTHER OFFER OPTION</button>
              </div>
              <div style={{ padding: 13, borderRadius: 8, border: "1px solid #D7E8E1", background: "linear-gradient(105deg,#F0F8F4 0%,#FAFCFB 75%,#FFFFFF 100%)", display: "grid", gap: 10 }}>
                <div style={{ color: "#28634D", fontSize: 11, fontWeight: 950, textAlign: "left" }}>ORBITZ FINAL SELECTED OFFER</div>
                <div style={{ color: palette.muted, fontSize: 10, textAlign: "left" }}>Select the supplier option chosen by the customer. Record any final agreed changes separately without changing the original option quotation.</div>
                <label style={{ display: "grid", gap: 5, color: "#526174", fontSize: 10, fontWeight: 800, textAlign: "left" }}>CUSTOMER-SELECTED SUPPLIER OPTION
                  <OrbitzSelect value={form.selectedOfferId || ""} onChange={e=>updateForm("selectedOfferId",e.target.value)} style={{ minHeight: 36, padding: "8px 10px", border: "1px solid #D8E0E7", borderRadius: 6, background: "#FFFFFF", color: "#243B53", fontSize: 12 }}>
                    <option value="">Not selected yet</option>
                    {(form.offerOptions||[]).map((option,index)=><option key={option.id||index} value={option.id}>{optionLabel(option,index)}{option.quotedTotal ? ` · ${option.currency||"INR"} ${option.quotedTotal}` : ""}</option>)}
                  </OrbitzSelect>
                </label>
                <div style={gridStyle}>
                  <Field label="Final agreed amount (if revised)" value={form.finalSelectedAmount} onChange={v=>updateForm("finalSelectedAmount",v)} />
                  <Field label="Final agreed currency" value={form.finalSelectedCurrency} onChange={v=>updateForm("finalSelectedCurrency",v)} placeholder="INR / USD" />
                  <Field label="Final agreed basis" value={form.finalSelectedBasis} onChange={v=>updateForm("finalSelectedBasis",v)} placeholder="Per person / package etc." />
                  <Field label="Customer selection date" type="date" value={form.finalSelectionDate} onChange={v=>updateForm("finalSelectionDate",v)} />
                </div>
                <Area label="Final agreed changes / terms / remarks" value={form.finalSelectedNote} onChange={v=>updateForm("finalSelectedNote",v)} rows={2} />
              </div>
            </Group>
            <Group title="03 · ADDITIONAL INFORMATION / CUSTOM FIELDS">
              <div style={{ display: "flex", justifyContent: "flex-end" }}><button type="button" onClick={()=>updateForm("customFields",[...(form.customFields||[]),{label:"",value:""}])} style={secondaryButton}>+ ADD CUSTOM FIELD</button></div>
              {(form.customFields||[]).map((field,index)=><div key={index} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,2fr) auto",gap:8,alignItems:"end"}}><Field label="Field name" value={field.label} onChange={v=>updateForm("customFields",form.customFields.map((x,i)=>i===index?{...x,label:v}:x))}/><Field label="Value" value={field.value} onChange={v=>updateForm("customFields",form.customFields.map((x,i)=>i===index?{...x,value:v}:x))}/><button type="button" onClick={()=>updateForm("customFields",form.customFields.filter((_,i)=>i!==index))} style={removeButton}>REMOVE</button></div>)}
            </Group>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 9, paddingTop: 12, borderTop: "1px solid #E5EAED" }}>
              <button type="button" disabled={saving} onClick={()=>{setEditing(null);setFormOpen(false);setForm(blankForm());setError("");}} style={secondaryButton}>CANCEL</button>
              <button type="button" disabled={saving} onClick={save} style={{...primaryButton,opacity: saving ? 0.65 : 1}}>{saving ? "SAVING…" : editing?.id ? "SAVE CHANGES" : "SAVE REPLY RECORD"}</button>
            </div>
          </>}
        </section> : <>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
            <div><div style={{ color: palette.navy, fontSize: 12, fontWeight: 900 }}>📬 SAVED REPLY RECORDS</div><div style={{ color: palette.muted, fontSize: 11, fontWeight: 650, marginTop: 4 }}>{records.length} record{records.length === 1 ? "" : "s"} · {recordSummary.final} marked as final selected</div></div>
            <button type="button" onClick={startAdd} style={primaryButton}>+ ADD SUPPLIER REPLY</button>
          </div>
          {loading ? <div style={{ padding: 30, textAlign: "center", color: palette.muted, fontSize: 11 }}>Loading reply records…</div>
            : records.length ? <div style={{ display: "grid", gap: 9 }}>
              {records.map((record,index)=> {
                const d=record.details||{};
                const offerOptions=d.offerOptions||[];
                const selected=offerOptions.find(o=>o.id===d.selectedOfferId);
                const amount=selected ? (d.finalSelectedAmount ? `${d.finalSelectedCurrency||selected.currency||"INR"} ${d.finalSelectedAmount}` : optionAmount(selected)) : (d.finalSelectedAmount ? `${d.finalSelectedCurrency||"INR"} ${d.finalSelectedAmount}` : (d.supplierQuotedTotal ? `${d.currency||"INR"} ${d.supplierQuotedTotal}` : ""));
                return <article key={record.id} style={{ padding: "9px 12px", border: "1px solid #DCE6E9", borderLeft: "3px solid #347C80", borderBottom: "2px solid #C7DEDF", borderRadius: 8, background: "linear-gradient(105deg,#FFFFFF 0%,#FCFEFE 100%)", display: "grid", gap: 5 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
                      <span style={{ color: "#526B7C", fontSize: 11, fontWeight: 950 }}>✉ REPLY {String(index+1).padStart(2,"0")}</span>
                      <span style={{ color: palette.navy, fontSize: 11, fontWeight: 900 }}>{formatDate(d.replyDate) || "Date not entered"}</span>
                    </div>
                    {(d.isFinalSelected || d.selectedOfferId) && <span style={{ padding: "4px 7px", borderRadius: 4, color: "#39745D", background: "#F1F7F4", border: "1px solid #DCE9E1", fontSize: 9, fontWeight: 900 }}>CUSTOMER SELECTED OFFER</span>}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                    <div style={{ color: "#40566A", fontSize: 11, fontWeight: 750 }}>{"📍 "}{[queryRecord?.queryDraft?.city, queryRecord?.queryDraft?.stateProvince, queryRecord?.queryDraft?.country].filter(Boolean).join(", ") || "Destination not specified"} · {d.propertyName || supplierName}{d.contactPerson ? ` · ${d.contactPerson}` : ""}</div>
                    {amount && <div style={{ color: palette.navy, fontSize: 12, fontWeight: 900 }}>{amount}</div>}
                  </div>
                  {offerOptions.length>0 && <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap",padding:"5px 0 1px",borderTop:"1px solid #EDF2F3"}}>{offerOptions.map((option,i)=><React.Fragment key={option.id||i}>{i>0&&<span style={{color:"#A7B5BE",fontSize:12}}>|</span>}<span style={{color:"#40566A",fontSize:10,fontWeight:750}}>{optionLabel(option,i)}</span><span style={{color:palette.navy,fontSize:10,fontWeight:900}}>{optionAmount(option)||"Cost not entered"}</span></React.Fragment>)}</div>}
                  {selected && <div style={{color:"#28634D",fontSize:10,fontWeight:900,textAlign:"left",padding:"2px 0 1px",background:"#F1F8F4",border:"1px solid #DCECE2",borderRadius:5,display:"inline-block",width:"fit-content",paddingInline:8}}>✓ Customer selected: {optionLabel(selected,offerOptions.indexOf(selected))}{amount?` · ${amount}`:""}</div>}
                  {d.supplierRemarks && <div style={{ color: "#718092", fontSize: 10, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.supplierRemarks}</div>}
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 7, paddingTop: 4, borderTop: "1px solid #EDF0F2" }}>
                    <button type="button" onClick={()=>setViewing(record)} style={smallAction}>VIEW</button>
                    <button type="button" onClick={()=>startEdit(record)} style={smallAction}>EDIT</button>
                    <button type="button" onClick={()=>downloadRecord(record)} style={smallAction}>EXPORT</button>
                    {isAdmin && <button type="button" disabled={deletingId===record.id} onClick={()=>removeRecord(record)} style={deleteAction}>{deletingId===record.id?"DELETING…":"DELETE"}</button>}
                  </div>
                </article>;
              })}
            </div> : <div style={{ padding: "34px 18px", textAlign: "center", border: "1px dashed #D7E0E5", borderRadius: 8, background: "#FBFCFC" }}>
              <div style={{ color: palette.navy, fontSize: 12, fontWeight: 850 }}>No supplier reply records yet</div>
              <div style={{ color: palette.muted, fontSize: 10, marginTop: 5 }}>Use the Add Reply action above when the supplier responds. Enter only the details relevant to that reply.</div>
            </div>}
          </>}
      </div>
    </section>)}
  </>;
}

const gridStyle = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,210px),1fr))", gap: 10 };
const primaryButton = { border: "1px solid #2D6E72", borderRadius: 6, padding: "9px 13px", background: "#347C80", color: "#FFFFFF", fontSize: 10, fontWeight: 900, cursor: "pointer", whiteSpace: "nowrap" };
const secondaryButton = { border: "1px solid #D5E0E7", borderRadius: 6, padding: "8px 11px", background: "#FFFFFF", color: "#526174", fontSize: 10, fontWeight: 850, cursor: "pointer", whiteSpace: "nowrap" };
const smallAction = { border: "1px solid #DCE4E9", borderRadius: 5, padding: "5px 9px", background: "#FFFFFF", color: "#526879", fontSize: 9, fontWeight: 900, cursor: "pointer" };
const deleteAction = { border: "1px solid #E7D3D1", borderRadius: 5, padding: "5px 9px", background: "#FFF9F8", color: "#A34F48", fontSize: 9, fontWeight: 900, cursor: "pointer" };
const removeButton = { border: "1px solid #E6D9D7", borderRadius: 5, padding: "8px", background: "#FFFFFF", color: "#98645E", fontSize: 9, fontWeight: 850, cursor: "pointer" };
