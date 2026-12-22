

import React from "react";

export default function OperationWorkspace({
  onOpenQuotation,
  onOpenLeadManagement,
  onOpenLeadAnalytics,
  onOpenClientAgencyMaster,
  onOpenServicesModule,
  onOpenProposalLibrary,
  onOpenSupplierMaster,
  onOpenHotelMasterSupplier
}) {

  
  const sectionStyle = {
    background: "#ffffff",
    border: "1px solid #dce7f3",
    borderRadius: "13px",
    padding: "15px",
    boxSizing: "border-box",
    boxShadow: "0 4px 16px rgba(24, 55, 95, 0.045)",
    overflow: "hidden",
  };

  const sectionTitleStyle = {
  margin: "0 0 12px",
  fontSize: "13px",
  fontWeight: 900,
  color: "#087e8b",
  letterSpacing: "0.8px",
  textAlign: "left",
  paddingBottom: "8px",
  borderBottom: "2px solid #d7e9f2",
};

  const gridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "12px",
  };
  const leadsGridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: "12px",
  };
  const lowerGridStyle = {
    display: "grid",
    gridTemplateColumns: "minmax(220px, 1fr) minmax(0, 2fr)",
    gap: "12px",
    alignItems: "stretch",
  };

  const disabledCardStyle = {
    minHeight: "190px",
    border: "1px solid #dce7f3",
    borderRadius: "13px",
    background: "#f8fbff",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    cursor: "default",
    boxShadow: "0 3px 10px rgba(24, 55, 95, 0.06)",
    transition: "transform 0.2s ease, box-shadow 0.2s ease",
  };

  const quotationCardStyle = {
    ...disabledCardStyle,
    background: "#f5fbff",
    border: "1px solid #b9d9f5",
    cursor: "pointer",
  };

  const cardTitleStyle = {
    fontSize: "14px",
    fontWeight: 850,
    color: "#173b70",
    marginBottom: "6px",
  };

  const comingStyle = {
    fontSize: "10px",
    fontWeight: 700,
    color: "#8193ad",
    marginTop: "5px",
  };



  
  
const workspaceIconPaths = {
 users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
 analytics: <><path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7"/><path d="M16 6h4v4"/></>,
 contact: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2.5"/><path d="M5.5 16c.8-2 6.2-2 7 0M15 9h3M15 13h3M15 17h3"/></>,
 briefcase: <><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/></>,
 folder: <><path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></>,
 building: <><rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 7h2m2 0h2M9 11h2m2 0h2M9 15h2m2 0h2M10 21v-3h4v3"/></>,
 hotel: <><path d="M3 21V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v16M3 17h18M7 8h3v3H7zM14 8h3v3h-3zM7 13h3v3H7zM14 13h3v3h-3z"/></>,
 file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></>,
 calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>
};
function WorkspaceIcon({ name }) {
 return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{workspaceIconPaths[name] || workspaceIconPaths.file}</svg>;
}

