import React, { useState } from "react";
import OperationWorkspace from "./OperationWorkspace";
import "../styles/orbitzDashboard.css";

const groups = [
  { title: "LEADS & CLIENTS", items: [
    ["Lead Management", "users", "active", "onOpenLeadManagement"],
    ["Lead Analytics", "analytics", "active", "onOpenLeadAnalytics"],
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

const iconPaths = {
  logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
  home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
  analytics: <><path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7"/><path d="M16 6h4v4"/></>,
  contact: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2.5"/><path d="M5.5 16c.8-2 6.2-2 7 0M15 9h3M15 13h3M15 17h3"/></>,
  briefcase: <><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/></>,
  folder: <><path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></>,
  building: <><rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 7h2m2 0h2M9 11h2m2 0h2M9 15h2m2 0h2M10 21v-3h4v3"/></>,
  hotel: <><path d="M3 21V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v16M3 17h18M7 8h3v3H7zM14 8h3v3h-3zM7 13h3v3H7zM14 13h3v3h-3z"/></>,
  file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></>
};
function NavIcon({ name, size = 20 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name] || iconPaths.file}</svg>;
}

export default function OrbitzDashboard(props) {
  const [expanded, setExpanded] = useState(() => Object.fromEntries(groups.map((g) => [g.title, true])));
  const [collapsed, setCollapsed] = useState(false);
  const handlers = {
    onOpenLeadManagement: props.onOpenLeadManagement,
    onOpenLeadAnalytics: props.onOpenLeadAnalytics,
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
        <span className="orbitz-dashboard-home-icon"><NavIcon name="home" size={21}/></span>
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
          ><span className="orbitz-nav-icon"><NavIcon name={icon} size={21}/></span>{!collapsed && <><span>{label}</span>{status === "soon" && <small>SOON</small>}</>}</button>)}
        </section>)}
      </div>
      <div className="orbitz-sidebar-account">
        {props.isAuthenticated ? (
          <>
            {props.userProfile?.role === "admin" && props.onOpenAdmin && (
              <button className="orbitz-sidebar-user-management" type="button" onClick={props.onOpenAdmin} title={collapsed ? "User Management" : undefined} aria-label="User Management">
                <span aria-hidden="true"><NavIcon name="users" size={19}/></span>{!collapsed && <span>User Management</span>}
              </button>
            )}
            <button className="orbitz-sidebar-logout" type="button" onClick={props.onLogout} title="Logout">
              <span aria-hidden="true"><NavIcon name="logout" size={19}/></span>{!collapsed && <span>Logout</span>}
            </button>
          </>
        ) : (
          <button className="orbitz-sidebar-login" type="button" onClick={props.onLogin} title="Login">
            <span aria-hidden="true"><NavIcon name="file" size={19}/></span>{!collapsed && <span>Login</span>}
          </button>
        )}
      </div>
    </aside>
    <main className="orbitz-dashboard-main">
      <OperationWorkspace {...props} />
    </main>
  </div>;
}
