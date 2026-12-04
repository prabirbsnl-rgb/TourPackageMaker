import React, { useState } from "react";
import OperationWorkspace from "./OperationWorkspace";
import "../styles/orbitzDashboard.css";

const groups = [
  { title: "LEADS & CLIENTS", items: [
    ["Lead Management", "users", "active", "onOpenLeadManagement"],
    ["Client Master", "contact", "active", "onOpenClientAgencyMaster"],
    ["Services Module", "briefcase", "active", "onOpenServicesModule"],
  ]},
  { title: "PROPOSALS", items: [["Proposal Library", "folder", "active", "onOpenProposalLibrary"]] },
  { title: "SUPPLIERS & HOTELS", items: [
    ["DMC / Supplier Master", "building", "active", "onOpenSupplierMaster"],
    ["Hotel Master & Supplier", "hotel", "active", "onOpenHotelMasterSupplier"],
  ]},
  { title: "SUPPLIER OPERATIONS", items: [["DMC Quotation Import / Extraction", "file", "soon"]] },
  { title: "QUOTATION & DOCUMENTS", items: [["Quotation Workspace", "quote", "active", "onOpenQuotation"]] },
  { title: "BOOKING & BILLING", items: [
    ["Confirmed Bookings", "calendar", "soon"], ["Proforma Invoices", "receipt", "soon"], ["Tax Invoices", "invoice", "soon"],
  ]},
  { title: "HISTORY", items: [["Hotel History", "history", "soon"], ["Supplier History", "history", "soon"], ["Client History", "history", "soon"]] },
];

const glyphs = { users: "♙", contact: "▤", briefcase: "▣", folder: "▱", building: "▥", hotel: "⌂", file: "▧", quote: "▤", calendar: "▦", receipt: "▤", invoice: "▧", history: "◷" };

export default function OrbitzDashboard(props) {
  const [expanded, setExpanded] = useState(() => Object.fromEntries(groups.map((g) => [g.title, true])));
  const [collapsed, setCollapsed] = useState(false);
  const handlers = {
    onOpenLeadManagement: props.onOpenLeadManagement,
    onOpenClientAgencyMaster: props.onOpenClientAgencyMaster,
    onOpenServicesModule: props.onOpenServicesModule,
    onOpenProposalLibrary: props.onOpenProposalLibrary,
    onOpenSupplierMaster: props.onOpenSupplierMaster,
    onOpenHotelMasterSupplier: props.onOpenHotelMasterSupplier,
    onOpenQuotation: props.onOpenQuotation,
  };

  return <div className={`orbitz-dashboard ${collapsed ? "is-collapsed" : ""}`}>
    <aside className="orbitz-sidebar">
      <div className="orbitz-brand">
        <img src="/orbitz-brand-logo.png" alt="Orbitz Holidays" />
      </div>
      <button
        className="orbitz-side-home active"
        type="button"
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-expanded={!collapsed}
        onClick={() => setCollapsed((value) => !value)}
      >
        <span className="orbitz-dashboard-home-icon">⌂</span>
        {!collapsed && <><span className="orbitz-dashboard-home-label">Dashboard</span><span className="orbitz-dashboard-toggle-icon" aria-hidden="true">‹</span></>}
        {collapsed && <span className="orbitz-dashboard-toggle-icon" aria-hidden="true">›</span>}
      </button>
      <div className="orbitz-side-scroll">
        {groups.map((group) => <section className="orbitz-nav-group" key={group.title}>
          {!collapsed && <button className="orbitz-nav-heading" onClick={() => setExpanded((s) => ({ ...s, [group.title]: !s[group.title] }))}>
            <span>{group.title}</span><span>{expanded[group.title] ? "−" : "+"}</span>
          </button>}
          {(collapsed || expanded[group.title]) && group.items.map(([label, icon, status, handler]) => <button
            key={label}
            className={`orbitz-nav-item ${status === "soon" ? "is-soon" : ""}`}
            title={label}
            disabled={status === "soon" || !handlers[handler]}
            onClick={() => handlers[handler]?.()}
          ><span className="orbitz-nav-icon">{glyphs[icon]}</span>{!collapsed && <><span>{label}</span>{status === "soon" && <small>SOON</small>}</>}</button>)}
        </section>)}
      </div>
      {props.onOpenBackupRecovery && <button className="orbitz-side-home orbitz-backup-link" onClick={props.onOpenBackupRecovery} title={collapsed ? "Backup & Recovery" : undefined} aria-label="Backup & Recovery"><span>◈</span>{!collapsed && "Backup & Recovery"}</button>}
      <div className="orbitz-sidebar-account">
        {props.isAuthenticated ? (
          <>
            {props.userProfile?.role === "admin" && props.onOpenAdmin && (
              <button className="orbitz-sidebar-user-management" type="button" onClick={props.onOpenAdmin} title={collapsed ? "User Management" : undefined} aria-label="User Management">
                <span aria-hidden="true">♙</span>{!collapsed && <span>User Management</span>}
              </button>
            )}
            <button className="orbitz-sidebar-logout" type="button" onClick={props.onLogout} title="Logout">
              <span aria-hidden="true">⇥</span>{!collapsed && <span>Logout</span>}
            </button>
          </>
        ) : (
          <button className="orbitz-sidebar-login" type="button" onClick={props.onLogin} title="Login">
            <span aria-hidden="true">⇥</span>{!collapsed && <span>Login</span>}
          </button>
        )}
      </div>
    </aside>
    <main className="orbitz-dashboard-main">
      <OperationWorkspace {...props} />
    </main>
  </div>;
}