const WorkspaceCard = ({
  title,
  description,
  image,
  imagePosition = "center",
imageHeight = "154px",
accent = "#174ea6",
  clickable = false,
  onClick,
  status,
  icon = "file"
}) => {
  return (
    <div
      style={{
        ...disabledCardStyle,
        minHeight: "240px",
        padding: 0,
        border: `1px solid ${accent}45`,
        textAlign: "left",
        fontFamily: "inherit",
        cursor: "default",
      }}
    >
      <div
  style={{
    height: imageHeight,
    minHeight: imageHeight,
    flex: "0 0 auto",
    width: "100%",
    position: "relative",
    overflow: "hidden",
    background: "#102b50",
  }}
>
  
        {image && (
          <img
            src={image}
            alt={title}
            style={{
              width: "100%",
height: "100%",
marginLeft: 0,
transform: imagePosition === "top"
  ? "translateY(-3px) scale(1.02)"
  : "none",
transformOrigin: "center top",
objectFit: "cover",
objectPosition: imagePosition,
position: "relative",
zIndex: 1,
display: "block",
            }}
          />
        )}

        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, transparent 45%, rgba(10,30,65,0.48) 100%)",
            pointerEvents: "none",
          }}
        />

        
      </div>

      <div
        style={{
          padding: "12px 13px 13px",
          textAlign: "left",
          flex: 1,
        }}
      >
        <div className="orbitz-workspace-card-title" style={{ ...cardTitleStyle, color: accent }}>
          <span className="orbitz-workspace-card-icon"><WorkspaceIcon name={icon} /></span>
          <span>{title}</span>
        </div>

        <div
          style={{
            fontSize: "10.5px",
            lineHeight: 1.45,
            fontWeight: 600,
            color: "#64748b",
          }}
        >
          {description}
        </div>

        {clickable && (
          <button
            type="button"
            onClick={onClick}
            style={{
              marginTop: "10px",
              padding: 0,
              border: "none",
              background: "transparent",
              fontSize: "10px",
              fontWeight: 900,
              color: accent,
              cursor: "pointer",
              fontFamily: "inherit",
              textAlign: "left",
            }}
          >
            OPEN MODULE →
          </button>
        )}

        {!clickable && status === "COMING NEXT" && (
          <div style={comingStyle}>Coming Next</div>
        )}
      </div>
    </div>
  );
};



  return (
    <div
      style={{
        minHeight: "calc(100vh - 58px)",
        background: "#f5f7fa",
        padding: "22px 26px 34px",
        boxSizing: "border-box",
      }}
    >
      {/* PAGE HEADER */}
<div
  style={{
    position: "relative",
    overflow: "hidden",
    marginBottom: "18px",
    padding: "18px 20px",
    background: "linear-gradient(110deg, #123568 0%, #075b78 55%, #087e8b 100%)",
    border: "1px solid #164c70",
    borderRadius: "14px",
    boxShadow: "0 5px 16px rgba(15, 45, 85, 0.18)",
  }}
>


  <img
  src="/images/workspace/travel-header-banner-final.png"
  alt=""
  aria-hidden="true"
  style={{
  position: "absolute",
  top: "-4px",
left: "-4px",
width: "calc(100% + 8px)",
height: "calc(100% + 8px)",
  objectFit: "fill",
  objectPosition: "center",
  pointerEvents: "none",
  zIndex: 0,
}}
/>



  <h1
    style={{
      position: "relative",
      zIndex: 1,
      margin: 0,
      fontSize: "23px",
      fontWeight: 900,
      letterSpacing: "-0.5px",
      color: "#ffffff",
      
      textAlign: "left",
    }}
  >
    Orbitz Business Operation Workspace
  </h1>

  <p
    style={{
      position: "relative",
      zIndex: 1,
      margin: "7px 0 0",
      fontSize: "12px",
      fontWeight: 500,
      color: "#dceefa",
      textAlign: "left",
      letterSpacing: "0.15px",
    }}
  >
    Central workspace for leads, clients, suppliers, hotels,
    quotations and billing.
  </p>
</div>

      
{/* LEADS & CLIENTS */}
<div
  style={{
    ...sectionStyle,
    marginBottom: "14px",
    background: "linear-gradient(90deg, #087eaf 0%, #58a9ce 12%, #c5e2f0 25%, #ffffff 42%, #ffffff 100%)",
    border: "1px solid #cbdff0",
  }}
>
 <h2
  style={{
    ...sectionTitleStyle,
    color: "#ffffff",
    textShadow: "0 1px 2px rgba(0, 35, 65, 0.25)",
  }}
>
  LEADS & CLIENTS
</h2>

  <div className="orbitz-leads-card-grid" style={leadsGridStyle}>
    <WorkspaceCard
  title="Lead Management"
  description="Central lead database and enquiry follow-ups"
  image="/images/workspace/lead-management-banner.png"
  accent="#087e8b" icon="users"
  clickable
  onClick={onOpenLeadManagement}
/>

    <WorkspaceCard
  title="Lead Analytics"
  description="Lead generation, conversion trends and performance reports"
  image="/images/workspace/lead-analytics-banner.png"
  accent="#087f68" icon="analytics"
  clickable
  onClick={onOpenLeadAnalytics}
/>

    <WorkspaceCard
  title="Client Master"
  description="Central customer database and client information"
  image="/images/workspace/client-master-banner.png"
  accent="#087e8b" icon="contact"
  clickable
  onClick={onOpenClientAgencyMaster}
/>
  </div>
</div>




            {/* SERVICES + PROPOSALS: balanced one-third / two-thirds row */}
<div style={{ ...sectionStyle, marginBottom: "14px", background: "linear-gradient(90deg, #087eaf 0%, #58a9ce 12%, #c5e2f0 25%, #ffffff 42%, #ffffff 100%)", border: "1px solid #cbdff0" }}>
  <h2 style={{ ...sectionTitleStyle, color: "#ffffff", textShadow: "0 1px 2px rgba(0, 35, 65, 0.25)" }}>SERVICES & PROPOSALS</h2>
  <div className="orbitz-services-proposals-grid" style={lowerGridStyle}>
    <WorkspaceCard
      title="Services Module"
      description="Service bookings, transactions and management"
      image="/images/workspace/services-module-banner.png"
      imageHeight="190px"
      accent="#087e8b" icon="briefcase"
      clickable onClick={onOpenServicesModule}
    />
    <WorkspaceCard
      title="Proposal Library"
      description="Saved proposals & reusable templates"
      image="/images/workspace/proposal-library-banner.png"
      imageHeight="190px"
      accent="#3730a3" icon="folder"
      clickable onClick={onOpenProposalLibrary}
    />
  </div>
</div>

{/* SUPPLIERS & HOTELS */}
<div
  style={{
    ...sectionStyle,
    marginBottom: "14px",
    background: "linear-gradient(90deg, #075985 0%, #38a3c5 12%, #c5e8f3 27%, #ffffff 45%, #ffffff 100%)",
    border: "1px solid #bae0ee",
  }}
>
  <h2
    style={{
      ...sectionTitleStyle,
      color: "#ffffff",
      textAlign: "left",
      textShadow: "0 1px 2px rgba(0, 35, 65, 0.25)",
    }}
  >
    SUPPLIERS & HOTELS
  </h2>

  <div style={gridStyle}>
    <WorkspaceCard
  title="DMC / Supplier Master"
  description="Supplier network, destination partners and DMC services"
  image="/images/workspace/dmc-supplier-banner.png"
  imagePosition="top"
  accent="#075985" icon="building"
  clickable={true}
  onClick={onOpenSupplierMaster}
/>

   <WorkspaceCard
  title="Hotel Master & Supplier"
  description="Domestic and international hotels, hotel suppliers, rooms, contracts and rates"
  image="/images/workspace/hotel-master-banner.png"
  accent="#087e8b" icon="hotel"
  clickable={true}
  onClick={onOpenHotelMasterSupplier}
/>
  </div>
</div>





     
{/* SUPPLIER OPERATIONS & QUOTATIONS */}
<div
  style={{
    ...sectionStyle,
    marginBottom: "14px",
    background: "linear-gradient(90deg, #92400e 0%, #d97706 12%, #fde7bd 28%, #ffffff 48%, #ffffff 100%)",
    border: "1px solid #f2d3a0",
  }}
>
  <h2
    style={{
      ...sectionTitleStyle,
      color: "#ffffff",
      textAlign: "left",
      textShadow: "0 1px 2px rgba(0, 35, 65, 0.25)",
    }}
  >
    SUPPLIER OPERATIONS & QUOTATIONS
  </h2>

  <div style={gridStyle}>
    
<WorkspaceCard
  title="DMC Quotation Import / Extraction"
  description="Import and extract supplier quotation details"
  image="/images/workspace/dmc-quotation-import-banner.png"
  accent="#075985" icon="file"
  status="COMING NEXT"
/>

<WorkspaceCard
  title="Quotation Workspace"
  description="Prepare and manage customer quotations"
  image="/images/workspace/quotation-workspace-banner.png"
  accent="#087e8b" icon="file"
  clickable
  onClick={onOpenQuotation}
/>

  </div>
</div>




      
{/* BOOKING & BILLING */}
<div
  style={{
    ...sectionStyle,
    marginBottom: "14px",
    background: "linear-gradient(90deg, #334155 0%, #64766d 13%, #dce5df 30%, #ffffff 52%, #ffffff 100%)",
    border: "1px solid #cbd8cf",
  }}
>
  <h2
    style={{
      ...sectionTitleStyle,
      color: "#ffffff",
      textAlign: "left",
      textShadow: "0 1px 2px rgba(20, 35, 30, 0.25)",
    }}
  >
    BOOKING & BILLING
  </h2>

  <div style={gridStyle}>
    <WorkspaceCard
      title="Confirmed Bookings"
      description="Consolidated tour packages and direct service bookings"
      image="/images/workspace/confirmed-bookings-banner.png"
      accent="#365a4a" icon="calendar"
      status="COMING NEXT"
    />

    <WorkspaceCard
      title="Proforma Invoices"
      description="Consolidated proforma register from Draft Library"
      image="/images/workspace/proforma-invoices-banner.png"
      accent="#536b82" icon="file"
      status="COMING NEXT"
    />

    <WorkspaceCard
      title="Tax Invoices"
      description="Consolidated tax invoice register from Tax Library"
      image="/images/workspace/tax-invoices-banner.png"
      accent="#48645b" icon="file"
      status="COMING NEXT"
    />
  </div>
</div>





            {/* HISTORY */}
      <div
        style={{
          ...sectionStyle,
          background:
            "linear-gradient(90deg, #633b61 0%, #a96883 14%, #e8d2dc 32%, #ffffff 55%, #ffffff 100%)",
          border: "1px solid #d8bdca",
        }}
      >
        <h2
          style={{
            ...sectionTitleStyle,
            color: "#ffffff",
            textAlign: "left",
            textShadow: "0 1px 2px rgba(40, 20, 40, 0.25)",
          }}
        >
          HISTORY
        </h2>

        <div style={gridStyle}>
          <WorkspaceCard
            title="Hotel History"
            description="Search hotels and view past and current bookings, rates and transaction records"
            image="/images/workspace/hotel-history-banner.png"
            accent="#287b8c" icon="history"
            status="COMING NEXT"
          />

          <WorkspaceCard
            title="Supplier History"
            description="View supplier-wise enquiries, quotations, bookings and service records"
            image="/images/workspace/supplier-history-banner.png"
            accent="#496b91" icon="history"
            status="COMING NEXT"
          />

          <WorkspaceCard
            title="Client History"
            description="Explore complete customer travel, service, proposal and invoice history"
            image="/images/workspace/client-history-banner.png"
            accent="#397b69" icon="history"
            status="COMING NEXT"
          />
        </div>
      </div>


        



      </div>
    
  );
}