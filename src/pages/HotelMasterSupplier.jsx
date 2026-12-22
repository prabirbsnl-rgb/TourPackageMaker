import OrbitzSelect from "../components/OrbitzSelect.jsx";




import React, { useEffect, useRef, useState } from "react";


// Small dependency-free icon set for the Property Details dashboard.
// Keeping icons as inline SVG avoids empty custom HTML <icon> elements in React.
const PropertyDetailIcon = ({ name, size = "16px", color = "currentColor", fill = "none" }) => {
  const iconPaths = {
    "bed-double": <><path d="M2 4v16M22 4v16M2 8h20M2 18h20"/><path d="M6 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M12 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></>,
    "images": <><rect x="3" y="3" width="14" height="14" rx="2"/><path d="m3 13 4-4 3 3 2-2 5 5M7 7h.01"/><path d="M7 21h12a2 2 0 0 0 2-2V7"/></>,
    "sparkles": <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"/><path d="m19 14 1.1 2.2L22 17l-1.9.8L19 20l-1.1-2.2L16 17l1.9-.8L19 14ZM5 2l.8 1.7L7 4.5l-1.2.8L5 7l-.8-1.7L3 4.5l1.2-.8L5 2Z"/></>,
    "badge-check": <><path d="M12 3 14.5 4l2.7-.2 1.1 2.5 2.1 1.7-.7 2.6.7 2.6-2.1 1.7-1.1 2.5-2.7-.2L12 19l-2.5-1.8-2.7.2-1.1-2.5-2.1-1.7.7-2.6-.7-2.6 2.1-1.7 1.1-2.5 2.7.2L12 3Z"/><path d="m8.5 11.5 2.2 2.2 4.8-4.8"/></>,
    "building-2": <><path d="M3 21h18M5 21V5l7-3 7 3v16M9 8h1M14 8h1M9 12h1M14 12h1M9 16h1M14 16h1M11 21v-3h3v3"/></>,
    "map-pin": <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    "phone": <><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 5.2 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.7l.4 2.8a2 2 0 0 1-.6 1.7L8 11a16 16 0 0 0 5 5l1.8-1.9a2 2 0 0 1 1.7-.6l2.8.4a2 2 0 0 1 1.7 2Z"/></>,
    "clipboard-check": <><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4.5h6V2H9zM8 13l2.5 2.5L16 10"/></>,
    "wifi": <><path d="M2.5 10.25a14.5 14.5 0 0 1 19 0"/><path d="M5.75 13.5a9.5 9.5 0 0 1 12.5 0"/><path d="M9 16.75a4.75 4.75 0 0 1 6 0"/><circle cx="12" cy="20" r="0.85" fill="currentColor" stroke="none"/></>,
    "coffee": <><path d="M4 8h14v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8ZM18 10h1a3 3 0 1 1 0 6h-1M7 3v2M11 3v2M15 3v2"/></>,
    "tv": <><rect x="3" y="5" width="18" height="13" rx="2"/><path d="m8 21 4-3 4 3M8 2l4 3 4-3"/></>,
    "snowflake": <><path d="M12 2v20M4 6l16 12M20 6 4 18M8 3l4 3 4-3M8 21l4-3 4 3M3 10l1-4 4 1M21 10l-1-4-4 1M3 14l1 4 4-1M21 14l-1 4-4-1"/></>,
    "mountain": <><path d="m3 20 7-14 4 8 2-4 5 10H3Z"/><path d="m8 10 2 2 2-2"/></>,
    "bath": <><path d="M3 12h18v4a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-4ZM5 12V5a2 2 0 0 1 4 0v1M3 20l-1 2M21 20l1 2"/><path d="M7 16h.01M11 16h.01M15 16h.01"/></>,
    "door-closed": <><path d="M4 21h16M6 21V3h12v18M14 12h.01"/></>,
    "briefcase-business": <><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2"/></>,
    "glass-water": <><path d="M6 3h12l-1 18H7L6 3Z"/><path d="M7 10h10M9 6h.01M15 6h.01"/></>,
    "check-circle-2": <><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></>,
    "presentation": <><rect x="3" y="4" width="18" height="12" rx="1"/><path d="M12 16v5M8 21h8M8 10l3 3 5-5"/></>,
    "trophy": <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4"/></>,
    "waves": <><path d="M2 8c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 14c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 20c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/></>,
    "utensils": <><path d="M3 2v7a3 3 0 0 0 6 0V2M6 2v20M17 2v20M17 2c3 2 4 6 0 9"/></>,
    "car": <><path d="m5 11 2-6h10l2 6M3 11h18l1 7H2l1-7ZM5 18v2M19 18v2M6 14h.01M18 14h.01"/></>,
    "trees": <><path d="m12 2 6 9h-4l5 7H5l5-7H6l6-9ZM12 18v4"/></>,
    "log-in": <><path d="M10 17l5-5-5-5M15 12H3M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></>,
    "log-out": <><path d="m14 7 5 5-5 5M19 12H7M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7"/></>,
    "languages": <><path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2v3M13 21l5-11 5 11M15 17h6"/></>,
    "image-off": <><path d="m3 3 18 18M10 5H5a2 2 0 0 0-2 2v10M21 14V7a2 2 0 0 0-2-2h-2M3 19l6-6 4 4M14 14l2-2 5 5"/></>,
    "image-plus": <><rect x="3" y="3" width="18" height="18" rx="2"/><path d="m3 15 5-5 4 4 2-2 7 7M15 6v6M12 9h6"/></>,
    "plus-circle": <><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></>,
    "image": <><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></>,
    "mail": <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    "globe": <><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/></>,
    "user-round": <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    "message-circle": <><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3H13a8.5 8.5 0 0 1 8 8v.5Z"/></>,
    "contact-round": <><circle cx="10" cy="8" r="4"/><path d="M3 21a7 7 0 0 1 14 0M17 8h5M19.5 5.5v5"/></>,
    "calendar-clock": <><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 9h18"/><circle cx="15.5" cy="15.5" r="3.5"/><path d="M15.5 13.5v2l1.5 1"/></>,
    "alert-circle": <><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01"/></>,
    "fingerprint": <><path d="M12 11a2 2 0 0 0-2 2c0 3-.5 5-1.5 7M12 7a6 6 0 0 0-6 6c0 2-.3 4-1 6M12 3a10 10 0 0 0-10 10M16 13c0 4-.5 6-1.5 8M18 8a8 8 0 0 0-14 5M20 13c0 2.5-.2 4.5-.8 6"/></>,
    "calendar-plus": <><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 9h18M12 12v6M9 15h6"/></>,
    "clock": <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,

    "door-open": <><path d="M4 21h16M6 21V3h12v18M14 12h.01"/></>,
    "ruler": <><path d="m21 3-18 18M7 3l-4 4M11 7l-4 4M15 11l-4 4M19 15l-4 4"/></>,
    "heart-pulse": <><path d="M20.8 8.6c0 5.4-8.8 11.4-8.8 11.4S3.2 14 3.2 8.6A4.6 4.6 0 0 1 12 6.2a4.6 4.6 0 0 1 8.8 2.4Z"/><path d="M3 12h5l2-3 3 6 2-3h6"/></>,
    "check": <path d="m5 12 4 4L19 6"/>,
    "star": <path d="M12 2.8 14.9 8.7l6.5.9-4.7 4.6 1.1 6.5L12 17.6l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.8Z"/>,
  };
  const paths = iconPaths[name] || iconPaths["check-circle-2"];
  const numericSize = typeof size === "number" ? size : Number.parseInt(size, 10) || 16;
  return <svg width={numericSize} height={numericSize} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: "block", flex: "0 0 auto" }}>{paths}</svg>;
};
const getPropertyAmenityIcon = (amenity) => {
  const value = String(amenity || "").toLowerCase();
  if (/wi.?fi|internet|wireless/.test(value)) return "wifi";
  if (/park|garage|vehicle/.test(value)) return "car";
  if (/restaurant|dining|food|meal/.test(value)) return "utensils";
  if (/bar|beverage|drink|lounge/.test(value)) return "glass-water";
  if (/pool|swim/.test(value)) return "waves";
  if (/spa|wellness|massage/.test(value)) return "heart-pulse";
  if (/air.?condition|a\/c|ac room/.test(value)) return "snowflake";
  if (/breakfast|coffee|tea/.test(value)) return "coffee";
  if (/mountain|view|nature|garden|outdoor/.test(value)) return "mountain";
  if (/bath|jacuzzi/.test(value)) return "bath";
  if (/tv|television/.test(value)) return "tv";
  if (/laundry|wash/.test(value)) return "sparkles";
  if (/conference|meeting|business/.test(value)) return "briefcase-business";
  if (/security|safe|front desk|reception/.test(value)) return "badge-check";
  return "check-circle-2";
};

import HotelSuppliers from "../components/hotels/HotelSuppliers";

import { ACCOMMODATION_CATEGORIES } from "../utils/accommodationCategories";


import ResortAccommodationForm from "../components/hotels/ResortAccommodationForm";

import HomestayAccommodationForm from "../components/hotels/HomestayAccommodationForm";

import VillaAccommodationForm from "../components/hotels/VillaAccommodationForm";

import SafariCampAccommodationForm from "../components/hotels/SafariCampAccommodationForm";

import SafariLodgeAccommodationForm from "../components/hotels/SafariLodgeAccommodationForm";

import GuestHouseAccommodationForm from "../components/hotels/GuestHouseAccommodationForm";

import ServicedApartmentAccommodationForm from "../components/hotels/ServicedApartmentAccommodationForm";

import BoutiqueStayAccommodationForm from "../components/hotels/BoutiqueStayAccommodationForm";

import HostelAccommodationForm from "../components/hotels/HostelAccommodationForm";

import OtherAccommodationForm from "../components/hotels/OtherAccommodationForm";
import {
  subscribeOtherAccommodationTemplates,
  saveOtherAccommodationTemplate,
  setOtherAccommodationTemplateActiveStatus,
} from "../utils/otherAccommodationTemplateStorage";


import {
  HOTEL_COMMON_FIELDS,
  HOTEL_CATEGORY_FORM_CONFIG,
  getPropertyAmenityOptions,
} from "../utils/hotelPropertyFormConfig";


import {
  getHotelCountries,
  getHotelStates,
  getHotelCities,
} from "../utils/hotelLocationService";


import { auth } from "../firebase";

import {
  buildHotelPropertyPayload,
  createHotelProperty,
  updateHotelProperty,
  getHotelProperties,
  deleteHotelProperty,
} from "../utils/hotelPropertyStorage";



import {
  uploadHotelPhotos,
  getGoogleDrivePhotoPreviewUrl,
  deleteGoogleDrivePhoto,
} from "../utils/googleDrivePhotoStorage";

import {
  requestGoogleDriveAccessToken,
} from "../utils/googleDriveAuth";




const HotelSearchDropdown = ({
  value = "",
  options = [],
  onChange,
  placeholder = "Select or enter",
  disabled = false,
  loading = false,
  theme,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState("");

  const filteredOptions = options.filter((option) =>
    String(option).toLowerCase().includes(searchText.trim().toLowerCase())
  );

  const handleOpen = () => {
    if (disabled) return;

    setSearchText("");
    setIsOpen(true);
  };

 const handleSelect = (option) => {
  setSearchText("");
  onChange(option);
  setIsOpen(false);
};





  return (
    <div
  onClick={(e) => e.stopPropagation()}
  style={{
    position: "relative",
    width: "100%",
  }}
>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          height: "42px",
          minHeight: "42px",
          boxSizing: "border-box",
          border: `1px solid ${theme?.border || "#CBD5E1"}`,
          borderRadius: "7px",
          background: disabled ? "#E8EEF5" : theme?.light || "#FFFFFF",
          overflow: "hidden",
          opacity: disabled ? 0.65 : 1,
        }}
      >
        <input
          type="text"
         value={isOpen ? searchText : searchText || value}
          disabled={disabled}
          readOnly={!isOpen}
          placeholder={placeholder}
          onClick={(e) => {
  e.stopPropagation();

  if (isOpen) {
    setIsOpen(false);
    setSearchText("");
  } else {
    handleOpen();
  }
}}
          onChange={(e) => {
            const nextValue = e.target.value;
            setSearchText(nextValue);
            onChange(nextValue);
          }}
          style={{
            flex: 1,
            minWidth: 0,
            padding: "11px",
            border: "none",
            outline: "none",
            background: "transparent",
            fontSize: "13px",
            color: "#1E293B",
          }}
        />

        <button
          type="button"
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (isOpen) {
              setIsOpen(false);
              setSearchText("");
            } else {
              handleOpen();
            }
          }}
          style={{
            width: "38px",
            height: "40px",
            border: "none",
            borderLeft: `1px solid ${theme?.border || "#CBD5E1"}`,
            background: "transparent",
            color: theme?.primary || "#173B70",
            cursor: disabled ? "not-allowed" : "pointer",
            fontSize: "15px",
          }}
          aria-label="Show all options"
        >
          ▾
        </button>
      </div>

      {isOpen && !disabled && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            zIndex: 1000,
            maxHeight: "230px",
            overflowY: "auto",
            background: "#FFFFFF",
            border: `1px solid ${theme?.border || "#CBD5E1"}`,
            borderRadius: "7px",
            boxShadow: "0 5px 16px rgba(15,23,42,0.16)",
          }}
        >
          {loading ? (
            <div style={{ padding: "12px", fontSize: "12px", color: "#64748B" }}>
              Loading options...
            </div>
          ) : filteredOptions.length > 0 ? (
            filteredOptions.map((option, index) => (
              <div
  key={`${option}-${index}`}
  onMouseDown={(e) => {
    e.preventDefault();
    e.stopPropagation();
    handleSelect(option);
  }}
                style={{
                  padding: "10px 12px",
                  fontSize: "13px",
                  cursor: "pointer",
                  color: "#334155",
                  background:
                    option === value ? theme?.light || "#EEF3FA" : "#FFFFFF",
                  borderBottom: "1px solid #F1F5F9",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background =
                    theme?.light || "#EEF3FA";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background =
                    option === value ? theme?.light || "#EEF3FA" : "#FFFFFF";
                }}
              >
                {option}
              </div>
            ))
          ) : (
            <div
              style={{
                padding: "12px",
                fontSize: "12px",
                color: "#64748B",
              }}
            >
              No matching suggestions. You can enter your own value.
            </div>
          )}
        </div>
      )}
    </div>
  );
};




const HotelMultiSelectDropdown = ({
  values = [],
  options = [],
  onChange,
  placeholder = "Select options",
  theme,
  allowCustom = false,
  customTriggerOption = null,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);

  const filteredOptions = options.filter((option) =>
    option.toLowerCase().includes(searchText.trim().toLowerCase())
  );

  const toggleOption = (option) => {
  if (option === customTriggerOption) {
    setShowCustomInput((prev) => !prev);
    setSearchText("");
    return;
  }

  const nextValues = values.includes(option)
    ? values.filter((item) => item !== option)
    : [...values, option];

  onChange(nextValues);
};

  return (
    <div style={{ position: "relative", width: "100%" }}>
      <div
 style={{
  display: "flex",
  alignItems: "center",
  height: "42px",
  minHeight: "42px",
  boxSizing: "border-box",
  border: `1px solid ${theme?.border || "#CBD5E1"}`,
  borderRadius: "7px",
  background: theme?.light || "#FFFFFF",
  overflow: "hidden",
}}
>
        <div

         title={values.length ? values.join(", ") : placeholder}
         onClick={(e) => {
         
  e.preventDefault();
  e.stopPropagation();

  if (isOpen) {
    setIsOpen(false);
    setSearchText("");
  } else {
    setSearchText("");
    setIsOpen(true);
  }
}}
          style={{
  flex: 1,
  minWidth: 0,
  height: "40px",
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  padding: "0 11px",
  fontSize: "13px",
  color: values.length ? "#1E293B" : "#94A3B8",
  cursor: "pointer",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
}}
        >
          <span
  style={{
    display: "block",
    width: "100%",
    minWidth: 0,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  }}
>
  {values.length ? values.join(", ") : placeholder}
</span>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsOpen((prev) => !prev);
            setSearchText("");
          }}
          onMouseDown={(e) => e.preventDefault()}
          style={{
            width: "38px",
            height: "40px",
            boxSizing: "border-box",
            flexShrink: 0,
            border: "none",
            borderLeft: `1px solid ${theme?.border || "#CBD5E1"}`,
            background: "transparent",
            color: theme?.primary || "#173B70",
            cursor: "pointer",
          }}
        >
          ▾
        </button>
      </div>

      {isOpen && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            zIndex: 1100,
            maxHeight: "240px",
            overflowY: "auto",
            padding: "9px",
            background: "#FFFFFF",
            border: `1px solid ${theme?.border || "#CBD5E1"}`,
            borderRadius: "7px",
            boxShadow: "0 5px 16px rgba(15,23,42,0.16)",
          }}
        >
          <input
            type="text"
            value={searchText}
            placeholder="Search options..."
            onChange={(e) => setSearchText(e.target.value)}
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "9px",
              marginBottom: "7px",
              border: "1px solid #CBD5E1",
              borderRadius: "6px",
              fontSize: "12px",
            }}
          />

          {filteredOptions.map((option) => (
            <label
              key={option}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "9px",
                padding: "8px",
                borderRadius: "5px",
                fontSize: "12px",
                color: "#334155",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={
  option === customTriggerOption
    ? showCustomInput
    : values.includes(option)
}
                onChange={() => toggleOption(option)}
              />
              {option}
            </label>
          ))}




{(allowCustom || showCustomInput) && (
  <div
    style={{
      display: "flex",
      gap: "6px",
      padding: "8px 4px",
      borderTop: "1px solid #E2E8F0",
      marginTop: "6px",
    }}
  >
    <input
      type="text"
      value={searchText}
      placeholder="Enter a custom option..."
      onChange={(e) => setSearchText(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();

          const customValue = searchText.trim();

          if (
            customValue &&
            !values.some(
              (item) => item.toLowerCase() === customValue.toLowerCase()
            )
          ) {
            onChange([...values, customValue]);
          }

          setSearchText("");
        }
      }}
      style={{
        flex: 1,
        minWidth: 0,
        padding: "8px",
        border: "1px solid #CBD5E1",
        borderRadius: "5px",
        fontSize: "12px",
      }}
    />

    <button
      type="button"
      disabled={!searchText.trim()}
      onClick={() => {
        const customValue = searchText.trim();

        if (
          customValue &&
          !values.some(
            (item) => item.toLowerCase() === customValue.toLowerCase()
          )
        ) {
          onChange([...values, customValue]);
        }

        setSearchText("");
      }}
      style={{
        padding: "0 12px",
        border: "none",
        borderRadius: "5px",
        background: theme?.primary || "#173B70",
        color: "#FFFFFF",
        fontSize: "11px",
        fontWeight: 700,
        cursor: "pointer",
        opacity: searchText.trim() ? 1 : 0.5,
      }}
    >
      + Add
    </button>
  </div>
)}



          {filteredOptions.length === 0 && (
            <div style={{ padding: "10px", color: "#64748B", fontSize: "12px" }}>
              No matching options.
            </div>
          )}
        </div>
      )}
    </div>
  );
};





export default function HotelMasterSupplier({
  onBackToWorkspace,
  isAdmin = false,
}) {
  const [otherAccommodationTemplates, setOtherAccommodationTemplates] = useState([]);
  useEffect(() => {
    const unsubscribe = subscribeOtherAccommodationTemplates(
      (rows) => setOtherAccommodationTemplates(rows),
      (error) => console.error("Unable to load Other Accommodation templates:", error)
    );
    return unsubscribe;
  }, []);

  const handleOtherAccommodationTemplatesChange = async (nextTemplates) => {
    const next = Array.isArray(nextTemplates) ? nextTemplates : [];
    const nextById = new Map(next.map((item) => [item.id, item]));

    // Persist additions and edits. Missing items are soft-deactivated, never deleted.
    for (const item of next) {
      await saveOtherAccommodationTemplate(item, auth.currentUser?.email || auth.currentUser?.uid || "Unknown user");
    }
    for (const item of otherAccommodationTemplates) {
      if (!nextById.has(item.id) && item.isActive !== false) {
        await setOtherAccommodationTemplateActiveStatus(
          item.id, false, auth.currentUser?.email || auth.currentUser?.uid || "Unknown user"
        );
      }
    }
  };

  const [activeSection, setActiveSection] = useState("home");
  const [activePropertyDetailSection, setActivePropertyDetailSection] = useState("home");
  const [supplierReturnSupplierId, setSupplierReturnSupplierId] = useState("");

  const [hotelMasterView, setHotelMasterView] = useState("domestic-hotels");

  

  const [selectedAccommodationCategory, setSelectedAccommodationCategory] =
  useState(null);

  const selectedCategoryTheme =
  selectedAccommodationCategory?.theme || null;


  const selectedCategoryFormConfig =
  selectedAccommodationCategory
    ? HOTEL_CATEGORY_FORM_CONFIG[selectedAccommodationCategory.id]
    : null;

  

  const [hotelMasterPage, setHotelMasterPage] = useState("categories");
  const [activeAddEditSection, setActiveAddEditSection] = useState("basic");
  const [addEditViewMode, setAddEditViewMode] = useState("section");
  const [isAddEditDashboardStuck, setIsAddEditDashboardStuck] = useState(false);
  const [addEditDashboardHeight, setAddEditDashboardHeight] = useState(0);
  const addEditDashboardRef = useRef(null);
  const [isHotelFormDirty, setIsHotelFormDirty] = useState(false);

  useEffect(() => {
    if (hotelMasterPage !== "registration" || addEditViewMode !== "full") {
      setIsAddEditDashboardStuck(false);
      return;
    }
    const updateStickyDashboardState = () => {
      const node = addEditDashboardRef.current;
      if (!node) return;
      const stuck = node.getBoundingClientRect().top <= 1;
      if (stuck) setAddEditDashboardHeight(node.firstElementChild?.getBoundingClientRect().height || node.getBoundingClientRect().height);
      setIsAddEditDashboardStuck(stuck);
    };
    updateStickyDashboardState();
    window.addEventListener("scroll", updateStickyDashboardState, { passive: true });
    window.addEventListener("resize", updateStickyDashboardState);
    return () => {
      window.removeEventListener("scroll", updateStickyDashboardState);
      window.removeEventListener("resize", updateStickyDashboardState);
    };
  }, [hotelMasterPage, addEditViewMode]);

  useEffect(() => {
    if (hotelMasterPage !== "registration" || !isHotelFormDirty) return;
    const warnBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [hotelMasterPage, isHotelFormDirty]);

  const confirmDiscardHotelForm = () => {
    if (!isHotelFormDirty) return true;
    return window.confirm("You have unsaved property changes. Leave this form and discard them?");
  };

  const [hotelFormData, setHotelFormData] = useState({});
  const [propertyListSearch, setPropertyListSearch] = useState("");
  const [propertyListStatus, setPropertyListStatus] = useState("all");
const [propertyStarCategoryFilter, setPropertyStarCategoryFilter] = useState("all");
const [propertyClassificationFilter, setPropertyClassificationFilter] = useState("all");

  // Property Directory location filters
const [propertyStateFilter, setPropertyStateFilter] = useState("");
const [propertyDomesticCityFilter, setPropertyDomesticCityFilter] = useState("");
const [propertyCountryFilter, setPropertyCountryFilter] = useState("");
const [propertyInternationalCityFilter, setPropertyInternationalCityFilter] = useState("");

// Store Property Directory filters separately for each accommodation category
const [categoryPropertyFilters, setCategoryPropertyFilters] = useState({});

const [hotelPropertyRecords, setHotelPropertyRecords] = useState([]);
const [isLoadingHotelProperties, setIsLoadingHotelProperties] = useState(false);
const [hotelPropertyLoadError, setHotelPropertyLoadError] = useState("");
const [selectedHotelProperty, setSelectedHotelProperty] = useState(null);

const [hotelPhotoPreviewUrls, setHotelPhotoPreviewUrls] = useState({});
const [propertyCardImageUrls, setPropertyCardImageUrls] = useState({});
const [propertyCardSort, setPropertyCardSort] = useState("name-asc");
const [propertyCardPage, setPropertyCardPage] = useState(1);
const [propertyCardPageSize, setPropertyCardPageSize] = useState(12);
const [propertyCardAutoPageSize, setPropertyCardAutoPageSize] = useState(true);
const [expandedRoomCategories, setExpandedRoomCategories] = useState({});
const [expandedPropertyAmenities, setExpandedPropertyAmenities] = useState({});
const [propertyCardImagePreview, setPropertyCardImagePreview] = useState(null);
const propertyCardGridRef = useRef(null);

useEffect(() => {
  if (!propertyCardImagePreview) return undefined;
  const handlePreviewKeyDown = (event) => {
    if (event.key === "Escape") setPropertyCardImagePreview(null);
  };
  window.addEventListener("keydown", handlePreviewKeyDown);
  return () => window.removeEventListener("keydown", handlePreviewKeyDown);
}, [propertyCardImagePreview]);


const [isGoogleDriveConnected, setIsGoogleDriveConnected] = useState(false);

const [googleDriveAccessToken, setGoogleDriveAccessToken] = useState(null);


const propertyTableCellStyle = {
  padding: "11px 10px",
  color: "#334155",
fontSize: "12px",
fontWeight: 650,
  verticalAlign: "middle",
  borderBottom: "1px solid #E8EEF4",
  whiteSpace: "nowrap",
};




useEffect(() => {
  if (hotelMasterPage !== "listing") return;

  let cancelled = false;

  const loadHotelProperties = async () => {
    setIsLoadingHotelProperties(true);
    setHotelPropertyLoadError("");

    try {
      const records = await getHotelProperties();

      if (!cancelled) {
        setHotelPropertyRecords(Array.isArray(records) ? records : []);
      }
    } catch (error) {
      console.error("Unable to load hotel properties:", error);

      if (!cancelled) {
        setHotelPropertyLoadError(
          error.message || "Unable to load property records."
        );
      }
    } finally {
      if (!cancelled) {
        setIsLoadingHotelProperties(false);
      }
    }
  };

  loadHotelProperties();

  return () => {
    cancelled = true;
  };
}, [hotelMasterPage]);



useEffect(() => {
 if (
  !(
    hotelMasterPage === "details-preview" ||
    (hotelMasterPage === "registration" && isEditingHotelProperty)
  ) ||
  !selectedHotelProperty ||
  !isGoogleDriveConnected
) {
  setHotelPhotoPreviewUrls({});
  return;
}

  let cancelled = false;
  const createdUrls = [];

  const loadPhotoPreviews = async () => {
    const propertyPhotos = Array.isArray(selectedHotelProperty.photos)
      ? selectedHotelProperty.photos
      : [];

    const roomPhotos = Array.isArray(selectedHotelProperty.roomCategories)
      ? selectedHotelProperty.roomCategories.flatMap((room) =>
          Array.isArray(room.photos) ? room.photos : []
        )
      : [];

    const allPhotos = [...propertyPhotos, ...roomPhotos];

    const photosToLoad = [
      ...new Map(
        allPhotos
          .filter((photo) => photo?.driveFileId)
          .map((photo) => [photo.driveFileId, photo])
      ).values(),
    ];

    const previewEntries = await Promise.all(
      photosToLoad.map(async (photo) => {
        try {
          const previewUrl = await getGoogleDrivePhotoPreviewUrl(
  photo.driveFileId,
  googleDriveAccessToken
);

          createdUrls.push(previewUrl);

          return [photo.driveFileId, previewUrl];
        } catch (error) {
          console.error(
            `Unable to load photo: ${photo.name || photo.driveFileId}`,
            error
          );

          return null;
        }
      })
    );

    if (cancelled) {
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
      return;
    }

    setHotelPhotoPreviewUrls(
      Object.fromEntries(previewEntries.filter(Boolean))
    );
  };

  loadPhotoPreviews();

  return () => {
    cancelled = true;
    createdUrls.forEach((url) => URL.revokeObjectURL(url));
  };
}, [
  hotelMasterPage,
  selectedHotelProperty,
  isGoogleDriveConnected,
  googleDriveAccessToken,
]);



// Load only the first property-level gallery image for each visible card.
// Uses the same Google Drive preview service as the existing Property Gallery.
useEffect(() => {
  if (hotelMasterPage !== "listing" || !isGoogleDriveConnected || !googleDriveAccessToken) {
    setPropertyCardImageUrls({});
    return;
  }
  let cancelled = false;
  const createdUrls = [];
  const loadCardImages = async () => {
    const photos = filteredHotelProperties
      .map((property) => ({ propertyId: property.id || property.propertyId, photo: Array.isArray(property.photos) ? property.photos.find((item) => item?.driveFileId) : null }))
      .filter((item) => item.propertyId && item.photo?.driveFileId);
    const entries = await Promise.all(photos.map(async ({ propertyId, photo }) => {
      try {
        const url = await getGoogleDrivePhotoPreviewUrl(photo.driveFileId, googleDriveAccessToken);
        createdUrls.push(url);
        return [propertyId, url];
      } catch (error) {
        console.warn("Property card image unavailable:", propertyId, error);
        return null;
      }
    }));
    if (cancelled) { createdUrls.forEach((url) => URL.revokeObjectURL(url)); return; }
    setPropertyCardImageUrls(Object.fromEntries(entries.filter(Boolean)));
  };
  loadCardImages();
  return () => { cancelled = true; createdUrls.forEach((url) => URL.revokeObjectURL(url)); };
}, [hotelMasterPage, hotelPropertyRecords, selectedAccommodationCategory, hotelMasterView, propertyStateFilter, propertyDomesticCityFilter, propertyCountryFilter, propertyInternationalCityFilter, propertyListSearch, propertyListStatus, isGoogleDriveConnected, googleDriveAccessToken]);

// Resolve the selected category's classification value exactly as the entry form stores it.
const getPropertyClassificationValue = (property, field) => {
  if (!field?.name) return "";
  const raw = property?.[field.name];
  const custom = property?.[`${field.name}Custom`];
  if (Array.isArray(raw)) return raw.filter(Boolean).map((value) => value === "Other" && custom ? custom : value).join(", ").trim();
  if (raw === "Other" && custom) return String(custom).trim();
  return raw == null ? "" : String(raw).trim();
};

const classificationFilterField = selectedCategoryFormConfig?.classification;
const classificationFilterLabel = classificationFilterField?.label || "Property Type";
const classificationFilterOptions = [...new Set([
  ...(classificationFilterField?.options || []).filter((value) => value && value !== "Other"),
  ...hotelPropertyRecords
    .filter((property) => property.categoryId === selectedAccommodationCategory?.id)
    .map((property) => getPropertyClassificationValue(property, classificationFilterField))
    .filter((value) => value && value.toLowerCase() !== "other"),
])].sort((a, b) => String(a).localeCompare(String(b), undefined, { sensitivity: "base" }));

const filteredHotelProperties = hotelPropertyRecords.filter((property) => {
  // Match the selected accommodation category
  if (
    selectedAccommodationCategory?.id &&
    property.categoryId !== selectedAccommodationCategory.id
  ) {
    return false;
  }

  // Match Domestic / International / All view
  if (
    hotelMasterView === "domestic-hotels" &&
    property.propertyScope !== "domestic"
  ) {
    return false;
  }

  if (
    hotelMasterView === "international-hotels" &&
    property.propertyScope !== "international"
  ) {
    return false;
  }


    // Match Domestic State / UT filter
  if (propertyStateFilter) {
    if (
      property.propertyScope !== "domestic" ||
      String(property.stateProvince || "").trim().toLowerCase() !==
        propertyStateFilter.trim().toLowerCase()
    ) {
      return false;
    }
  }

  // Match Domestic City filter
  if (propertyDomesticCityFilter) {
    if (
      property.propertyScope !== "domestic" ||
      String(property.city || "").trim().toLowerCase() !==
        propertyDomesticCityFilter.trim().toLowerCase()
    ) {
      return false;
    }
  }

  // Match International Country filter
  if (propertyCountryFilter) {
    if (
      property.propertyScope !== "international" ||
      String(property.country || "").trim().toLowerCase() !==
        propertyCountryFilter.trim().toLowerCase()
    ) {
      return false;
    }
  }

  // Match International City filter
  if (propertyInternationalCityFilter) {
    if (
      property.propertyScope !== "international" ||
      String(property.city || "").trim().toLowerCase() !==
        propertyInternationalCityFilter.trim().toLowerCase()
    ) {
      return false;
    }
  }



  // Match the selected category's own classification field (same field/options as its entry form).
  // The no-entry choice is distinct from an explicit value such as "Unrated".
  if (classificationFilterField && propertyClassificationFilter !== "all") {
    const storedClassification = getPropertyClassificationValue(property, classificationFilterField);
    if (propertyClassificationFilter === "__no_classification__") {
      if (storedClassification) return false;
    } else if (storedClassification.toLowerCase() !== propertyClassificationFilter.trim().toLowerCase()) {
      return false;
    }
  }

  // Match selected status
  if (
    propertyListStatus !== "all" &&
    String(property.status || "Active").toLowerCase() !==
      propertyListStatus.toLowerCase()
  ) {
    return false;
  }

  // Match search text against property name, ID and location
  const searchText = propertyListSearch.trim().toLowerCase();

  if (searchText) {
    const searchableText = [
      property.propertyId,
      property.propertyName,
      property.displayName,
      property.stateProvince,
      property.country,
      property.city,
      property.categoryLabel,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    if (!searchableText.includes(searchText)) {
      return false;
    }
  }

  return true;
});



  const sortedHotelProperties = [...filteredHotelProperties].sort((a, b) => {
    const [field, direction] = propertyCardSort.split("-");
    const values = {
      name: [a.propertyName || a.displayName || "", b.propertyName || b.displayName || ""],
      id: [a.propertyId || "", b.propertyId || ""],
      city: [a.city || "", b.city || ""],
      status: [a.status || "Active", b.status || "Active"],
    }[field] || [a.propertyName || "", b.propertyName || ""];
    const result = String(values[0]).localeCompare(String(values[1]), undefined, { numeric: true, sensitivity: "base" });
    return direction === "desc" ? -result : result;
  });
  useEffect(() => {
    const gridElement = propertyCardGridRef.current;
    if (!gridElement || typeof ResizeObserver === "undefined") return undefined;

    const updateResponsivePageSize = (width) => {
      const cardMinWidth = 285;
      const gridGap = 14;
      const columns = Math.max(1, Math.floor((width + gridGap) / (cardMinWidth + gridGap)));
      // Three rows on larger screens; keep a practical four-card minimum on a single-column phone layout.
      const nextPageSize = columns === 1 ? 4 : columns * 3;
      if (propertyCardAutoPageSize) {
        setPropertyCardPageSize((current) => {
          if (current !== nextPageSize) {
            setPropertyCardPage(1);
            return nextPageSize;
          }
          return current;
        });
      }
    };

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) updateResponsivePageSize(entry.contentRect.width);
    });
    observer.observe(gridElement);
    updateResponsivePageSize(gridElement.getBoundingClientRect().width);
    return () => observer.disconnect();
  }, [propertyCardAutoPageSize]);

  const propertyCardTotalPages = Math.max(1, Math.ceil(sortedHotelProperties.length / propertyCardPageSize));
  const paginatedHotelProperties = sortedHotelProperties.slice((propertyCardPage - 1) * propertyCardPageSize, propertyCardPage * propertyCardPageSize);

useEffect(() => { setPropertyCardPage(1); }, [propertyListSearch, propertyListStatus, propertyStateFilter, propertyDomesticCityFilter, propertyCountryFilter, propertyInternationalCityFilter, propertyStarCategoryFilter, propertyClassificationFilter, selectedAccommodationCategory, hotelMasterView, propertyCardPageSize]);

  // DYNAMIC ROOM CATEGORIES
const [hotelRoomCategories, setHotelRoomCategories] = useState([]);

const [expandedHotelRoomCategoryId, setExpandedHotelRoomCategoryId] =
  useState(null);



const createEmptyRoomCategory = () => {

  if (selectedAccommodationCategory?.id === "HOSTEL") {
  return {
    id: `hostel-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,

    dormitoryType: "",
    customDormitoryType: "",

    roomEntryMode: "NAMES",
    roomNames: [],
    roomCount: "",

    bedsPerDormitory: "",
    bedConfiguration: [],
    customBedConfiguration: "",

    maximumAdults: "",
    maximumChildren: "",
    extraBedAvailable: "",

    bathroomType: "",
    customBathroomType: "",

    mealPlans: [],
    customMealPlan: "",

    amenities: [],
    customAmenities: "",

    photos: [],
    description: "",
  };
}


if (selectedAccommodationCategory?.id === "BOUTIQUE_STAY") {
  return {
    id: `boutique-stay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,

    accommodationType: "",
    customAccommodationType: "",

    roomEntryMode: "NAMES",
    roomNames: [],
    roomCount: "",

    bedrooms: "",
    bedConfiguration: [],
    customBedConfiguration: "",

    maximumAdults: "",
    maximumChildren: "",
    extraBedAvailable: "",

    bathroomType: "",
    customBathroomType: "",

    mealPlans: [],
    customMealPlan: "",

    amenities: [],
    customAmenities: "",

    photos: [],
    description: "",
  };
}


if (selectedAccommodationCategory?.id === "SERVICED_APARTMENT") {
  return {
    id: `serviced-apartment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,

    apartmentType: "",
    customApartmentType: "",

    roomEntryMode: "NAMES",
    roomNames: [],
    roomCount: "",

    bedrooms: "",
    bedConfiguration: [],
    customBedConfiguration: "",

    maximumAdults: "",
    maximumChildren: "",
    extraBedAvailable: "",

    bathroomType: "",
    customBathroomType: "",

    kitchenType: "",
    customKitchenType: "",

    mealPlans: [],
    customMealPlan: "",

    amenities: [],
    customAmenities: "",

    photos: [],
    description: "",
  };
}


if (selectedAccommodationCategory?.id === "GUEST_HOUSE") {
  return {
    id: `guest-house-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,

    roomType: "",
    customRoomType: "",

    roomEntryMode: "NAMES",
    roomNames: [],
    roomCount: "",

    bedrooms: "",
    bedConfiguration: [],
    customBedConfiguration: "",

    maximumAdults: "",
    maximumChildren: "",
    extraBedAvailable: "",

    bathroomType: "",
    customBathroomType: "",

    mealPlans: [],
    customMealPlan: "",

    amenities: [],
    customAmenities: "",

    photos: [],
    description: "",
  };
}


if (selectedAccommodationCategory?.id === "SAFARI_LODGE") {
  return {
    id: `safari-lodge-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,

    lodgeUnitType: "",
    customLodgeUnitType: "",

    roomEntryMode: "NAMES",
    roomNames: [],
    roomCount: "",

    bedroomsPerUnit: "",
    bedConfiguration: [],
    customBedConfiguration: "",

    maximumAdults: "",
    maximumChildren: "",
    extraBedAvailable: "",

    bathroomType: "",
    customBathroomType: "",

    mealPlans: [],
    customMealPlan: "",

    amenities: [],
    customAmenities: "",

    photos: [],
    description: "",
  };
}


if (selectedAccommodationCategory?.id === "SAFARI_CAMP") {
  return {
    id: `safari-camp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,

    tentType: "",
    customTentType: "",

    roomEntryMode: "NAMES",
    roomNames: [],
    roomCount: "",

    bedsPerTent: "",
    bedConfiguration: [],
    customBedConfiguration: "",

    maximumAdults: "",
    maximumChildren: "",
    extraBedAvailable: "",

    privateBathroom: "",

    mealPlans: [],
    customMealPlan: "",

    amenities: [],
    customAmenities: "",

    photos: [],
    description: "",
  };
}


  if (selectedAccommodationCategory?.id === "VILLA") {
  return {
    id: `villa-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,

    villaType: "",
    customVillaType: "",

    roomEntryMode: "NAMES",
    roomNames: [],
    roomCount: "",

    bedroomsPerVilla: "",
    bedConfiguration: [],
    customBedConfiguration: "",
    maximumAdults: "",
    maximumChildren: "",
    extraBedAvailable: "",
    poolType: "",
    mealPlans: [],
    customMealPlan: "",
    amenities: [],
    customAmenities: [],
    photos: [],
    description: "",
  };
}


  if (selectedAccommodationCategory?.id === "HOMESTAY") {
  return {
    id: `homestay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    roomType: "",
    customRoomType: "",

    roomEntryMode: "NAMES",
    roomNames: [],
    roomCount: "",

    bedConfiguration: [],
    customBedConfiguration: "",
    maximumAdults: "",
    maximumChildren: "",
    extraBedAvailable: "",
    mealPlans: [],
    customMealPlan: "",
    amenities: [],
    customAmenities: "",
    photos: [],
    roomDescription: "",
  };
}

  if (selectedAccommodationCategory?.id === "RESORT") {
    return {
      id: `unit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      accommodationType: "",
      customAccommodationType: "",
      unitName: "",
      numberOfUnits: "",
      bedConfiguration: [],
      customBedConfiguration: "",
      maximumAdults: "",
      maximumChildren: "",
      extraBedAvailable: "",
      poolAccess: "",
      mealPlans: [],
      customMealPlan: "",
      amenities: [],
      customAmenities: "",
      photos: [],
      description: "",
    };
  }

  return {
    id: `room-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    roomCategory: "",
    customRoomCategory: "",
    roomDescription: "",
    numberOfRooms: "",
    bedConfiguration: [],
    maximumAdults: "",
    maximumChildren: "",
    extraBedAvailable: "",
    mealPlans: [],
    customMealPlan: "",
    amenities: [],
    customAmenities: "",
    photos: [],
  };
};



// ADD ROOM CATEGORY

const handleAddRoomCategory = () => {
  setIsHotelFormDirty(true);
  const newRoom = createEmptyRoomCategory();

  setHotelRoomCategories((prev) => [
    ...prev,
    newRoom,
  ]);

  setExpandedHotelRoomCategoryId(newRoom.id);
};

// UPDATE ROOM CATEGORY
const handleRoomCategoryChange = (roomId, fieldName, value) => {
  setIsHotelFormDirty(true);
  setHotelRoomCategories((prev) =>
    prev.map((room) =>
      room.id === roomId
        ? { ...room, [fieldName]: value }
        : room
    )
  );
};



// REMOVE INDIVIDUAL ACCOMMODATION UNIT PHOTO

const handleRemoveRoomPhoto = (roomId, photoIndex) => {
  const room = hotelRoomCategories.find(
    (item) => item.id === roomId
  );

  const photo = room?.photos?.[photoIndex];

  if (!photo) return;

  // Schedule saved Google Drive photos for deletion after Save.
  if (photo.driveFileId) {
    setPendingHotelPhotoDeletions((prev) => [
      ...prev,
      photo.driveFileId,
    ]);
  }

  // Release only local preview URLs.
  if (photo.previewUrl && photo instanceof File) {
    URL.revokeObjectURL(photo.previewUrl);
  }

  handleRoomCategoryChange(
    roomId,
    "photos",
    room.photos.filter((_, index) => index !== photoIndex)
  );

  setHotelPropertySaveError("");
};




// REMOVE ROOM CATEGORY
const handleRemoveRoomCategory = (roomId) => {
  setIsHotelFormDirty(true);
  setHotelRoomCategories((prev) =>
    prev.filter((room) => room.id !== roomId)
  );
};



  const handleHotelFormChange = (fieldName, value) => {
  setIsHotelFormDirty(true);
  setHotelFormData((prev) => ({
    ...prev,
    [fieldName]: value,
  }));
};




// REMOVE INDIVIDUAL PROPERTY PHOTO

const handleRemovePropertyPhoto = (photoIndex) => {
  const photo = hotelFormData.photos?.[photoIndex];

  if (!photo) return;

  // Track saved Google Drive photos for deletion after a successful save.
  if (photo.driveFileId) {
    setPendingHotelPhotoDeletions((prev) => [
      ...prev,
      photo.driveFileId,
    ]);
  }

  // Release only local preview URLs.
  if (photo.previewUrl && photo instanceof File) {
    URL.revokeObjectURL(photo.previewUrl);
  }

  handleHotelFormChange(
    "photos",
    hotelFormData.photos.filter((_, index) => index !== photoIndex)
  );

  setHotelPropertySaveError("");
};





// DELETE ONE SAVED PROPERTY PHOTO
const handleDeleteSavedPropertyPhoto = async (photoIndex) => {
  const property = selectedHotelProperty;
  const photo = property?.photos?.[photoIndex];

  if (!property?.id || !photo) return;

  const confirmed = window.confirm(
    `Delete "${photo.name || "this property photo"}"?\n\n` +
    "This will remove the photo from the property gallery and Google Drive. " +
    "This action cannot be undone."
  );

  if (!confirmed) return;

  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("Please sign in again before deleting the photo.");
    }

    // STEP 1: Remove only the selected photo reference from Firestore.
    const updatedPhotos = property.photos.filter(
      (_, index) => index !== photoIndex
    );

    await updateHotelProperty(
      property.id,
      { photos: updatedPhotos },
      currentUser.uid
    );

    // STEP 2: Update the displayed property and directory state.
    const updatedProperty = {
      ...property,
      photos: updatedPhotos,
    };

    setSelectedHotelProperty(updatedProperty);

    setHotelPropertyRecords((prev) =>
      prev.map((item) =>
        item.id === property.id ? updatedProperty : item
      )
    );

    // STEP 3: Delete the corresponding Drive file, if one exists.
    if (photo.driveFileId) {
      await deleteGoogleDrivePhoto(photo.driveFileId);
    }

    // STEP 4: Release the temporary preview URL.
    if (photo.driveFileId && hotelPhotoPreviewUrls[photo.driveFileId]) {
      URL.revokeObjectURL(hotelPhotoPreviewUrls[photo.driveFileId]);

      setHotelPhotoPreviewUrls((prev) => {
        const updated = { ...prev };
        delete updated[photo.driveFileId];
        return updated;
      });
    }

    setHotelPropertySaveMessage("Property photo deleted successfully.");
    setHotelPropertySaveError("");

  } catch (error) {
    console.error("Saved property photo deletion failed:", error);

    setHotelPropertySaveError(
      error.message || "Unable to delete the property photo."
    );
  }
};



const handleDeleteHotelProperty = async (property) => {
  if (!isAdmin) {
    setHotelPropertySaveError(
      "Only Admin can delete hotel properties."
    );
    return;
  }

  if (!property?.id) {
    setHotelPropertySaveError("Property record not found.");
    return;
  }

  const confirmed = window.confirm(
    `Permanently delete "${property.propertyName || "this property"}"?\n\n` +
    `Property ID: ${property.propertyId}\n\n` +
    "This will delete the property record, its accommodation-unit " +
    "photo references, and associated Google Drive photos.\n\n" +
    "This action cannot be undone."
  );

  if (!confirmed) return;

  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("Please sign in again before deleting the property.");
    }

    // STEP 1: Collect all associated Google Drive photo IDs.
    const allPhotos = [
      ...(Array.isArray(property.photos) ? property.photos : []),
      ...(Array.isArray(property.roomCategories)
        ? property.roomCategories.flatMap((room) =>
            Array.isArray(room.photos) ? room.photos : []
          )
        : []),
    ];

    const driveFileIds = [
      ...new Set(
        allPhotos
          .map((photo) => photo?.driveFileId)
          .filter(Boolean)
      ),
    ];

    // STEP 2: Delete the Firestore property and create its audit record.
    const result = await deleteHotelProperty(
      property.id,
      currentUser.uid
    );

    // STEP 3: Remove the property from the displayed listing.
    setHotelPropertyRecords((prev) =>
      prev.filter((item) => item.id !== property.id)
    );

    if (selectedHotelProperty?.id === property.id) {
      setSelectedHotelProperty(null);
    }

    // STEP 4: Delete associated Google Drive photos.
    const failedDriveDeletions = [];

    for (const driveFileId of driveFileIds) {
      try {
        await deleteGoogleDrivePhoto(driveFileId);
      } catch (error) {
        console.error(
          "Property photo cleanup failed:",
          driveFileId,
          error
        );

        failedDriveDeletions.push(driveFileId);
      }
    }

    // STEP 5: Release temporary preview URLs.
    for (const driveFileId of driveFileIds) {
      const previewUrl = hotelPhotoPreviewUrls[driveFileId];

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    }

    setHotelPhotoPreviewUrls((prev) => {
      const updated = { ...prev };

      driveFileIds.forEach((id) => {
        delete updated[id];
      });

      return updated;
    });

    setHotelPropertySaveMessage(
      `Property ${result.propertyId} deleted successfully.`
    );

    if (failedDriveDeletions.length > 0) {
      setHotelPropertySaveError(
        `Property deleted, but ${failedDriveDeletions.length} Google Drive photo(s) could not be deleted. ` +
        `Please retain these file IDs for manual cleanup: ${failedDriveDeletions.join(", ")}`
      );
    } else {
      setHotelPropertySaveError("");
    }

  } catch (error) {
    console.error("Hotel property deletion failed:", error);

    setHotelPropertySaveError(
      error.message || "Unable to delete the hotel property."
    );
  }
};




// ADD PHOTOS TO AN EXISTING PROPERTY
const handleAddSavedPropertyPhotos = async (selectedFiles) => {
  const property = selectedHotelProperty;

  if (!property?.id || !selectedFiles?.length) return;

  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("Please sign in again before uploading photos.");
    }

    setHotelPropertySaveMessage("");
    setHotelPropertySaveError("");

    // STEP 1: Upload selected photos to the Property Photos folder.
    const uploadResult = await uploadHotelPhotos(
      selectedFiles,
      import.meta.env.VITE_GOOGLE_PROPERTY_PHOTOS_FOLDER_ID
    );




    if (uploadResult.uploadedPhotos.length === 0) {
      throw new Error(
        uploadResult.failedPhotos[0]?.error ||
        "Unable to upload the selected photos."
      );
    }

    // STEP 2: Prepare the updated property gallery.
    const newPhotos = uploadResult.uploadedPhotos.map(
      (item) => item.metadata
    );

    const updatedPhotos = [
      ...(property.photos || []),
      ...newPhotos,
    ];

    // STEP 3: Save the new photo references in Firestore.
    await updateHotelProperty(
      property.id,
      { photos: updatedPhotos },
      currentUser.uid
    );

    // STEP 4: Update the displayed property and directory.
    const updatedProperty = {
      ...property,
      photos: updatedPhotos,
    };

    setSelectedHotelProperty(updatedProperty);

    setHotelPropertyRecords((prev) =>
      prev.map((item) =>
        item.id === property.id ? updatedProperty : item
      )
    );

    setHotelPropertySaveMessage(
      `${newPhotos.length} property photo(s) added successfully.`
    );

    if (uploadResult.failedPhotos.length > 0) {
      setHotelPropertySaveError(
        `${uploadResult.failedPhotos.length} photo(s) could not be uploaded.`
      );
    }

  } catch (error) {
    console.error("Adding saved property photos failed:", error);

    setHotelPropertySaveError(
      error.message || "Unable to add property photos."
    );
  }
};



// CONNECT GOOGLE DRIVE
const handleConnectGoogleDrive = async () => {
  try {
    setHotelPropertySaveMessage("");
    setHotelPropertySaveError("");

   const accessToken = await requestGoogleDriveAccessToken();
setGoogleDriveAccessToken(accessToken);

    setIsGoogleDriveConnected(true);

    setHotelPropertySaveMessage(
      "Google Drive connected successfully. You can now add photos."
    );
  } catch (error) {
    console.error("Google Drive connection failed:", error);

    setHotelPropertySaveError(
      error.message || "Unable to connect Google Drive."
    );
  }
};




// DELETE ONE SAVED ACCOMMODATION UNIT PHOTO
const handleDeleteSavedRoomPhoto = async (roomId, photoIndex) => {
  const property = selectedHotelProperty;

  const room = property?.roomCategories?.find(
    (item) => item.id === roomId
  );

  const photo = room?.photos?.[photoIndex];

  if (!property?.id || !room || !photo) return;

  const confirmed = window.confirm(
    `Delete "${photo.name || "this unit photo"}"?\n\n` +
    "This will remove the photo from this accommodation unit and Google Drive. " +
    "This action cannot be undone."
  );

  if (!confirmed) return;

  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("Please sign in again before deleting the photo.");
    }

    // STEP 1: Update only the selected unit's photo array.
    const updatedRoomCategories = property.roomCategories.map((item) =>
      item.id === roomId
        ? {
            ...item,
            photos: item.photos.filter(
              (_, index) => index !== photoIndex
            ),
          }
        : item
    );

    // STEP 2: Save the updated accommodation units in Firestore.
    await updateHotelProperty(
      property.id,
      { roomCategories: updatedRoomCategories },
      currentUser.uid
    );

    // STEP 3: Update displayed property and directory state.
    const updatedProperty = {
      ...property,
      roomCategories: updatedRoomCategories,
    };

    setSelectedHotelProperty(updatedProperty);

    setHotelPropertyRecords((prev) =>
      prev.map((item) =>
        item.id === property.id ? updatedProperty : item
      )
    );

    // STEP 4: Delete the corresponding Google Drive file.
    if (photo.driveFileId) {
      await deleteGoogleDrivePhoto(photo.driveFileId);
    }

    // STEP 5: Release the temporary preview URL.
    if (photo.driveFileId && hotelPhotoPreviewUrls[photo.driveFileId]) {
      URL.revokeObjectURL(hotelPhotoPreviewUrls[photo.driveFileId]);

      setHotelPhotoPreviewUrls((prev) => {
        const updated = { ...prev };
        delete updated[photo.driveFileId];
        return updated;
      });
    }

    setHotelPropertySaveMessage(
      "Accommodation unit photo deleted successfully."
    );
    setHotelPropertySaveError("");

  } catch (error) {
    console.error("Saved unit photo deletion failed:", error);

    setHotelPropertySaveError(
      error.message || "Unable to delete the accommodation unit photo."
    );
  }
};



const handleAddSavedRoomPhotos = async (roomId, selectedFiles) => {
  const property = selectedHotelProperty;

  const room = property?.roomCategories?.find(
    (item) => item.id === roomId
  );

  if (!property?.id || !room || !selectedFiles?.length) return;

  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("Please sign in again before uploading photos.");
    }

    setHotelPropertySaveMessage("");
    setHotelPropertySaveError("");

    // STEP 1: Upload selected photos to the Unit Photos folder.
    const uploadResult = await uploadHotelPhotos(
      selectedFiles,
      import.meta.env.VITE_GOOGLE_UNIT_PHOTOS_FOLDER_ID
    );

    if (uploadResult.uploadedPhotos.length === 0) {
      throw new Error(
        uploadResult.failedPhotos[0]?.error ||
        "Unable to upload the selected unit photos."
      );
    }

    const newPhotos = uploadResult.uploadedPhotos.map(
      (item) => item.metadata
    );

    // STEP 2: Update only the selected unit's photo array.
    const updatedRoomCategories = property.roomCategories.map((item) =>
      item.id === roomId
        ? {
            ...item,
            photos: [...(item.photos || []), ...newPhotos],
          }
        : item
    );

    // STEP 3: Save updated accommodation units in Firestore.
    await updateHotelProperty(
      property.id,
      { roomCategories: updatedRoomCategories },
      currentUser.uid
    );

    // STEP 4: Update displayed property and directory state.
    const updatedProperty = {
      ...property,
      roomCategories: updatedRoomCategories,
    };

    setSelectedHotelProperty(updatedProperty);

    setHotelPropertyRecords((prev) =>
      prev.map((item) =>
        item.id === property.id ? updatedProperty : item
      )
    );

    setHotelPropertySaveMessage(
      `${newPhotos.length} unit photo(s) added successfully.`
    );

    if (uploadResult.failedPhotos.length > 0) {
      setHotelPropertySaveError(
        `${uploadResult.failedPhotos.length} photo(s) could not be uploaded.`
      );
    }

  } catch (error) {
    console.error("Adding saved unit photos failed:", error);

    setHotelPropertySaveError(
      error.message || "Unable to add accommodation unit photos."
    );
  }
};



const [isSavingHotelProperty, setIsSavingHotelProperty] = useState(false);
const [hotelPropertySaveMessage, setHotelPropertySaveMessage] = useState("");
const [hotelPropertySaveError, setHotelPropertySaveError] = useState("");


// Automatically dismiss success notifications after 5 seconds.
useEffect(() => {
  if (!hotelPropertySaveMessage) return;

  const timer = setTimeout(() => {
    setHotelPropertySaveMessage("");
  }, 5000);

  return () => clearTimeout(timer);
}, [hotelPropertySaveMessage]);



const [savedHotelProperty, setSavedHotelProperty] = useState(null);

const [isEditingHotelProperty, setIsEditingHotelProperty] = useState(false);

const [pendingHotelPhotoDeletions, setPendingHotelPhotoDeletions] = useState([]);

const handleEditHotelProperty = () => {
  const property = selectedHotelProperty;

  if (!property?.id) {
    setHotelPropertySaveError("Property record not found.");
    return;
  }

  const category = ACCOMMODATION_CATEGORIES.find(
    (item) => item.id === property.categoryId
  );

  if (!category) {
    setHotelPropertySaveError(
      "Unable to identify this property's accommodation category."
    );
    return;
  }

  setHotelPropertySaveMessage("");
  setHotelPropertySaveError("");

  setSelectedAccommodationCategory(category);
  setPropertyStarCategoryFilter("all");

  setHotelFormData(property);
  setIsHotelFormDirty(false);
  setActiveAddEditSection("basic");
  setAddEditViewMode("section");

  setSavedHotelProperty({
    id: property.id,
    propertyId: property.propertyId,
  });

  setIsEditingHotelProperty(true);

  setHotelRoomCategories(
    Array.isArray(property.roomCategories)
      ? property.roomCategories
      : []
  );

  setExpandedHotelRoomCategoryId(null);

  setHotelMasterPage("registration");
};



const handleSaveHotelProperty = async () => {
  if (isSavingHotelProperty) return;

  setHotelPropertySaveMessage("");
  setHotelPropertySaveError("");

  let propertyWasSaved = false;
  let savedProperty = null;

  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("Please sign in again before saving the property.");
    }

    if (!selectedAccommodationCategory) {
      throw new Error("Please select an accommodation category.");
    }

    const propertyPhotoFiles = (hotelFormData.photos || []).filter(
      (photo) => photo instanceof File
    );

    const roomPhotoFiles = hotelRoomCategories.map((room) => ({
      roomId: room.id,
      files: (room.photos || []).filter(
        (photo) => photo instanceof File
      ),
    }));

    const propertyPayload = buildHotelPropertyPayload({
      formData: hotelFormData,
      accommodationCategory: selectedAccommodationCategory,
      roomCategories: hotelRoomCategories,
    });

    setIsSavingHotelProperty(true);

    
// STEP 1: Save or update the property.
let result;

if (isEditingHotelProperty && savedHotelProperty) {
  result = savedHotelProperty;

  await updateHotelProperty(
    result.id,
    propertyPayload,
    currentUser.uid
  );

} else if (savedHotelProperty) {
  result = savedHotelProperty;

} else {
  result = await createHotelProperty(
    propertyPayload,
    currentUser.uid
  );

  const savedReference = {
    id: result.id,
    propertyId: result.propertyId,
  };

  setSavedHotelProperty(savedReference);
  result = savedReference;
}


propertyWasSaved = true;
savedProperty = result;


    // STEP 2: Upload property photos.
    const propertyUploadResult = propertyPhotoFiles.length
      ? await uploadHotelPhotos(
          propertyPhotoFiles,
          import.meta.env.VITE_GOOGLE_PROPERTY_PHOTOS_FOLDER_ID
        )
      : { uploadedPhotos: [], failedPhotos: [] };

    const uploadedPropertyMap = new Map(
      propertyUploadResult.uploadedPhotos.map((item) => [
        item.file,
        item.metadata,
      ])
    );

    // Preserve existing photos and attach new Drive metadata.
    const updatedPropertyPhotos = (hotelFormData.photos || []).map(
  (photo) => {
    if (!(photo instanceof File)) return photo;

    const uploadedMetadata = uploadedPropertyMap.get(photo);

    if (uploadedMetadata) {
      return {
        ...uploadedMetadata,
        previewUrl: photo.previewUrl,
      };
    }

    // Keep failed original files available for retry.
    return photo;
  }
);


setHotelFormData((prev) => ({
  ...prev,
  photos: updatedPropertyPhotos,
}));



    // STEP 3: Upload photos for each accommodation unit.
   const updatedRoomCategories = [];

let failedRoomPhotoCount = 0;
let totalRoomUploadedPhotos = 0;

    for (const room of hotelRoomCategories) {
      const roomFiles =
        roomPhotoFiles.find((item) => item.roomId === room.id)?.files || [];

      const roomUploadResult = roomFiles.length
        ? await uploadHotelPhotos(
            roomFiles,
            import.meta.env.VITE_GOOGLE_UNIT_PHOTOS_FOLDER_ID
          )
        : { uploadedPhotos: [], failedPhotos: [] };

      failedRoomPhotoCount += roomUploadResult.failedPhotos.length;

      totalRoomUploadedPhotos += roomUploadResult.uploadedPhotos.length;

      const uploadedRoomMap = new Map(
        roomUploadResult.uploadedPhotos.map((item) => [
          item.file,
          item.metadata,
        ])
      );

      const updatedRoomPhotos = (room.photos || []).map((photo) => {
  if (!(photo instanceof File)) return photo;

  const uploadedMetadata = uploadedRoomMap.get(photo);

  if (uploadedMetadata) {
    return {
      ...uploadedMetadata,
      previewUrl: photo.previewUrl,
    };
  }

  // Keep failed original files available for retry.
  return photo;
});

      updatedRoomCategories.push({
        ...room,
        photos: updatedRoomPhotos,
      });
    }


    setHotelRoomCategories(updatedRoomCategories);


    // STEP 4: Update Firestore with Drive photo references.
    const photoUpdateResult = await updateHotelProperty(
      result.id,
      {
        photos: updatedPropertyPhotos,
        roomCategories: updatedRoomCategories,
      },
      currentUser.uid
    );



// STEP 4A: Delete saved photos removed during Edit Property.
const uniquePendingDeletions = [
  ...new Set(pendingHotelPhotoDeletions),
];

const failedPhotoDeletions = [];

for (const driveFileId of uniquePendingDeletions) {
  try {
    await deleteGoogleDrivePhoto(driveFileId);
  } catch (error) {
    console.error(
      "Google Drive photo deletion failed:",
      driveFileId,
      error
    );

    failedPhotoDeletions.push(driveFileId);
  }
}

setPendingHotelPhotoDeletions(failedPhotoDeletions);


// STEP 4B: Refresh the selected property and property listing after Edit.
if (isEditingHotelProperty) {
  const updatedPropertyRecord = {
    ...selectedHotelProperty,
    ...propertyPayload,
    id: result.id,
    propertyId: result.propertyId,
    photos: updatedPropertyPhotos,
    roomCategories: updatedRoomCategories,
  };

  setSelectedHotelProperty(updatedPropertyRecord);

  setHotelPropertyRecords((prev) =>
    prev.map((property) =>
      property.id === result.id
        ? updatedPropertyRecord
        : property
    )
  );
}


    const failedPropertyPhotoCount =
  propertyUploadResult.failedPhotos.length;

const totalFailedPhotos =
  failedPropertyPhotoCount + failedRoomPhotoCount;

const failedDeletionCount = failedPhotoDeletions.length;

const totalUploadedPhotos =
  propertyUploadResult.uploadedPhotos.length +
  totalRoomUploadedPhotos;

// STEP 5: Display the appropriate result.
setHotelPropertySaveMessage(
  `Property saved successfully. Property ID: ${result.propertyId}. ` +
  `${totalUploadedPhotos} new photo(s) uploaded successfully.`
);

const saveWarnings = [];

if (totalFailedPhotos > 0) {
  saveWarnings.push(
    `${totalFailedPhotos} photo(s) could not be uploaded. Please retry the pending photos.`
  );
}

if (failedDeletionCount > 0) {
  saveWarnings.push(
    `${failedDeletionCount} removed photo(s) could not be deleted from Google Drive. Please retry their deletion.`
  );
}

if (saveWarnings.length > 0) {
  setHotelPropertySaveError(saveWarnings.join(" "));
} else {
  setHotelPropertySaveError("");
  setIsHotelFormDirty(false);
}

    console.log("Hotel property photo update:", photoUpdateResult);

    // After a successful Edit Property save, return to the same property's details.
    if (isEditingHotelProperty) {
      setIsEditingHotelProperty(false);
      setHotelMasterPage("details-preview");
    }

  } catch (error) {
    console.error("Hotel property save failed:", error);

    if (propertyWasSaved && savedProperty) {
      setHotelPropertySaveMessage(
        `Property saved successfully. Property ID: ${savedProperty.propertyId}.`
      );

      setHotelPropertySaveError(
        `Photo processing or metadata update failed: ${error.message}. ` +
        `The property record is preserved. Please contact Admin before retrying uploads.`
      );
    } else {
      const errorMessages = {
        HOTEL_PROPERTY_ID_COUNTER_NOT_INITIALIZED:
          "The Property ID counter has not been initialized. Please ask an Admin to initialize it first.",
      };

      setHotelPropertySaveError(
        errorMessages[error.message] ||
        error.message ||
        "Unable to save the property. Please try again."
      );
    }
  } finally {
    setIsSavingHotelProperty(false);
  }
};








// SET PROPERTY SCOPE AND DEFAULT COUNTRY
useEffect(() => {
  if (hotelMasterPage !== "registration") return;

  // Editing an existing property must preserve its saved location.
  // The registration defaults below are only for a new property.
  if (isEditingHotelProperty) return;

  if (hotelMasterView === "domestic-hotels") {
    setHotelFormData((prev) => ({
      ...prev,
      propertyScope: "domestic",
      country: "India",
      stateProvince: "",
      city: "",
    }));
  } else if (hotelMasterView === "international-hotels") {
    setHotelFormData((prev) => ({
      ...prev,
      propertyScope: "international",
      country: "",
      stateProvince: "",
      city: "",
    }));
  } else if (hotelMasterView === "all-hotels") {
    setHotelFormData((prev) => ({
      ...prev,
      propertyScope: "",
      country: "",
      stateProvince: "",
      city: "",
    }));
  }
}, [hotelMasterPage, hotelMasterView, isEditingHotelProperty]);




// HOTEL LOCATION DATA
const [hotelCountries, setHotelCountries] = useState([]);
const [hotelStates, setHotelStates] = useState([]);
const [hotelCities, setHotelCities] = useState([]);

const [countriesLoading, setCountriesLoading] = useState(false);
const [statesLoading, setStatesLoading] = useState(false);
const [citiesLoading, setCitiesLoading] = useState(false);

const [locationApiError, setLocationApiError] = useState("");

// Load countries
useEffect(() => {
  let cancelled = false;

  const loadCountries = async () => {
    setCountriesLoading(true);

    try {
      const data = await getHotelCountries();

      if (!cancelled) {
        setHotelCountries(data);
      }
    } catch (error) {
      console.error("Unable to load hotel countries:", error);

      if (!cancelled) {
        setLocationApiError("Country list unavailable. You can enter it manually.");
      }
    } finally {
      if (!cancelled) {
        setCountriesLoading(false);
      }
    }
  };

  loadCountries();

  return () => {
    cancelled = true;
  };
}, []);

// Load states when country changes
useEffect(() => {
  let cancelled = false;

  const loadStates = async () => {
    const country = hotelFormData.country;

    setHotelStates([]);
    setHotelCities([]);

    if (!country) return;

    setStatesLoading(true);

    try {
      const data = await getHotelStates(country);

      if (!cancelled) {
        setHotelStates(data);
      }
    } catch (error) {
      console.error("Unable to load hotel states:", error);

      if (!cancelled) {
        setLocationApiError("State list unavailable. You can enter it manually.");
      }
    } finally {
      if (!cancelled) {
        setStatesLoading(false);
      }
    }
  };

  loadStates();

  return () => {
    cancelled = true;
  };
}, [hotelFormData.country]);

// Load cities when country and state change
useEffect(() => {
  let cancelled = false;

  const loadCities = async () => {
    const country = hotelFormData.country;
    const state = hotelFormData.stateProvince;

    setHotelCities([]);

    if (!country || !state) return;

    setCitiesLoading(true);

    try {
      const data = await getHotelCities(country, state);

      if (!cancelled) {
        setHotelCities(data);
      }
    } catch (error) {
      console.error("Unable to load hotel cities:", error);

      if (!cancelled) {
        setLocationApiError("City list unavailable. You can enter it manually.");
      }
    } finally {
      if (!cancelled) {
        setCitiesLoading(false);
      }
    }
  };

  loadCities();

  return () => {
    cancelled = true;
  };
}, [hotelFormData.country, hotelFormData.stateProvince]);




 const sections = [
  {
    id: "hotel-master",
    title: "HOTEL MASTER",
    subtitle: "Hotel Property Database",
    description:
      "Register and manage domestic and international hotels, room categories, facilities and property information.",
    image: "/images/hotel-master/hotel-master.webp",
   gradient: "linear-gradient(120deg, rgba(8,145,178,0.42), rgba(13,148,136,0.38), rgba(22,163,74,0.34))",
  },
  {
    id: "hotel-suppliers",
    title: "HOTEL SUPPLIERS",
    subtitle: "Hotel Supplier Management",
    description:
      "Manage hotel suppliers, commercial relationships, contracts, rates and validity periods.",
    image: "/images/hotel-master/hotel-suppliers.webp",
    gradient: "linear-gradient(110deg, rgba(37,99,235,0.42), rgba(112,69,181,0.38), rgba(229,138,54,0.34))",
  },
];




  const sectionHasEnteredData = (sectionKey) => {
  const hasValue = (value) => Array.isArray(value) ? value.length > 0 : value && typeof value === "object" ? Object.values(value).some(hasValue) : value !== "" && value !== null && value !== undefined && value !== false;
  const fieldsBySection = {
    basic: ["propertyName", "description", "propertyDescription"],
    location: ["stateProvince", "city", "area", "postalCode", "fullAddress", "googleMapsLocation"],
    contact: ["contactPerson", "contactName", "phone", "mobile", "email", "website", "whatsapp"],
    units: [],
    amenities: ["amenities", "facilities", "otherAmenities"],
    operational: ["checkInTime", "checkOutTime", "languages", "policies", "operationalNotes"],
    photos: ["photos"],
    status: ["status", "isActive"],
  };
  if (sectionKey === "units") return hotelRoomCategories.some(hasValue);
  return (fieldsBySection[sectionKey] || []).some((field) => hasValue(hotelFormData[field]));
};

  const activeItem = sections.find(
    (item) => item.id === activeSection
  );

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: "24px",
        background: "#f4f7fb",
        fontFamily: "inherit",
      }}
    >
      <style>{`
        /* Shared Orbitz glass-surface baseline for Hotel Master + Hotel Supplier. */
        .orbitz-glass-surface {
          display:block; width:100%; max-width:none; min-width:0; box-sizing:border-box;
          background:linear-gradient(135deg,rgba(255,255,255,.12),rgba(219,239,250,.055));
          -webkit-backdrop-filter:blur(20px) saturate(160%);
          backdrop-filter:blur(20px) saturate(160%);
          box-shadow:inset 0 1px 0 rgba(255,255,255,.22);
        }
        .orbitz-glass-group, .orbitz-glass-action-surface {
          display:inline-flex; align-items:center; gap:12px; flex-wrap:wrap;
          padding:7px 13px; border-radius:12px;
          background:linear-gradient(135deg,rgba(255,255,255,.12),rgba(219,239,250,.045));
          border:1px solid rgba(255,255,255,.30);
          -webkit-backdrop-filter:blur(18px) saturate(155%);
          backdrop-filter:blur(18px) saturate(155%);
          box-shadow:0 3px 14px rgba(20,55,85,.035), inset 0 1px 0 rgba(255,255,255,.20);
        }
        .orbitz-glass-action-divider { width:1px; height:22px; flex:0 0 1px; background:rgba(30,67,101,.30); }
        .orbitz-glass-action-surface button { text-shadow:0 1px 0 rgba(255,255,255,.38); }
        .orbitz-glass-divider { width:1px; height:22px; flex:0 0 1px; background:rgba(255,255,255,.58); box-shadow:1px 0 rgba(55,85,115,.16); }
      `}</style>
      {/* MAIN HEADER */}
      <div
        style={{
          background: "linear-gradient(120deg, #C02675 0%, #9333A8 55%, #4338A8 100%)",
          borderRadius: "14px",
          padding: "25px 28px",
          color: "#fff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "15px",
          boxShadow: "0 5px 18px rgba(7,89,133,0.18)",
        }}
      >
        <div>
          <div
            style={{
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "2px",
              opacity: 0.85,
              marginBottom: "7px",
            }}
          >
            ORBITZ HOLIDAYS · OPERATIONS
          </div>

          <h2
            style={{
              margin: 0,
              fontSize: "25px",
              color: "#FFFFFF",
              fontWeight: 800,
            }}
          >
            HOTEL MASTER & SUPPLIER
          </h2>

          <div style={{ marginTop: "7px", fontSize: "13px",color: "#E5EEFF", opacity: 0.9 }}>
            Hotel Property & Supplier Management
          </div>
        </div>

      </div>



{/* HOTEL MODULE NAVIGATION */}
<div
  className="orbitz-glass-group"
  style={{
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
    marginTop: "18px",
    padding: "10px 12px",
    background: "rgba(255,255,255,.10)",
    border: "1px solid rgba(255,255,255,.30)",
    borderRadius: "12px",
    boxShadow: "0 3px 14px rgba(20,55,85,.035), inset 0 1px 0 rgba(255,255,255,.20)",
  }}
>
  {[
  { id: "home", label: "HOME" },
  { id: "hotel-master", label: "HOTEL MASTER" },
  { id: "hotel-suppliers", label: "HOTEL SUPPLIERS" },
].map((tab) => {

    const selected = activeSection === tab.id;

    const tabColor =
      tab.id === "home"
        ? "#2563EB"
        : tab.id === "hotel-master"
        ? "#0D9488"
        : "#9333A8";

    return (
      <button
        key={tab.id}
        type="button"
        onClick={() => setActiveSection(tab.id)}
        style={{
          padding: "9px 16px",
          borderRadius: "7px",
          border: selected
            ? `1px solid ${tabColor}`
            : "1px solid transparent",
          background: selected ? `${tabColor}15` : "transparent",
          color: selected ? tabColor : "#64748B",
          fontSize: "11px",
          fontWeight: 800,
          letterSpacing: "0.4px",
          cursor: "pointer",
        }}
      >
        {tab.label}
      </button>
    );
  })}
</div>



      {activeSection === "home" ? (
        <>


        {/* HOTEL DASHBOARD STATISTICS */}
<div
  style={{
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "14px",
    marginBottom: "24px",
  }}
>
  {[
    {
  label: "TOTAL HOTELS",
  subtitle: "All registered properties",
  image: "/images/hotel-master/hotel-total.webp",
  color: "#2563EB",
},
{
  label: "DOMESTIC HOTELS",
  subtitle: "Properties in India",
  image: "/images/hotel-master/hotel-domestic.webp",
  color: "#0D9488",
},
{
  label: "INTERNATIONAL HOTELS",
  subtitle: "Properties worldwide",
  image: "/images/hotel-master/hotel-international.webp",
  color: "#9333A8",
},
{
  label: "ACTIVE HOTEL SUPPLIERS",
  subtitle: "Active supplier records",
  image: "/images/hotel-master/hotel-suppliers-thumb.webp",
  color: "#C02675",
},

  ].map((stat) => (
    <div
      key={stat.label}
      style={{
  background: "#FFFFFF",
  border: "1px solid #E2E8F0",
  borderLeft: `4px solid ${stat.color}`,
  borderRadius: "9px",
  padding: "10px 14px",
  boxShadow: "0 2px 7px rgba(15,23,42,0.035)",
  minHeight: "92px",
}}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: "10px",
            fontWeight: 800,
            letterSpacing: "0.5px",
            color: "#64748B",
          }}
        >
          {stat.label}
        </span>

       <img
  src={stat.image}
  alt={stat.label}
  style={{
    width: "46px",
    height: "36px",
    objectFit: "cover",
    borderRadius: "7px",
    border: "1px solid #E2E8F0",
    flexShrink: 0,
  }}
/>
      </div>

      <div
        style={{
          fontSize: "21px",
          fontWeight: 800,
          color: "#17324D",
          marginTop: "4px",
        }}
      >
        —
      </div>

      <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "1px" }}>
        {stat.subtitle}
      </div>
    </div>
  ))}
</div>



          <div
  style={{
    margin: "30px 0 20px",
    textAlign: "left",
    borderLeft: "4px solid #0D9488",
    paddingLeft: "14px",
  }}
>
  <h3
    style={{
      margin: 0,
      color: "#17324D",
      fontSize: "21px",
      fontWeight: 800,
      letterSpacing: "0.3px",
    }}
  >
    Hotel Management
  </h3>

  <p
    style={{
      margin: "6px 0 0",
      color: "#64748B",
      fontSize: "13px",
      lineHeight: 1.5,
    }}
  >
    Select a section to manage your hotel operations.
  </p>
</div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "20px",
            }}
          >
            {sections.map((item) => (
              <div
  key={item.id}
 style={{
  textAlign: "left",
  border: "1px solid #DCE5ED",
  borderRadius: "15px",
  padding: 0,
  overflow: "hidden",
  background: "#FFFFFF",
  boxShadow: "0 5px 18px rgba(15,23,42,0.075)",
  display: "flex",
  flexDirection: "column",
  transition: "box-shadow 0.2s ease",
  minWidth: 0,
}}
              >
                <div
  style={{
    position: "relative",
    minHeight: "180px",
    padding: "22px 23px",
    color: "#FFFFFF",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    backgroundImage: `url("${item.image}")`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
    isolation: "isolate",
  }}
>
  <div
  style={{
    fontSize: "20px",
    fontWeight: 900,
    color: "#FFFFFF",
    letterSpacing: "0.3px",
    textShadow: "0 2px 6px rgba(0,0,0,0.85)",
    marginBottom: "12px",
  }}
>
  {item.title}
</div>

<div
  style={{
    display: "inline-flex",
    alignSelf: "flex-start",
    alignItems: "center",
    width: "fit-content",
    background: "rgba(5, 32, 43, 0.78)",
    border: "1px solid rgba(125, 211, 252, 0.85)",
    borderRadius: "7px",
    padding: "6px 11px",
    color: "#FFFFFF",
    fontSize: "12px",
    fontWeight: 700,
    letterSpacing: "0.2px",
    textShadow: "0 1px 3px rgba(0,0,0,0.65)",
    boxShadow: "0 2px 7px rgba(0,0,0,0.22)",
  }}
>
  {item.subtitle}
</div>
</div>


                <div
  style={{
    padding: "20px 22px",
    display: "flex",
    flexDirection: "column",
    flex: 1,
    justifyContent: "space-between",
    gap: "16px",
  }}
>
  <p
    style={{
      color: "#526579",
      fontSize: "13px",
      lineHeight: 1.65,
      minHeight: "58px",
      margin: 0,
    }}
  >
    {item.description}
  </p>

                  <button
  type="button"
  onClick={() => setActiveSection(item.id)}
  style={{
  border: "1px solid #D5E2ED",
  borderRadius: "7px",
  background: "#F4F8FC",
  color: "#075985",
  fontWeight: 800,
  fontSize: "12px",
  padding: "10px 14px",
  cursor: "pointer",
  textAlign: "left",
  alignSelf: "flex-start",
  transition: "background 0.2s ease",
}}
>
  OPEN SECTION →
</button>

                </div>
              </div>
            ))}
          </div>
        </>

    ) : activeSection === "hotel-master" ? (
  <div
    style={{
      marginTop: "12px",
padding: "10px",
      background: "#FFFFFF",
      border: "1px solid #E1E8F0",
      borderRadius: "12px",
    }}
  >
    
{/* HOTEL MASTER COMPACT HEADER + INTERNAL NAVIGATION */}
<div
  style={{
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "8px",
    padding: "7px 12px",
    marginBottom: "7px",
    background:
      "linear-gradient(90deg, #D7F3EF 0%, #E8F5F4 35%, #FFFFFF 100%)",
    borderLeft: "4px solid #0D9488",
    borderRadius: "8px",
  }}
>
  {/* LEFT: HOTEL MASTER TITLE */}
  <div style={{ flex: "1 1 320px", textAlign: "left" }}>
    <h2
      style={{
        color: "#17324D",
        fontSize: "18px",
        fontWeight: 800,
        margin: 0,
      }}
    >
      HOTEL MASTER
    </h2>

    <p
      style={{
        color: "#64748B",
        fontSize: "13px",
        margin: "3px 0 0",
        lineHeight: 1.5,
      }}
    >
      Register and manage domestic and international hotels, room
      categories, facilities and property information.
    </p>
  </div>

  {/* VERTICAL DIVIDER */}
  <div
    style={{
      width: "1px",
      height: "30px",
      background: "#B8D9D4",
      flexShrink: 0,
    }}
  />

  {/* RIGHT: INTERNAL NAVIGATION */}
  <div
    style={{
  display: "flex",
  alignItems: "center",
  gap: "6px",
  flexWrap: "wrap",
  flexShrink: 0,
  padding: "7px 9px",
  background:
    "linear-gradient(110deg, #D7F3EF 0%, #E5EDF9 55%, #EDE7FA 100%)",
  border: "1px solid #D5E2EE",
  borderRadius: "9px",
}}
  >
    {[
      { id: "domestic-hotels", label: "DOMESTIC HOTELS" },
      { id: "international-hotels", label: "INTERNATIONAL HOTELS" },
      { id: "all-hotels", label: "ALL HOTELS" },
    ].map((tab) => {
      const selected = hotelMasterView === tab.id;

      return (
        <button
          key={tab.id}
          type="button"
          onClick={() => setHotelMasterView(tab.id)}
          style={{
            padding: "7px 11px",
            borderRadius: "7px",
            border: selected
              ? "1px solid #0D9488"
              : "1px solid transparent",
            background: selected ? "#E8F5F3" : "transparent",
            color: selected ? "#0D9488" : "#64748B",
            fontSize: "10px",
            fontWeight: 800,
            whiteSpace: "nowrap",
            cursor: "pointer",
          }}
        >
          {tab.label}
        </button>
      );
    })}
  </div>
</div>





    {/* SELECTED HOTEL DATABASE */}

    {hotelMasterPage === "categories" && (
  <>

<div
  style={{
    padding: "18px",
    background: "#F4F7FB",
    borderRadius: "10px",
    textAlign: "left",
  }}
>
  <div
    style={{
      marginBottom: "16px",
      color: "#17324D",
      fontSize: "15px",
      fontWeight: 800,
    }}
  >
    {hotelMasterView === "domestic-hotels"
      ? "Domestic Accommodation — India"
      : hotelMasterView === "international-hotels"
      ? "International Accommodation — Worldwide"
      : "All Accommodation — Domestic and International"}
  </div>

  <div
    style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
      gap: "14px",
    }}
  >
    {ACCOMMODATION_CATEGORIES.map((category) => (
      <div
  key={category.id}
  onClick={() => {
  // Save the current category's filters before switching
  if (selectedAccommodationCategory?.id) {
    setCategoryPropertyFilters((prev) => ({
      ...prev,
      [selectedAccommodationCategory.id]: {
        search: propertyListSearch,
        status: propertyListStatus,
        state: propertyStateFilter,
        domesticCity: propertyDomesticCityFilter,
        country: propertyCountryFilter,
        internationalCity: propertyInternationalCityFilter,
        classification: propertyClassificationFilter,
      },
    }));
  }

  // Restore the selected category's previously saved filters
  const savedFilters = categoryPropertyFilters[category.id] || {};

  setPropertyListSearch(savedFilters.search || "");
  setPropertyListStatus(savedFilters.status || "all");
  setPropertyStateFilter(savedFilters.state || "");
  setPropertyDomesticCityFilter(savedFilters.domesticCity || "");
  setPropertyCountryFilter(savedFilters.country || "");
  setPropertyInternationalCityFilter(savedFilters.internationalCity || "");
  setPropertyClassificationFilter(savedFilters.classification || "all");

  setSelectedAccommodationCategory(category);
  setHotelFormData({});
  setSavedHotelProperty(null);
  setHotelRoomCategories([]);
  setExpandedHotelRoomCategoryId(null);
  setHotelMasterPage("listing");
}}
  style={{
    background: "#FFFFFF",
    border:
      selectedAccommodationCategory?.id === category.id
        ? "2px solid #0D9488"
        : "1px solid #DCE5ED",
    borderRadius: "10px",
    overflow: "hidden",
    cursor: "pointer",
    transition: "transform 0.2s ease, box-shadow 0.2s ease",
    boxShadow:
      selectedAccommodationCategory?.id === category.id
        ? "0 3px 12px rgba(13,148,136,0.18)"
        : "none",
  }}
>
        {category.image ? (
          <img
            src={category.image}
            alt={category.label}
            style={{
              width: "100%",
              height: "112px",
              objectFit: "cover",
              display: "block",
            }}
          />
        ) : (
          <div
            style={{
              height: "112px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(120deg, #D7F3EF, #E5EDF9)",
              color: "#0D9488",
              fontSize: "30px",
              fontWeight: 800,
            }}
          >
            +
          </div>
        )}

        <div
          style={{
            padding: "11px 10px",
            color: "#17324D",
            fontSize: "13px",
            fontWeight: 750,
            textAlign: "center",
            minHeight: "40px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {category.label}
        </div>
      </div>
    ))}
  </div>
</div>

  </>
)}

{/* SELECTED CATEGORY PANEL */}

{hotelMasterPage === "listing" && selectedAccommodationCategory && (
  <div
  style={{
    marginTop: "6px",
padding: "7px 11px",
    background: "#FFFFFF",
    border: "1px solid #DCE5ED",
    borderLeft: `4px solid ${selectedCategoryTheme?.primary || "#0D9488"}`,
    borderRadius: "9px",
    textAlign: "left",
  }}
>


  {hotelPropertySaveMessage && (
  <div
    style={{
      position: "fixed",
      top: "22px",
      left: "50%",
      transform: "translateX(-50%)",
      zIndex: 99999,
      width: "min(520px, calc(100% - 32px))",
      boxSizing: "border-box",
      padding: "14px 20px",
      borderRadius: "10px",
      background: "linear-gradient(110deg, #047857, #059669)",
      border: "1px solid #6EE7B7",
      color: "#FFFFFF",
      fontSize: "13px",
      fontWeight: 750,
      boxShadow: "0 8px 28px rgba(0,0,0,0.20)",
      textAlign: "center",
    }}
  >
    <span style={{ marginRight: "8px" }}>✓</span>
    {hotelPropertySaveMessage}
  </div>
)}


{hotelPropertySaveError && (
  <div
    style={{
      marginBottom: "12px",
      padding: "12px 15px",
      borderRadius: "7px",
      background: "#FEF2F2",
      border: "1px solid #FECACA",
      color: "#B91C1C",
      fontSize: "13px",
      fontWeight: 700,
    }}
  >
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: "12px",
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        {hotelPropertySaveError}
      </div>
      <button
        type="button"
        onClick={() => setHotelPropertySaveError("")}
        aria-label="Dismiss warning"
        style={{
          flexShrink: 0,
          padding: "4px 12px",
          border: "1px solid #FCA5A5",
          borderRadius: "5px",
          background: "#FFFFFF",
          color: "#B91C1C",
          fontSize: "12px",
          fontWeight: 800,
          cursor: "pointer",
        }}
      >
        OK
      </button>
    </div>
  </div>
)}


    
<div
  style={{
    position: "relative", display: "flex", alignItems: "center",
    justifyContent: "space-between", flexWrap: "wrap", gap: "14px",
    padding: "13px 16px", marginBottom: "9px", overflow: "hidden",
    borderRadius: "13px",
    border: `1px solid ${selectedCategoryTheme?.border || "#CFE1EA"}`,
    background: `linear-gradient(112deg, ${selectedCategoryTheme?.primary || "#173B70"} 0%, ${selectedCategoryTheme?.primary || "#173B70"} 34%, #173B70 72%, #102B46 100%)`,
    boxShadow: "0 5px 16px rgba(20, 55, 83, 0.12)",
  }}
>
  <div aria-hidden="true" style={{ position: "absolute", width: 190, height: 190, borderRadius: "50%", right: 205, top: -125, background: "rgba(255,255,255,.07)", pointerEvents: "none" }} />
  <div style={{ display: "flex", alignItems: "center", gap: "13px", minWidth: 0, flex: "1 1 320px", position: "relative", zIndex: 1 }}>
    <div aria-hidden="true" style={{ width: 48, height: 48, flex: "0 0 48px", display: "grid", placeItems: "center", borderRadius: "13px", background: "linear-gradient(145deg, rgba(255,255,255,.25), rgba(255,255,255,.10))", border: "1px solid rgba(255,255,255,.25)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.18)", color: "#FFFFFF", fontSize: 25 }}>
      {(() => {
        const label = String(selectedAccommodationCategory?.label || "").toLowerCase();
        if (label.includes("hotel")) return "🏨";
        if (label.includes("resort")) return "🏝️";
        if (label.includes("homestay")) return "🏡";
        if (label.includes("villa")) return "🏘️";
        if (label.includes("safari camp")) return "⛺";
        if (label.includes("safari lodge")) return "🌲";
        if (label.includes("guest")) return "🛎️";
        if (label.includes("apartment")) return "🏢";
        if (label.includes("boutique")) return "🏛️";
        if (label.includes("hostel")) return "🛏️";
        return "🧭";
      })()}
    </div>
    <div style={{ minWidth: 0 }}>
      <div style={{ color: "rgba(226,244,250,.78)", fontSize: "9px", fontWeight: 850, letterSpacing: "1.45px", textTransform: "uppercase", marginBottom: 3 }}>ACCOMMODATION DIRECTORY</div>
      <h2 style={{ margin: 0, color: "#FFFFFF", fontSize: "21px", lineHeight: 1.15, fontWeight: 850, letterSpacing: "-.25px" }}>{selectedAccommodationCategory.label}</h2>
      <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap", marginTop: 6 }}>
        <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#65E0C2", boxShadow: "0 0 0 3px rgba(101,224,194,.15)" }} />
        <span style={{ color: "#E0EDF5", fontSize: "11px", fontWeight: 650 }}>{hotelMasterView === "domestic-hotels" ? "Domestic properties" : hotelMasterView === "international-hotels" ? "International properties" : "Domestic & international properties"}</span>
        <span style={{ color: "rgba(255,255,255,.42)", fontSize: 11 }}>•</span>
        <span style={{ color: "#B9D2E1", fontSize: "11px", fontWeight: 600 }}>{hotelMasterView === "domestic-hotels" ? "India" : "Worldwide"}</span>
      </div>
    </div>
  </div>
  <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 15, flexWrap: "wrap", position: "relative", zIndex: 1, flex: "0 1 auto", paddingLeft: 8 }}>
    <button
      type="button"
      onClick={() => {
        setHotelPropertySaveMessage(""); setHotelPropertySaveError(""); setHotelFormData({});
        setSavedHotelProperty(null); setIsEditingHotelProperty(false); setHotelRoomCategories([]);
        setExpandedHotelRoomCategoryId(null); setHotelMasterPage("registration");
      }}
      onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; e.currentTarget.style.textDecorationColor = "#65D6C0"; }}
      onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
      onFocus={(e) => { e.currentTarget.style.textDecoration = "underline"; e.currentTarget.style.textDecorationColor = "#65D6C0"; e.currentTarget.style.outline = "2px solid rgba(101,214,192,.65)"; e.currentTarget.style.outlineOffset = "4px"; }}
      onBlur={(e) => { e.currentTarget.style.textDecoration = "none"; e.currentTarget.style.outline = "none"; }}
      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "6px 1px", minHeight: 34, border: "none", borderRadius: 0, background: "transparent", color: "#FFFFFF", fontSize: 11, fontWeight: 850, letterSpacing: ".1px", cursor: "pointer", whiteSpace: "nowrap", textDecoration: "none", textDecorationColor: "#65D6C0", textUnderlineOffset: "6px", textDecorationThickness: "2px", transition: "color 160ms ease" }}
    >
      <span aria-hidden="true" style={{ color: "#65D6C0", fontSize: 19, lineHeight: 1, fontWeight: 500 }}>＋</span>
      <span>Add New Property</span>
    </button>
    <span aria-hidden="true" style={{ width: 1, height: 27, flex: "0 0 1px", background: "rgba(255,255,255,.34)" }}/>
    <button
      type="button"
      onClick={() => { setSelectedAccommodationCategory(null); setHotelMasterPage("categories"); }}
      onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; e.currentTarget.style.textDecorationColor = "#E8B3B8"; }}
      onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
      onFocus={(e) => { e.currentTarget.style.textDecoration = "underline"; e.currentTarget.style.textDecorationColor = "#E8B3B8"; e.currentTarget.style.outline = "2px solid rgba(232,179,184,.65)"; e.currentTarget.style.outlineOffset = "4px"; }}
      onBlur={(e) => { e.currentTarget.style.textDecoration = "none"; e.currentTarget.style.outline = "none"; }}
      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "6px 1px", minHeight: 34, border: "none", borderRadius: 0, background: "transparent", color: "#E3EAF2", fontSize: 11, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap", textDecoration: "none", textDecorationColor: "#E8B3B8", textUnderlineOffset: "6px", textDecorationThickness: "2px", transition: "color 160ms ease" }}
    >
      <span aria-hidden="true" style={{ color: "#E8B3B8", fontSize: 18, lineHeight: 1 }}>←</span>
      <span>Back to Categories</span>
    </button>
  </div>
</div>


    {/* PROPERTY LIST TOOLBAR */}
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "8px",
padding: "6px 9px",
marginTop: "5px",
marginBottom: "7px",
        background: selectedCategoryTheme?.light || "#F4F7FB",
        border: `1px solid ${selectedCategoryTheme?.border || "#DCE5ED"}`,
        borderRadius: "8px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "30px",
            height: "30px",
            borderRadius: "7px",
            background: selectedCategoryTheme?.primary || "#0D9488",
            color: "#FFFFFF",
            fontSize: "15px",
            fontWeight: 800,
          }}
        >
          ▤
        </span>
        <div>
          <div style={{ color: "#17324D", fontSize: "12px", fontWeight: 850 }}>
            PROPERTY PORTFOLIO
          </div>
          <div
            style={{
              color: selectedCategoryTheme?.primary || "#173B70",
              fontSize: "11px",
              fontWeight: 750,
              marginTop: "4px",
              letterSpacing: "0.1px",
            }}
          >
            {filteredHotelProperties.length} properties registered in this category
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          flexWrap: "wrap",
          flex: "1 1 360px",
          justifyContent: "flex-end",
        }}
      >


                {/* DOMESTIC LOCATION FILTERS */}
        {(hotelMasterView === "domestic-hotels" ||
          hotelMasterView === "all-hotels") && (
          <>
            <div style={{
  width: "2px",
  minWidth: "2px",
  height: "30px",
  flexShrink: 0,
  background: "linear-gradient(180deg, #DCE8F3 0%, #9FB7D0 50%, #DCE8F3 100%)",
  borderRadius: "2px",
  margin: "0 4px",
}}
             />

            <OrbitzSelect
              value={propertyStateFilter}
              onChange={(e) => { setPropertyStateFilter(e.target.value); setPropertyDomesticCityFilter(""); }}
              aria-label="Filter by State or UT"
              style={{
  height: "36px",
  width: "125px",
  padding: "0 9px",
  border: `1px solid ${selectedCategoryTheme?.border || "#C5D5E6"}`,
  borderRadius: "6px",
  outline: "none",
  background: `linear-gradient(135deg, ${selectedCategoryTheme?.light || "#F0F6FC"} 0%, #FFFFFF 100%)`,
  color: "#47627F",
  fontSize: "11px",
  fontWeight: 750,
  cursor: "pointer",
}}
            >
              <option value="">All States / UT</option>
              {[...new Set(
                hotelPropertyRecords
                  .filter((p) => p.propertyScope === "domestic")
                  .map((p) => p.stateProvince)
                  .filter(Boolean)
              )].sort().map((state) => (
                <option key={state} value={state}>{state}</option>
              ))}
            </OrbitzSelect>


            <div
  style={{
    width: "2px",
    minWidth: "2px",
    height: "30px",
    flexShrink: 0,
    background: "linear-gradient(180deg, #DCE8F3 0%, #9FB7D0 50%, #DCE8F3 100%)",
    borderRadius: "2px",
    margin: "0 2px",
  }}
/>


            <OrbitzSelect
              value={propertyDomesticCityFilter}
              onChange={(e) => setPropertyDomesticCityFilter(e.target.value)}
              aria-label="Filter by Domestic City"
              style={{
  height: "36px",
  width: "125px",
  padding: "0 9px",
  border: `1px solid ${selectedCategoryTheme?.border || "#C5D5E6"}`,
  borderRadius: "6px",
  outline: "none",
  background: `linear-gradient(135deg, ${selectedCategoryTheme?.light || "#F0F6FC"} 0%, #FFFFFF 100%)`,
  color: "#47627F",
  fontSize: "11px",
  fontWeight: 750,
  cursor: "pointer",
}}
            >
              <option value="">All Cities</option>
              {[...new Set(
                hotelPropertyRecords
                  .filter((p) => p.propertyScope === "domestic" && (!propertyStateFilter || String(p.stateProvince || "").trim().toLowerCase() === propertyStateFilter.trim().toLowerCase()))
                  .map((p) => String(p.city || "").trim())
                  .filter(Boolean)
              )].sort().map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </OrbitzSelect>
          </>
        )}

        {/* INTERNATIONAL LOCATION FILTERS */}
        {(hotelMasterView === "international-hotels" ||
          hotelMasterView === "all-hotels") && (
          <>
            <div style={{
  width: "2px",
  minWidth: "2px",
  height: "30px",
  flexShrink: 0,
  background: "linear-gradient(180deg, #DCE8F3 0%, #9FB7D0 50%, #DCE8F3 100%)",
  borderRadius: "2px",
  margin: "0 4px",
}}
            />

            <OrbitzSelect
              value={propertyCountryFilter}
              onChange={(e) => setPropertyCountryFilter(e.target.value)}
              aria-label="Filter by Country"
              style={{
  height: "36px",
  width: "125px",
  padding: "0 9px",
  border: `1px solid ${selectedCategoryTheme?.border || "#C5D5E6"}`,
  borderRadius: "6px",
  outline: "none",
  background: `linear-gradient(135deg, ${selectedCategoryTheme?.light || "#F0F6FC"} 0%, #FFFFFF 100%)`,
  color: "#47627F",
  fontSize: "11px",
  fontWeight: 750,
  cursor: "pointer",
}}
            >
              <option value="">All Countries</option>
              {[...new Set(
                hotelPropertyRecords
                  .filter((p) => p.propertyScope === "international")
                  .map((p) => p.country)
                  .filter(Boolean)
              )].sort().map((country) => (
                <option key={country} value={country}>{country}</option>
              ))}
            </OrbitzSelect>


            <div
  style={{
    width: "2px",
    minWidth: "2px",
    height: "30px",
    flexShrink: 0,
    background: "linear-gradient(180deg, #DCE8F3 0%, #9FB7D0 50%, #DCE8F3 100%)",
    borderRadius: "2px",
    margin: "0 2px",
  }}
/>



            <OrbitzSelect
              value={propertyInternationalCityFilter}
              onChange={(e) => setPropertyInternationalCityFilter(e.target.value)}
              aria-label="Filter by International City"
             style={{
  height: "36px",
  width: "125px",
  padding: "0 9px",
  border: `1px solid ${selectedCategoryTheme?.border || "#C5D5E6"}`,
  borderRadius: "6px",
  outline: "none",
  background: `linear-gradient(135deg, ${selectedCategoryTheme?.light || "#F0F6FC"} 0%, #FFFFFF 100%)`,
  color: "#47627F",
  fontSize: "11px",
  fontWeight: 750,
  cursor: "pointer",
}}
            >
              <option value="">All Cities</option>
              {[...new Set(
                hotelPropertyRecords
                  .filter((p) => p.propertyScope === "international")
                  .map((p) => p.city)
                  .filter(Boolean)
              )].sort().map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </OrbitzSelect>
          </>
        )}

        {classificationFilterField && (
          <>
            <div style={{ width: "2px", minWidth: "2px", height: "30px", flexShrink: 0, background: "linear-gradient(180deg, #DCE8F3 0%, #9FB7D0 50%, #DCE8F3 100%)", borderRadius: "2px", margin: "0 2px" }} />
            <OrbitzSelect value={propertyClassificationFilter} onChange={(e) => setPropertyClassificationFilter(e.target.value)} aria-label={`Filter by ${classificationFilterLabel}`} style={{ height: "36px", minWidth: "158px", maxWidth: "220px", padding: "0 9px", border: `1px solid ${selectedCategoryTheme?.border || "#C5D5E6"}`, borderRadius: "6px", outline: "none", background: `linear-gradient(135deg, ${selectedCategoryTheme?.light || "#F0F6FC"} 0%, #FFFFFF 100%)`, color: "#47627F", fontSize: "11px", fontWeight: 750, cursor: "pointer" }}>
              <option value="all">All {classificationFilterLabel}s</option>
              {classificationFilterOptions.map((value) => <option key={value} value={value}>{value}</option>)}
              <option value="__no_classification__">No {classificationFilterLabel} (not entered)</option>
            </OrbitzSelect>
          </>
        )}

        <div style={{
  width: "2px",
  minWidth: "2px",
  height: "30px",
  flexShrink: 0,
  background: "linear-gradient(180deg, #DCE8F3 0%, #9FB7D0 50%, #DCE8F3 100%)",
  borderRadius: "2px",
  margin: "0 4px",
}}
         />



        <input
          type="search"
          value={propertyListSearch}
          onChange={(e) => setPropertyListSearch(e.target.value)}
          placeholder="Search property name / location / ID..."
          aria-label="Search properties"
          style={{
  width: "min(100%, 285px)",
  height: "36px",
  boxSizing: "border-box",
  padding: "0 12px",
  border: `1px solid ${selectedCategoryTheme?.border || "#B8CBE0"}`,
  borderRadius: "6px",
  outline: "none",
  background: `linear-gradient(135deg, ${selectedCategoryTheme?.light || "#F7FAFD"} 0%, #FFFFFF 100%)`,
  color: "#47627F",
  fontSize: "11px",
  fontWeight: 600,
}}
        />
        <OrbitzSelect
          value={propertyListStatus}
          onChange={(e) => setPropertyListStatus(e.target.value)}
          aria-label="Filter properties by status"
          style={{
            height: "36px",
            padding: "0 10px",
            border: `1px solid ${selectedCategoryTheme?.border || "#CBD5E1"}`,
            borderRadius: "6px",
            background: `linear-gradient(135deg, ${selectedCategoryTheme?.light || "#F7FAFD"} 0%, #FFFFFF 100%)`,
            color: "#47627F",
            fontSize: "11px",
            fontWeight: 650,
          }}
        >
          <option value="all">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </OrbitzSelect>
      </div>
    </div>

    {/* PROPERTY LISTINGS — CATEGORY-ADAPTIVE RESULTS TOOLBAR */}
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, margin: "10px 0 12px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
        <span style={{ width: 36, height: 36, display: "grid", placeItems: "center", borderRadius: 10, background: selectedCategoryTheme?.light || "#E8F5F5", color: selectedCategoryTheme?.primary || "#087E8B", border: `1px solid ${selectedCategoryTheme?.border || "#D5E5EA"}`, fontSize: 18, flexShrink: 0 }}>✦</span>
        <div style={{ minWidth: 0 }}>
          <div style={{ color: selectedCategoryTheme?.primary || "#087E8B", fontSize: 15, fontWeight: 900, letterSpacing: ".45px" }}>PROPERTY LISTINGS</div>
          <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap", marginTop: 4 }}>
            <span style={{ color: selectedCategoryTheme?.primary || "#173B70", background: selectedCategoryTheme?.light || "#E8F5F5", border: `1px solid ${selectedCategoryTheme?.border || "#D5E5EA"}`, borderRadius: 6, padding: "4px 8px", fontSize: 12, lineHeight: 1.25, fontWeight: 850, letterSpacing: ".05px" }}>
              Showing {sortedHotelProperties.length === 0 ? 0 : (propertyCardPage - 1) * propertyCardPageSize + 1}–{Math.min(propertyCardPage * propertyCardPageSize, sortedHotelProperties.length)} of {sortedHotelProperties.length} matching properties
            </span>
            <span style={{ color: "#47627F", fontSize: 10, fontWeight: 650 }}>
              {hotelMasterView === "all-hotels" ? "Domestic & International" : hotelMasterView === "international-hotels" ? "International" : "Domestic"}
            </span>
          </div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
        <label style={{ color: "#47627F", fontSize: 11, fontWeight: 700 }}>Sort</label>
        <OrbitzSelect value={propertyCardSort} onChange={(e) => { setPropertyCardSort(e.target.value); setPropertyCardPage(1); }} style={{ height: 34, border: `1px solid ${selectedCategoryTheme?.border || "#CBD5E1"}`, borderRadius: 8, padding: "0 9px", background: selectedCategoryTheme?.light || "#fff", color: "#47627F", fontSize: 11, fontWeight: 650 }}>
          <option value="name-asc">Name: A–Z</option><option value="name-desc">Name: Z–A</option><option value="id-asc">Property ID: A–Z</option><option value="id-desc">Property ID: Z–A</option><option value="city-asc">City: A–Z</option><option value="city-desc">City: Z–A</option><option value="status-asc">Status: A–Z</option><option value="status-desc">Status: Z–A</option>
        </OrbitzSelect>
        <OrbitzSelect value={propertyCardAutoPageSize ? "auto" : String(propertyCardPageSize)} onChange={(e) => { if (e.target.value === "auto") { setPropertyCardAutoPageSize(true); } else { setPropertyCardAutoPageSize(false); setPropertyCardPageSize(Number(e.target.value)); } setPropertyCardPage(1); }} style={{ height: 34, border: `1px solid ${selectedCategoryTheme?.border || "#CBD5E1"}`, borderRadius: 8, padding: "0 9px", background: selectedCategoryTheme?.light || "#fff", color: "#47627F", fontSize: 11, fontWeight: 650 }} aria-label="Properties per page"><option value="auto">Auto · Responsive</option><option value={4}>4 / page</option><option value={6}>6 / page</option><option value={9}>9 / page</option><option value={12}>12 / page</option><option value={18}>18 / page</option></OrbitzSelect>
      </div>
    </div>

    {isLoadingHotelProperties ? <div style={{ padding: 48, textAlign: "center", color: "#64748B" }}>Loading property portfolio…</div> : hotelPropertyLoadError ? <div style={{ padding: 32, textAlign: "center", color: "#B91C1C", background: "#FEF2F2", borderRadius: 12 }}>{hotelPropertyLoadError}</div> : filteredHotelProperties.length === 0 ? <div style={{ padding: 48, textAlign: "center", background: selectedCategoryTheme?.light || "#F5F9FC", border: `1px dashed ${selectedCategoryTheme?.border || "#CBD5E1"}`, borderRadius: 14 }}><div style={{ fontSize: 30, marginBottom: 8 }}>⌂</div><div style={{ color: "#334155", fontWeight: 800, fontSize: 14 }}>No properties found</div><div style={{ color: "#718096", fontSize: 12, marginTop: 5 }}>Try adjusting your search or filters, or add a new property.</div></div> : <>
      <div ref={propertyCardGridRef} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 285px), 1fr))", gap: 14, alignItems: "stretch" }}>
        {paginatedHotelProperties.map((property) => {
          const propertyKey = property.id || property.propertyId;
          const isActive = String(property.status || "Active").toLowerCase() === "active";
          const isDomestic = property.propertyScope === "domestic";
          const classificationField = selectedCategoryFormConfig?.classification;
          let classification = classificationField ? property[classificationField.name] : "";
          if (classification === "Other" && classificationField && property[`${classificationField.name}Custom`]) classification = property[`${classificationField.name}Custom`];
          const unitTypes = [...new Set((property.roomCategories || []).flatMap((room) => [room.roomCategory, room.customRoomCategory, room.accommodationType, room.customAccommodationType, room.unitName, room.villaType, room.customVillaType, room.roomType, room.customRoomType, room.tentType, room.customTentType, room.lodgeUnitType, room.customLodgeUnitType, room.dormitoryType, room.customDormitoryType, room.apartmentType, room.customApartmentType].filter(Boolean).filter((value) => value !== "Other").map((value) => String(value).trim())).filter(Boolean))];
          const isRoomCategoriesExpanded = !!expandedRoomCategories[propertyKey];
          const isAmenitiesExpanded = !!expandedPropertyAmenities[propertyKey];
          const savedAmenities = Array.isArray(property.amenities) ? property.amenities.filter(Boolean) : [];
          const visibleRoomTypes = isRoomCategoriesExpanded ? unitTypes : unitTypes.slice(0, 3);
          const visibleAmenities = isAmenitiesExpanded ? savedAmenities : savedAmenities.slice(0, 4);
          const photoUrl = propertyCardImageUrls[propertyKey];
          const categoryId = String(property.categoryId || selectedAccommodationCategory?.id || "").toLowerCase();
          const art = categoryId.includes("resort") ? "🏝️" : categoryId.includes("home") ? "🏡" : categoryId.includes("villa") ? "🏘️" : categoryId.includes("safari-camp") ? "⛺" : categoryId.includes("safari-lodge") ? "🌲" : categoryId.includes("guest") ? "🛎️" : categoryId.includes("apartment") ? "🏢" : categoryId.includes("boutique") ? "🏛️" : categoryId.includes("hostel") ? "🛏️" : categoryId.includes("other") ? "🏨" : "🏨";
          const ratingMatch = String(classification || "").match(/([1-5])\s*[- ]?\s*star/i);
          const ratingCount = ratingMatch ? Number(ratingMatch[1]) : 0;
          return <React.Fragment key={propertyKey}><article style={{ minWidth: 0, overflow: "hidden", background: "#FFFFFF", border: "1px solid #DCE4EB", borderBottom: "2px solid #C8D4DF", borderRadius: 15, boxShadow: "0 2px 8px rgba(15,45,70,0.035)", transition: "transform .18s ease, box-shadow .18s ease", display: "flex", flexDirection: "column" }}>
            <div style={{ height: 158, position: "relative", overflow: "hidden", background: `linear-gradient(135deg, ${selectedCategoryTheme?.light || "#E4F3F2"}, #EAF0F7)` }}>
              <div aria-label={`${selectedAccommodationCategory?.label || "Accommodation"} illustrated fallback`} style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", overflow: "hidden", background: `radial-gradient(circle at 78% 20%, #FFFFFFB8 0 9%, transparent 10%), linear-gradient(135deg, ${selectedCategoryTheme?.light || "#DDF3F0"}, #EAF0F7)` }}><div style={{ position: "absolute", width: 210, height: 210, borderRadius: "50%", background: "rgba(255,255,255,.48)", right: -45, top: -95 }} /><div style={{ position: "absolute", left: -20, right: -20, bottom: -40, height: 95, borderRadius: "50%", background: "rgba(38,126,139,.10)" }}/><svg viewBox="0 0 420 180" role="img" aria-label={`${selectedAccommodationCategory?.label || "Accommodation"} illustration`} style={{ position: "relative", zIndex: 1, width: "82%", height: "88%", maxHeight: 145, filter: "drop-shadow(0 8px 8px rgba(26,65,85,.13))" }}><path d="M45 145 Q210 125 375 145" fill="none" stroke={selectedCategoryTheme?.primary || "#287F88"} strokeOpacity=".22" strokeWidth="3"/><path d="M112 142V76L210 28L308 76V142Z" fill="#FFFFFF" stroke={selectedCategoryTheme?.primary || "#287F88"} strokeWidth="3" strokeLinejoin="round"/><path d="M92 78L210 18L328 78" fill="none" stroke={selectedCategoryTheme?.primary || "#287F88"} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round"/><path d="M185 142V98Q210 75 235 98V142" fill={selectedCategoryTheme?.light || "#DDF3F0"} stroke={selectedCategoryTheme?.primary || "#287F88"} strokeWidth="3"/><g fill={selectedCategoryTheme?.primary || "#287F88"} opacity=".82"><rect x="135" y="88" width="27" height="25" rx="4"/><rect x="258" y="88" width="27" height="25" rx="4"/></g><g fill="#FFFFFF" opacity=".9"><path d="M141 100h15M264 100h15" stroke="#FFFFFF" strokeWidth="2"/></g><path d="M72 142V105M62 142Q72 112 82 142M348 142V105M338 142Q348 112 358 142" stroke={selectedCategoryTheme?.primary || "#287F88"} strokeWidth="5" strokeLinecap="round" fill="none" opacity=".55"/></svg><div style={{ position: "absolute", left: 14, bottom: 10, color: selectedCategoryTheme?.primary || "#087E8B", fontSize: 9, fontWeight: 850, letterSpacing: 1.2, textTransform: "uppercase" }}>{selectedAccommodationCategory?.label || "Accommodation"}</div></div>{photoUrl && <img src={photoUrl} alt={property.propertyName || "Property"} onClick={() => setPropertyCardImagePreview({ url: photoUrl, title: property.propertyName || "Property photograph" })} title="Click to view photograph" role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPropertyCardImagePreview({ url: photoUrl, title: property.propertyName || "Property photograph" }); } }} onError={(e) => { e.currentTarget.style.display = "none"; }} onMouseEnter={(e) => { if (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) e.currentTarget.style.transform = "scale(1.055)"; }} onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)"; }} style={{ position: "absolute", inset: 0, zIndex: 2, width: "100%", height: "100%", objectFit: "cover", display: "block", cursor: "zoom-in", transform: "scale(1)", transition: "transform 280ms ease", willChange: "transform" }} />}
              {!photoUrl && <div aria-label={`${selectedAccommodationCategory?.label || "Accommodation"} image unavailable`} style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: selectedCategoryTheme?.primary || "#287F88", background: selectedCategoryTheme?.light || "#EAF0F7", fontSize: 11, fontWeight: 750 }}>Property image unavailable</div>}
            </div>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, overflow: "hidden" }}>
            <div style={{ padding: "10px 14px 12px", display: "flex", flexDirection: "column", flex: 1 }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 7, minWidth: 0 }}>
                <div style={{ flex: "1 1 auto", minWidth: 0, color: "#17324D", fontSize: 15, fontWeight: 900, lineHeight: 1.35, letterSpacing: ".1px", overflowWrap: "anywhere" }}>{property.propertyName || property.displayName || "Unnamed Property"}</div>
                <span style={{ flex: "0 0 auto", whiteSpace: "nowrap", padding: "3px 7px", borderRadius: 20, background: isActive ? "#E2F8EC" : "#F1F5F9", color: isActive ? "#167347" : "#64748B", border: `1px solid ${isActive ? "#B9E8CB" : "#DCE3EA"}`, fontSize: 9, lineHeight: 1.2, fontWeight: 850 }}>{property.status || "Active"}</span>
              </div>
              {(property.propertyId || propertyKey) && <div style={{ display: "flex", alignItems: "center", gap: 4, color: "#60758A", fontSize: 10, fontWeight: 700, marginTop: 3 }}><PropertyDetailIcon name="hash" size="11px" color="#7890A8"/>{property.propertyId || propertyKey}</div>}
              {[property.city, isDomestic ? property.stateProvince : property.country].filter(Boolean).length > 0 && <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#294B68", fontSize: 12, fontWeight: 750, marginTop: 9, padding: "7px 9px", borderRadius: 8, background: selectedCategoryTheme?.light || "#F0F7FA", border: `1px solid ${selectedCategoryTheme?.border || "#D8E7EF"}` }}><PropertyDetailIcon name="map-pin" size="15px" color={selectedCategoryTheme?.primary || "#087E8B"}/><span>{[property.city, isDomestic ? property.stateProvince : property.country].filter(Boolean).join(", ")}</span></div>}
              {(classification || (classificationField && selectedAccommodationCategory?.id === "HOTEL")) && <div style={{ marginTop: 10, paddingTop: 9, borderTop: "1px solid #E5EDF3" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#A87516", fontSize: 11, fontWeight: 900, textTransform: "uppercase", letterSpacing: .65 }}>
                  <PropertyDetailIcon name={selectedAccommodationCategory?.id === "HOTEL" ? "star" : "tag"} size="13px" color="#D99A22"/>
                  {selectedAccommodationCategory?.id === "HOTEL" ? "STAR CATEGORY" : (classificationField?.label || "PROPERTY TYPE").toUpperCase()}
                </div>
                {ratingCount > 0 ? <div style={{ display: "flex", alignItems: "center", gap: 2, marginTop: 5 }} aria-label={`${ratingCount} out of 5 stars`}>{[1,2,3,4,5].map((star) => <PropertyDetailIcon key={star} name="star" size="15px" color={star <= ratingCount ? "#D99A22" : "#CBD5E1"} fill={star <= ratingCount ? "#D99A22" : "none"}/>)}</div> : classification ? <div style={{ color: "#60758A", fontSize: 10, fontWeight: 750, marginTop: 5 }}>{classification}</div> : null}
              </div>}
              {unitTypes.length > 0 && <div style={{ marginTop: 9 }}>
                <div style={{ color: "#426887", fontSize: 11, fontWeight: 900, textTransform: "uppercase", letterSpacing: .65, marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}><PropertyDetailIcon name="bed-double" size="14px" color="#477BA5"/>{selectedAccommodationCategory?.id === "HOTEL" ? "ROOM CATEGORIES" : "UNIT CATEGORIES"}{unitTypes.length > 1 ? ` · ${unitTypes.length} TYPES` : ""}</div>
                <div style={{ display: "block", color: "#344B60", fontSize: 10.5, fontWeight: 650, lineHeight: 1.75, overflowWrap: "anywhere" }}>{visibleRoomTypes.map((type, i) => <React.Fragment key={`${type}-${i}`}><span>{type}</span>{i < visibleRoomTypes.length - 1 && <span style={{ color: "#A0ACB8", fontWeight: 700, whiteSpace: "nowrap" }}> · </span>}</React.Fragment>)}{unitTypes.length > 3 && (isRoomCategoriesExpanded ? <button type="button" onClick={() => setExpandedRoomCategories((current) => ({ ...current, [propertyKey]: false }))} style={{ border: "none", background: "transparent", padding: "0 0 0 6px", color: "#477BA5", fontSize: 9.5, fontWeight: 800, cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 2 }} onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }} onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "underline"; }}>Show less</button> : <button type="button" onClick={() => setExpandedRoomCategories((current) => ({ ...current, [propertyKey]: true }))} style={{ border: "none", background: "transparent", padding: "0 0 0 6px", color: "#477BA5", fontSize: 9.5, fontWeight: 800, cursor: "pointer", textDecoration: "none", textUnderlineOffset: 2 }} onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }} onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}>+{unitTypes.length - 3} more</button>)}</div>
              </div>}
              {Array.isArray(property.amenities) && property.amenities.filter(Boolean).length > 0 && <div style={{ marginTop: 9 }}>
                <div style={{ color: "#267E70", fontSize: 11, fontWeight: 900, textTransform: "uppercase", letterSpacing: .65, marginBottom: 7, display: "flex", alignItems: "center", gap: 6 }}><PropertyDetailIcon name="sparkles" size="14px" color="#299B83"/>KEY AMENITIES</div>
                <div style={{ display: "flex", flexWrap: "wrap", columnGap: 13, rowGap: 8 }}>
                  {visibleAmenities.map((amenity, i) => <span key={`${amenity}-${i}`} style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "#344B60", fontSize: 10, fontWeight: 650, lineHeight: 1.35 }}><PropertyDetailIcon name={getPropertyAmenityIcon(amenity)} size="13px" color="#299B83"/>{amenity}</span>)}
                  {savedAmenities.length > 4 && (isAmenitiesExpanded ? <button type="button" onClick={() => setExpandedPropertyAmenities((current) => ({ ...current, [propertyKey]: false }))} style={{ border: "none", background: "transparent", padding: 0, color: "#267E70", fontSize: 9.5, fontWeight: 800, cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 2 }} onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }} onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "underline"; }}>Show less</button> : <button type="button" onClick={() => setExpandedPropertyAmenities((current) => ({ ...current, [propertyKey]: true }))} style={{ border: "none", background: "transparent", padding: 0, color: "#267E70", fontSize: 9.5, fontWeight: 800, cursor: "pointer", textDecoration: "none", textUnderlineOffset: 2 }} onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }} onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}>+{savedAmenities.length - 4} more</button>)}
                </div>
              </div>}
              <div style={{ display: "flex", gap: 7, marginTop: "auto", paddingTop: 12 }}>
                <button type="button" onClick={() => { setSelectedHotelProperty(property); setActivePropertyDetailSection("home"); setHotelMasterPage("details-preview"); }} style={{ flex: 1, height: 36, border: `1px solid ${selectedCategoryTheme?.border || "#C9DDE2"}`, borderRadius: 8, background: selectedCategoryTheme?.light || "#EFF7F7", color: selectedCategoryTheme?.primary || "#087E8B", fontSize: 10, fontWeight: 850, cursor: "pointer" }}>View Property Details →</button>
              </div>
            </div>
            </div>
          </article>
            {propertyCardImagePreview && <div role="dialog" aria-modal="true" aria-label={`${propertyCardImagePreview.title} full-size preview`} onClick={() => setPropertyCardImagePreview(null)} style={{ position: "fixed", inset: 0, zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", padding: 28, background: "rgba(8,18,32,0.88)", backdropFilter: "blur(3px)" }}>
              <button type="button" aria-label="Close photograph preview" onClick={(e) => { e.stopPropagation(); setPropertyCardImagePreview(null); }} style={{ position: "absolute", top: 20, right: 24, width: 42, height: 42, border: "1px solid rgba(255,255,255,0.45)", borderRadius: 22, background: "rgba(255,255,255,0.14)", color: "#FFFFFF", fontSize: 26, lineHeight: 1, cursor: "pointer" }}>×</button>
              <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: "94vw", maxHeight: "90vh", display: "flex", flexDirection: "column", alignItems: "center", gap: 9 }}>
                <img src={propertyCardImagePreview.url} alt={propertyCardImagePreview.title} style={{ display: "block", maxWidth: "94vw", maxHeight: "84vh", width: "auto", height: "auto", objectFit: "contain", borderRadius: 8, boxShadow: "0 18px 55px rgba(0,0,0,0.4)" }}/>
                <div style={{ color: "#FFFFFF", fontSize: 12, fontWeight: 750, textAlign: "center" }}>{propertyCardImagePreview.title}</div>
              </div>
            </div>}
          </React.Fragment>;
        })}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, padding: "14px 2px 2px", color: "#64748B", fontSize: 11 }}>
        <span>Showing {Math.min((propertyCardPage - 1) * propertyCardPageSize + 1, sortedHotelProperties.length)}–{Math.min(propertyCardPage * propertyCardPageSize, sortedHotelProperties.length)} of {sortedHotelProperties.length} properties</span>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}><button type="button" disabled={propertyCardPage <= 1} onClick={() => setPropertyCardPage((page) => Math.max(1, page - 1))} style={{ height: 31, padding: "0 10px", border: "1px solid #CBD5E1", borderRadius: 7, background: propertyCardPage <= 1 ? "#F8FAFC" : "#FFFFFF", color: propertyCardPage <= 1 ? "#CBD5E1" : "#334155", cursor: propertyCardPage <= 1 ? "not-allowed" : "pointer" }}>Previous</button><span style={{ fontWeight: 800, color: "#334155" }}>Page {propertyCardPage} of {propertyCardTotalPages}</span><button type="button" disabled={propertyCardPage >= propertyCardTotalPages} onClick={() => setPropertyCardPage((page) => Math.min(propertyCardTotalPages, page + 1))} style={{ height: 31, padding: "0 10px", border: "1px solid #CBD5E1", borderRadius: 7, background: propertyCardPage >= propertyCardTotalPages ? "#F8FAFC" : "#FFFFFF", color: propertyCardPage >= propertyCardTotalPages ? "#CBD5E1" : "#334155", cursor: propertyCardPage >= propertyCardTotalPages ? "not-allowed" : "pointer" }}>Next</button></div>
      </div>
    </>}

  </div>
)}


{/* PROPERTY DETAILS PAGE — UI PREVIEW ONLY UNTIL DATABASE INTEGRATION */}
{hotelMasterPage === "details-preview" && selectedAccommodationCategory && (
  <div
    className="orbitz-glass-surface"
    style={{
      marginTop: "12px",
      padding: "18px",
      background: "rgba(255,255,255,.12)",
      border: `1px solid ${selectedCategoryTheme?.border || "#DCE5ED"}`,
      borderTop: `5px solid ${selectedCategoryTheme?.primary || "#0D9488"}`,
      borderRadius: "11px",
      textAlign: "left",
    }}
  >
   
    {/* INTEGRATED PROPERTY DETAILS BANNER */}
    <div
      style={{
        position: "relative",
        display: "flex",
        alignItems: "stretch",
        justifyContent: "space-between",
        gap: "18px",
        flexWrap: "wrap",
        minHeight: "190px",
        overflow: "hidden",
        padding: "22px 24px",
        marginBottom: "16px",
        borderRadius: "9px",
        background: `linear-gradient(110deg, ${selectedCategoryTheme?.primary || "#173B70"} 0%, ${selectedCategoryTheme?.primary || "#173B70"} 55%, ${selectedCategoryTheme?.light || "#EEF3FA"} 100%)`,
      }}
    >
      {selectedAccommodationCategory.image && (
        <>
          <img
            src={selectedAccommodationCategory.image}
            alt={selectedAccommodationCategory.label}
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              width: "72%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center",
              opacity: 1,
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
             background: `linear-gradient(90deg,
  ${selectedCategoryTheme?.primary || "#173B70"} 0%,
  ${selectedCategoryTheme?.primary || "#173B70"} 22%,
  ${selectedCategoryTheme?.primary || "#173B70"}CC 38%,
  ${selectedCategoryTheme?.primary || "#173B70"}55 52%,
  transparent 68%
)`,
            }}
          />
        </>
      )}

      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          minWidth: "240px",
          flex: "1 1 300px",
        }}
      >
        <div
          style={{
            color: "#FFFFFF",
            fontSize: "10px",
            fontWeight: 900,
            letterSpacing: "1.2px",
            marginBottom: "7px",
          }}
        >
          {selectedAccommodationCategory.label.toUpperCase()} · PROPERTY DETAILS
        </div>

        <div
          style={{
            color: "#FFFFFF",
            fontSize: "23px",
            fontWeight: 900,
            lineHeight: 1.25,
            textShadow: "0 1px 5px rgba(0,0,0,0.2)",
          }}
        >
          {selectedHotelProperty?.propertyName || selectedHotelProperty?.displayName || "Property Name"}
        </div>

        <div
          style={{
            color: "rgba(255,255,255,0.92)",
            fontSize: "12px",
            fontWeight: 650,
            marginTop: "7px",
          }}
        >
          {[
            selectedHotelProperty?.stateProvince,
            selectedHotelProperty?.city,
            selectedHotelProperty?.country,
          ].filter(Boolean).join(" · ") || "Property location"}
        </div>

        
<div
  style={{
    display: "flex",
    gap: "7px",
    flexWrap: "wrap",
    marginTop: "13px",
  }}
>
  {[
    `ID: ${selectedHotelProperty?.propertyId || "—"}`,
    `CATEGORY: ${selectedAccommodationCategory.label.toUpperCase()}`,
    `STATUS: ${selectedHotelProperty?.status || "Active"}`,
  ].map((item) => {
    const isStatus = item.startsWith("STATUS:");
    const status = (selectedHotelProperty?.status || "Active").toLowerCase();

    const statusColor =
      status === "active" ? "#16A34A" :
      status === "inactive" ? "#DC2626" :
      "#D97706";

    return (
      <span
        key={item.startsWith("STATUS:") ? "property-status" : item}
        style={{
          padding: "6px 9px",
          borderRadius: "6px",
          background: isStatus
            ? statusColor
            : "rgba(255,255,255,0.16)",
          border: "1px solid rgba(255,255,255,0.65)",
          color: "#FFFFFF",
          fontSize: "10px",
          fontWeight: 850,
        }}
      >
        {item}
      </span>
    );
  })}
</div>
    </div>

      
    </div>




    {/* FULL-WIDTH STICKY PROPERTY NAVIGATION + ACTIONS */}
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        gap: "10px",
        flexWrap: "nowrap",
        width: "100%",
        boxSizing: "border-box",
        marginLeft: 0,
        marginTop: "-7px",
        marginBottom: "15px",
        padding: "0 24px",
        minHeight: "62px",
        borderTop: "1px solid rgba(255,255,255,0.16)",
        borderBottom: "1px solid #D7C4D0",
        borderRadius: 0,
        background: "linear-gradient(105deg, #542642 0%, #65304F 52%, #71385D 100%)",
        boxShadow: "0 5px 18px rgba(45, 17, 37, 0.24)",
      }}
    >
      <nav
        aria-label="Property details navigation"
        style={{
          display: "flex",
          alignItems: "stretch",
          flex: "1 1 auto",
          minWidth: 0,
          overflowX: "auto",
          whiteSpace: "nowrap",
          scrollbarWidth: "thin",
          scrollbarColor: "rgba(255,255,255,0.35) transparent",
        }}
      >
        {[
          ["home", "Home"],
          ["01", "Overview"],
          ["02", "Location"],
          ["03", "Contact"],
          ["04", "Rooms & Units"],
          ["05", "Amenities"],
          ["06", "Operations"],
          ["07", "Gallery"],
          ["08", "Status"],
        ].map(([key, label], index) => {
          const isActive = activePropertyDetailSection === key;
          return (
            <button
              key={key}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => setActivePropertyDetailSection(key)}
              style={{
                position: "relative",
                flex: "0 0 auto",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: "62px",
                padding: "0 16px",
                border: "none",
                borderRight: index === 8 ? "none" : "1px solid rgba(255,255,255,0.22)",
                borderBottom: "none",
                borderRadius: 0,
                background: "transparent",
                color: isActive ? "#FFFFFF" : "rgba(255,255,255,0.82)",
                textDecoration: "none",
                fontSize: "12px",
                fontWeight: isActive ? 900 : 700,
                letterSpacing: isActive ? "0.15px" : "0",
                cursor: "pointer",
                transition: "background 160ms ease, color 160ms ease, border-color 160ms ease",
              }}
            >
              <span style={{ display: "inline-block", paddingBottom: "7px", borderBottom: isActive ? "3px solid #D8B66A" : "3px solid transparent" }}>
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: "0 0 auto" }}>
        <button
          type="button"
          onClick={() => {
            if (supplierReturnSupplierId) {
              setHotelMasterPage("categories");
              setActiveSection("hotel-suppliers");
            } else {
              setHotelMasterPage("listing");
            }
          }}
          style={{
            padding: "8px 2px",
            border: "none",
            borderRadius: 0,
            background: "transparent",
            color: "#F4E8EF",
            fontSize: "11px",
            fontWeight: 800,
            letterSpacing: "0.2px",
            whiteSpace: "nowrap",
            cursor: "pointer",
            textDecoration: "none",
            textUnderlineOffset: "5px",
            textDecorationThickness: "2px",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }}
          onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
          onFocus={(e) => { e.currentTarget.style.textDecoration = "underline"; e.currentTarget.style.outline = "2px solid rgba(244,232,239,.55)"; e.currentTarget.style.outlineOffset = "4px"; }}
          onBlur={(e) => { e.currentTarget.style.textDecoration = "none"; e.currentTarget.style.outline = "none"; }}
        >
          {supplierReturnSupplierId ? "← BACK TO SUPPLIER DETAILS" : "← BACK TO DIRECTORY"}
        </button>

        <div
          aria-hidden="true"
          style={{
            width: "1px",
            height: "30px",
            flex: "0 0 1px",
            background: "rgba(255,255,255,0.38)",
          }}
        />

        <details style={{ position: "relative", flex: "0 0 auto" }}>
          <summary
            aria-label="Property actions"
            title="Property actions"
            style={{
              width: "40px",
              height: "40px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              listStyle: "none",
              border: "none",
              borderRadius: 0,
              background: "transparent",
              color: "#F4E8EF",
              cursor: "pointer",
              fontSize: "25px",
              fontWeight: 800,
              lineHeight: 1,
              letterSpacing: "1px",
              userSelect: "none",
            }}
          >
            ⋮
          </summary>
          <div
            style={{
              position: "absolute",
              top: "calc(100% + 8px)",
              right: 0,
              zIndex: 100,
              minWidth: "190px",
              padding: "6px",
              border: "1px solid #E3D6DF",
              borderRadius: "10px",
              background: "#FFFFFF",
              boxShadow: "0 12px 28px rgba(35,18,31,0.22)",
            }}
          >
            <button
              type="button"
              onClick={(event) => {
                event.currentTarget.closest("details")?.removeAttribute("open");
                handleEditHotelProperty();
              }}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "10px 11px",
                border: "none",
                borderRadius: "7px",
                background: "transparent",
                color: "#334155",
                textAlign: "left",
                fontSize: "12px",
                fontWeight: 750,
                cursor: "pointer",
              }}
            >
              <span style={{ color: "#3478C8", fontSize: "15px" }}>✎</span>
              Edit Property
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={(event) => {
                  event.currentTarget.closest("details")?.removeAttribute("open");
                  handleDeleteHotelProperty(selectedHotelProperty);
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "10px 11px",
                  border: "none",
                  borderRadius: "7px",
                  background: "transparent",
                  color: "#B91C1C",
                  textAlign: "left",
                  fontSize: "12px",
                  fontWeight: 750,
                  cursor: "pointer",
                }}
              >
                <span style={{ fontSize: "15px" }}>⌫</span>
                Delete Property
              </button>
            )}
          </div>
        </details>
      </div>
    </div>

{activePropertyDetailSection === "home" && (
  <div style={{ display: "grid", gap: "15px", marginBottom: "16px" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: "12px", flexWrap: "wrap" }}>
      <div><div style={{ color: selectedCategoryTheme?.primary || "#173B70", fontSize: "19px", fontWeight: 900 }}>Property at a glance</div><div style={{ color: "#64748B", fontSize: "12px", marginTop: "4px" }}>A quick overview of this property. Select a section below to explore its details.</div></div>
      <span style={{ color: "#64748B", fontSize: "11px", fontWeight: 750 }}>{selectedAccommodationCategory.label} · Property profile</span>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "10px" }}>
      {[
        { label: "Accommodation Units", value: (selectedHotelProperty?.roomCategories || []).length, icon: "bed-double", accent: "#8958C5", tint: "#F3EDFC", text: "#68439B" },
        { label: "Property Photos", value: (selectedHotelProperty?.photos || []).length, icon: "images", accent: "#D18A32", tint: "#FFF5E5", text: "#93621E" },
        { label: "Amenities", value: (selectedHotelProperty?.amenities || []).length, icon: "sparkles", accent: "#159B83", tint: "#E7F7F2", text: "#117761" },
        { label: "Property Status", value: selectedHotelProperty?.status || "Active", icon: "badge-check", accent: "#E07855", tint: "#FFF0EA", text: "#A94F35" },
      ].map((item) => <div key={item.label} aria-label={`${item.label}: ${item.value}`} style={{ display: "flex", alignItems: "center", gap: "12px", minHeight: "76px", padding: "14px", textAlign: "left", border: `1px solid ${item.accent}35`, borderRadius: "12px", background: item.tint, cursor: "default", userSelect: "text", boxShadow: "0 3px 12px rgba(15,35,60,.045)" }}><span style={{ display: "grid", flex: "0 0 auto", placeItems: "center", width: "42px", height: "42px", borderRadius: "11px", background: "#FFFFFFCC", color: item.accent }}><PropertyDetailIcon name={item.icon} size="20px" color={item.accent}/></span><span style={{ minWidth: 0 }}><strong style={{ display: "block", color: item.text, fontSize: "21px", lineHeight: 1.15, fontWeight: 900 }}>{item.value}</strong><small style={{ display: "block", marginTop: "4px", color: item.text, opacity: .88, fontSize: "10px", fontWeight: 800, lineHeight: 1.3 }}>{item.label}</small></span></div>)}
    </div>
    <div style={{ padding: "15px", border: `1px solid ${selectedCategoryTheme?.border || "#DCE5ED"}`, borderRadius: "11px", background: selectedCategoryTheme?.light || "#F7FAFC" }}>
      <div style={{ color: "#263746", fontSize: "13px", fontWeight: 850, marginBottom: "10px" }}>Explore property information</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "8px" }}>
        {[["01","Overview","building-2"],["02","Location","map-pin"],["03","Contact","phone"],["04","Rooms & Units","bed-double"],["05","Amenities","sparkles"],["06","Operations","clipboard-check"],["07","Property Gallery","images"],["08","Status","badge-check"]].map(([key,label,iconName]) => <button key={key} type="button" onClick={() => setActivePropertyDetailSection(key)} style={{ display: "flex", alignItems: "center", gap: "9px", padding: "11px", border: "1px solid #D8E2EE", borderRadius: "8px", background: "#FFFFFF", color: "#263746", fontSize: "11px", fontWeight: 800, cursor: "pointer", textAlign: "left" }}><PropertyDetailIcon name={iconName} size="16px" color={selectedCategoryTheme?.primary || "#173B70"}/>{label}<span aria-hidden="true" style={{ marginLeft: "auto", display: "grid", flex: "0 0 auto", placeItems: "center", width: "27px", height: "27px", borderRadius: "50%", background: "#EAF1FA", color: "#214D82", fontSize: "19px", fontWeight: 900, lineHeight: 1, transition: "transform 160ms ease, background 160ms ease" }}>→</span></button>)}
      </div>
    </div>
  </div>
)}

{[
  { number: "01", title: "BASIC PROPERTY DETAILS", note: "Property identification and category-specific details." },
  { number: "02", title: "LOCATION DETAILS", note: "Domestic: State / UT and City. International: Country and City. Full address and postal details." },
  { number: "03", title: "CONTACT DETAILS", note: "Reservation contact person, phone, WhatsApp, email and website." },
  { number: "04", title: "ACCOMMODATION UNITS", note: "Category-specific room, villa, tent, apartment, dormitory or other unit details, capacities and room facilities." },
  { number: "05", title: "PROPERTY AMENITIES & FACILITIES", note: "Property amenities and additional facilities." },
  { number: "06", title: "PROPERTY OPERATIONAL DETAILS", note: "Check-in / check-out timings and other operational information." },
  { number: "07", title: "PROPERTY PHOTOS", note: "Property gallery with image preview. Individual room or unit photos will remain with their respective units." },
  { number: "08", title: "PROPERTY STATUS", note: "Active / Inactive status and record information." },

].filter((section) => {
  if (activePropertyDetailSection === "home") return false;
  return section.number === activePropertyDetailSection;
}).map((section) => (
  <div
    key={section.number}
    id={`hotel-property-section-${section.number}`}
    
style={{
  scrollMarginTop: "82px",
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: section.number === "01" ? "12px" : "12px",
  alignItems: section.number === "01" ? "stretch" : "center",
  padding: "12px 14px",
  marginBottom: "9px",
  border: `1px solid ${selectedCategoryTheme?.border || "#DCE5ED"}`,
  borderLeft: `4px solid ${selectedCategoryTheme?.primary || "#0D9488"}`,
  borderRadius: "7px",
  background: selectedCategoryTheme?.light || "#F7FAFC",
}}

  >
    <div
      
style={{
  display: "inline-flex",
  alignItems: "center",
  width: "fit-content",
  maxWidth: "100%",
  padding: "8px 14px 8px 10px",
  borderRadius: "6px",
  background: `linear-gradient(90deg, ${selectedCategoryTheme?.primary || "#0D9488"} 0%, ${selectedCategoryTheme?.primary || "#0D9488"} 78%, ${selectedCategoryTheme?.light || "#F1F5F9"} 100%)`,
  color: "#FFFFFF",
  fontSize: "11px",
  fontWeight: 900,
}}

    >
      {section.number === "04"
  ? selectedHotelProperty?.categoryId === "RESORT"
    ? "RESORT ACCOMMODATION CATEGORIES"
    : selectedHotelProperty?.categoryId === "VILLA"
    ? "VILLA ACCOMMODATION CATEGORIES"
    : selectedHotelProperty?.categoryId === "HOMESTAY"
    ? "HOMESTAY ROOM CATEGORIES"
    : selectedHotelProperty?.categoryId === "SAFARI_CAMP"
    ? "TENT / CAMP ACCOMMODATION CATEGORIES"
    : selectedHotelProperty?.categoryId === "SAFARI_LODGE"
    ? "LODGE ACCOMMODATION CATEGORIES"
    : selectedHotelProperty?.categoryId === "GUEST_HOUSE"
    ? "GUEST HOUSE ROOM CATEGORIES"
    : selectedHotelProperty?.categoryId === "SERVICED_APARTMENT"
    ? "APARTMENT CATEGORIES"
    : selectedHotelProperty?.categoryId === "BOUTIQUE_STAY"
    ? "BOUTIQUE ACCOMMODATION CATEGORIES"
    : selectedHotelProperty?.categoryId === "HOSTEL"
    ? "DORMITORY / PRIVATE ROOM CATEGORIES"
    : selectedHotelProperty?.categoryId === "OTHER"
    ? "ACCOMMODATION CATEGORIES"
    : "ROOM CATEGORIES"
  : section.title}
    </div>

   


{section.number === "01" ? (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", columnGap: "28px", rowGap: "22px", width: "100%", padding: "4px 2px" }}>
    {[
      { name: "propertyName", label: "Property Name", icon: "building-2", group: "identity" },
      { name: "displayName", label: "Display Name", icon: "badge-check", group: "identity" },
      ...(selectedCategoryFormConfig?.classification ? [{ ...selectedCategoryFormConfig.classification, group: "classification" }] : []),
      ...(selectedCategoryFormConfig?.fields || []).map((field) => ({ ...field, group: "details" })),
    ].filter((field) => {
      const value = selectedHotelProperty?.[field.name];
      return value !== undefined && value !== null && value !== "" && !(Array.isArray(value) && value.length === 0);
    }).map((field) => {
      const storedValue = selectedHotelProperty[field.name];
      const customValue = selectedHotelProperty[`${field.name}Custom`];
      const hasOtherSelection = Array.isArray(storedValue) ? storedValue.includes("Other") : storedValue === "Other";
      let value = storedValue;
      if (customValue && hasOtherSelection) {
        value = Array.isArray(storedValue)
          ? [...storedValue.filter((item) => item !== "Other" && item !== "Custom"), customValue]
          : customValue;
      }
      const isRating = /star.*rating|rating/i.test(field.label || field.name);
      const ratingMatch = String(Array.isArray(value) ? value.join(" ") : value).match(/\d+/);
      const ratingCount = ratingMatch ? Math.max(0, Math.min(5, Number(ratingMatch[0]))) : 0;
      const label = field.label || field.name;
      const iconName = field.icon || (/name/i.test(label) ? "building-2" : /type|category|classification/i.test(label) ? "badge-check" : /room|unit/i.test(label) ? "bed-double" : /conference|meeting/i.test(label) ? "presentation" : /description/i.test(label) ? "clipboard-check" : "badge-check");
      const accent = selectedCategoryTheme?.primary || "#159F98";
      const isWide = field.type === "multiselect" || /conference|facilit|amenit|description/i.test(label);
      return (
        <div key={field.name} style={{ gridColumn: isWide ? "1 / -1" : "auto", minWidth: 0, padding: "2px 0 5px", borderBottom: "1px solid #E9EEF2" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "9px", marginBottom: "9px" }}>
            {isRating ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "2px" }} aria-label={`${ratingCount} out of 5 stars`}>
                {[1,2,3,4,5].map((star) => <PropertyDetailIcon key={star} name="star" size="16px" color={star <= ratingCount ? "#D99A22" : "#CBD5E1"} fill={star <= ratingCount ? "#D99A22" : "none"}/>)}
              </span>
            ) : (
              <span style={{ display: "inline-flex", alignItems: "center", color: accent }}><PropertyDetailIcon name={iconName} size="17px" color={accent}/></span>
            )}
            <span style={{ color: accent, fontSize: "10px", fontWeight: 800, letterSpacing: "0.45px", textTransform: "uppercase", overflowWrap: "anywhere" }}>{label}</span>
          </div>
          <div style={{ color: "#202B36", fontSize: "14px", lineHeight: 1.5, fontWeight: 600, overflowWrap: "anywhere", paddingLeft: isRating ? "0" : "26px" }}>
            {Array.isArray(value) ? value.join(", ") : String(value)}
          </div>
        </div>
      );
    })}
    {selectedHotelProperty?.propertyDescription && (
      <div style={{ gridColumn: "1 / -1", padding: "2px 0 8px", borderBottom: "1px solid #E9EEF2" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "9px", marginBottom: "9px", color: selectedCategoryTheme?.primary || "#159F98" }}>
          <PropertyDetailIcon name="clipboard-check" size="17px" color={selectedCategoryTheme?.primary || "#159F98"}/>
          <span style={{ fontSize: "10px", fontWeight: 800, letterSpacing: "0.45px", textTransform: "uppercase" }}>Property Description</span>
        </div>
        <div style={{ color: "#202B36", fontSize: "13px", lineHeight: 1.6, paddingLeft: "26px" }}>{selectedHotelProperty.propertyDescription}</div>
      </div>
    )}
    {!selectedHotelProperty?.propertyName && <div style={{ gridColumn: "1 / -1", color: "#64748B", fontSize: "11px" }}>No basic property information available.</div>}
  </div>

 ) : section.number === "02" ? (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "10px", width: "100%", alignItems: "stretch" }}>
    {[
      ["country", "Country", "globe-2"],
      ["stateProvince", "State / Province / Region", "map"],
      ["city", "City", "building-2"],
      ["area", "Area / Locality", "map-pin"],
      ["postalCode", "Postal Code", "mailbox"],
    ].filter(([name]) => selectedHotelProperty?.[name]).map(([name, label, iconName]) => (
      <div key={name} style={{ display: "flex", alignItems: "flex-start", gap: "11px", minWidth: 0, padding: "12px 13px", border: "1px solid #DCE5ED", borderRadius: "10px", background: "rgba(255,255,255,.82)" }}>
        <span style={{ display: "grid", placeItems: "center", flex: "0 0 30px", width: "30px", height: "30px", borderRadius: "8px", background: selectedCategoryTheme?.light || "#EAF5F3", color: selectedCategoryTheme?.primary || "#159F98" }}>
          <PropertyDetailIcon name={iconName} size="18px" color={selectedCategoryTheme?.primary || "#159F98"}/>
        </span>
        <div style={{ minWidth: 0, paddingTop: "1px" }}>
          <div style={{ color: "#536477", fontSize: "10px", fontWeight: 800, letterSpacing: ".35px", textTransform: "uppercase", lineHeight: 1.35 }}>{label}</div>
          <div style={{ color: "#202B36", fontSize: "13px", lineHeight: 1.4, fontWeight: 700, overflowWrap: "anywhere", marginTop: "5px" }}>{String(selectedHotelProperty[name])}</div>
        </div>
      </div>
    ))}
    {selectedHotelProperty?.fullAddress && (
      <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "flex-start", gap: "11px", minWidth: 0, padding: "12px 13px", border: "1px solid #DCE5ED", borderRadius: "10px", background: "rgba(255,255,255,.82)" }}>
        <span style={{ display: "grid", placeItems: "center", flex: "0 0 30px", width: "30px", height: "30px", borderRadius: "8px", background: "#FFF5DF", color: "#D49A24" }}><PropertyDetailIcon name="map-pinned" size="18px" color="#D49A24"/></span>
        <div style={{ minWidth: 0 }}>
          <div style={{ color: "#536477", fontSize: "10px", fontWeight: 800, letterSpacing: ".35px", textTransform: "uppercase" }}>Full Address</div>
          <div style={{ color: "#202B36", fontSize: "13px", lineHeight: 1.45, fontWeight: 700, overflowWrap: "anywhere", marginTop: "5px" }}>{selectedHotelProperty.fullAddress}</div>
        </div>
      </div>
    )}
    {selectedHotelProperty?.googleMapsLocation && (
      <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "flex-start", gap: "11px", minWidth: 0, padding: "12px 13px", border: "1px solid #DCE5ED", borderRadius: "10px", background: "rgba(255,255,255,.82)" }}>
        <span style={{ display: "grid", placeItems: "center", flex: "0 0 30px", width: "30px", height: "30px", borderRadius: "8px", background: "#EAF2FF", color: "#2874C8" }}><PropertyDetailIcon name="link" size="18px" color="#2874C8"/></span>
        <div style={{ minWidth: 0 }}>
          <div style={{ color: "#536477", fontSize: "10px", fontWeight: 800, letterSpacing: ".35px", textTransform: "uppercase" }}>Google Maps Location</div>
          <a href={selectedHotelProperty.googleMapsLocation} target="_blank" rel="noreferrer" style={{ display: "inline-block", marginTop: "5px", color: "#17549A", fontSize: "13px", lineHeight: 1.45, fontWeight: 700, overflowWrap: "anywhere", textDecoration: "underline", textUnderlineOffset: "3px" }}>{selectedHotelProperty.googleMapsLocation}</a>
        </div>
      </div>
    )}
    {(selectedHotelProperty?.fullAddress || selectedHotelProperty?.city || selectedHotelProperty?.googleMapsLocation) && (
      <>
        <div style={{ gridColumn: "1 / -1", overflow: "hidden", border: "1px solid #CFEBDD", borderRadius: "10px", background: "linear-gradient(110deg, #E8F8F0 0%, #F4FCF8 100%)", padding: "13px 15px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "14px", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "11px", minWidth: 0, flex: "1 1 280px" }}>
              <PropertyDetailIcon name="map" size="22px" color="#159B78"/>
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: "block", color: "#18352D", fontSize: "14px" }}>Property Location Map</strong>
                <div style={{ color: "#536477", fontSize: "12px", lineHeight: 1.45, marginTop: "5px", overflowWrap: "anywhere" }}>{selectedHotelProperty?.fullAddress || [selectedHotelProperty?.city, selectedHotelProperty?.stateProvince, selectedHotelProperty?.country].filter(Boolean).join(", ")}</div>
              </div>
            </div>

          </div>
        </div>
        <div style={{ gridColumn: "1 / -1", overflow: "hidden", border: "1px solid #DCE5ED", borderRadius: "10px", background: "#FFFFFF", marginTop: "2px" }}>
          <iframe title="Property location map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://www.google.com/maps?q=${encodeURIComponent(selectedHotelProperty?.fullAddress || [selectedHotelProperty?.city, selectedHotelProperty?.stateProvince, selectedHotelProperty?.country].filter(Boolean).join(", "))}&output=embed`} style={{ display: "block", width: "100%", height: "260px", border: 0 }}/>
        </div>
      </>
    )}
    {!( ["country", "stateProvince", "city", "area", "postalCode", "fullAddress", "googleMapsLocation"].some((name) => selectedHotelProperty?.[name])) && <div style={{ gridColumn: "1 / -1", color: "#64748B", fontSize: "11px" }}>No location information available.</div>}
  </div>

) : section.number === "03" ? (
  <div style={{ display: "grid", gap: "14px", width: "100%" }}>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", padding: "15px 17px", borderRadius: "12px", background: `linear-gradient(115deg, ${selectedCategoryTheme?.light || "#EEF3FA"} 0%, #FFFFFF 78%)`, border: `1px solid ${selectedCategoryTheme?.border || "#DCE5ED"}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <span style={{ display: "grid", placeItems: "center", width: "46px", height: "46px", borderRadius: "13px", background: selectedCategoryTheme?.primary || "#173B70", color: "#FFFFFF" }}><PropertyDetailIcon name="contact-round" size="22px" color="#FFFFFF"/></span>
        <span><strong style={{ display: "block", color: "#263746", fontSize: "15px" }}>Stay connected</strong><small style={{ display: "block", color: "#64748B", fontSize: "11px", marginTop: "3px" }}>Property reservation and communication details</small></span>
      </div>
      <span style={{ padding: "6px 10px", borderRadius: "20px", background: "#FFFFFF", border: `1px solid ${selectedCategoryTheme?.border || "#DCE5ED"}`, color: selectedCategoryTheme?.primary || "#173B70", fontSize: "10px", fontWeight: 800 }}>CONTACT DIRECTORY</span>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(235px,1fr))", gap: "12px", width: "100%" }}>
      {[
        {name:"contactPerson",label:"Reservation Contact Person",icon:"user-round",kind:"person",hint:"Primary property contact"},
        {name:"contactPhone",label:"Contact Phone",icon:"phone",kind:"phone",hint:"Call the property"},
        {name:"whatsappNumber",label:"WhatsApp Number",icon:"message-circle",kind:"whatsapp",hint:"Start a WhatsApp conversation"},
        {name:"email",label:"Email Address",icon:"mail",kind:"email",hint:"Send an email"},
        {name:"website",label:"Website",icon:"globe",kind:"website",hint:"Visit property website"},
      ].filter((field) => selectedHotelProperty?.[field.name]).map((field) => {
        const value = String(selectedHotelProperty[field.name]);
        const phoneValue = value.replace(/[^+0-9]/g, "");
        const href = field.kind === "email" ? `mailto:${value}` :
          field.kind === "phone" ? `tel:${phoneValue}` :
          field.kind === "whatsapp" ? `https://wa.me/${phoneValue.replace(/^\+/, "")}` :
          field.kind === "website" ? (/^https?:\/\//i.test(value) ? value : `https://${value}`) : "";
        return (
          <div key={field.name} style={{ display: "flex", flexDirection: "column", gap: "12px", minWidth: 0, padding: "16px", border: "1px solid #E2EAF2", borderRadius: "12px", background: "#FFFFFF", boxShadow: "0 5px 16px rgba(15,35,60,.055)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "11px" }}>
              <span style={{ display: "grid", placeItems: "center", width: "42px", height: "42px", flex: "0 0 42px", borderRadius: "12px", background: selectedCategoryTheme?.light || "#EEF3FA", color: selectedCategoryTheme?.primary || "#173B70" }}><PropertyDetailIcon name={field.icon} size="20px"/></span>
              <span style={{ minWidth: 0 }}><small style={{ display: "block", color: "#718096", fontSize: "9px", fontWeight: 850, letterSpacing: ".45px", textTransform: "uppercase" }}>{field.label}</small><strong style={{ display: "block", color: "#263746", fontSize: "13px", marginTop: "4px", overflowWrap: "anywhere" }}>{value}</strong></span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", paddingTop: "9px", borderTop: "1px solid #EDF1F5" }}>
              <small style={{ color: "#94A3B8", fontSize: "10px" }}>{field.hint}</small>
              {href && <a href={href} target={field.kind === "website" || field.kind === "whatsapp" ? "_blank" : undefined} rel="noreferrer" style={{ flex: "0 0 auto", padding: "6px 9px", borderRadius: "7px", background: selectedCategoryTheme?.light || "#EEF3FA", color: selectedCategoryTheme?.primary || "#173B70", fontSize: "10px", fontWeight: 850, textDecoration: "none" }}>{field.kind === "email" ? "EMAIL ↗" : field.kind === "website" ? "VISIT ↗" : field.kind === "whatsapp" ? "WHATSAPP ↗" : "CALL ↗"}</a>}
            </div>
          </div>
        );
      })}
      {!(["contactPerson","contactPhone","whatsappNumber","email","website"].some((name) => selectedHotelProperty?.[name])) && <div style={{ gridColumn: "1 / -1", padding: "24px", border: "1px dashed #CBD5E1", borderRadius: "12px", background: "#FFFFFF", color: "#64748B", textAlign: "center", fontSize: "12px" }}>No contact information has been recorded for this property.</div>}
    </div>
  </div>

) : section.number === "04" ? (
  <div style={{ display: "grid", gap: "16px", width: "100%" }}>
    {(selectedHotelProperty?.roomCategories || []).map((room, index) => {
      const labels = {
        roomCategory: "Room Category", accommodationType: "Accommodation Type", villaType: "Villa Type", roomType: "Room Type", tentType: "Tent Type", lodgeUnitType: "Lodge Unit Type", dormitoryType: "Dormitory Type", apartmentType: "Apartment Type", unitName: "Unit Name", roomCount: "Room Count", numberOfRooms: "Number of Rooms", numberOfUnits: "Number of Units", roomNames: "Room / Unit Names", bedrooms: "Bedrooms", bedroomsPerVilla: "Bedrooms per Villa", bedroomsPerUnit: "Bedrooms per Unit", bedsPerDormitory: "Beds per Dormitory", bedsPerTent: "Beds per Tent", bedConfiguration: "Bed Configuration", customBedConfiguration: "Other Bed Configuration", maximumAdults: "Maximum Adults", maximumChildren: "Maximum Children", extraBedAvailable: "Extra Bed Availability", bathroomType: "Bathroom Type", privateBathroom: "Private Bathroom", kitchenType: "Kitchen Type", poolType: "Pool Type", poolAccess: "Pool Access", mealPlans: "Meal Plans", customMealPlan: "Custom Meal Plan", amenities: "Unit Amenities / Facilities", customAmenities: "Other Amenities", description: "Unit Description", roomDescription: "Room Description"
      };
      const customMap = { roomCategory: "customRoomCategory", accommodationType: "customAccommodationType", villaType: "customVillaType", roomType: "customRoomType", tentType: "customTentType", lodgeUnitType: "customLodgeUnitType", dormitoryType: "customDormitoryType", apartmentType: "customApartmentType", bedConfiguration: "customBedConfiguration", mealPlans: "customMealPlan", amenities: "customAmenities", bathroomType: "customBathroomType", kitchenType: "customKitchenType" };
      const fields = Object.entries(labels).map(([name,label]) => {
        let value = room[name];
        if (Array.isArray(value)) value = value.filter((item) => item !== "Other" && item !== "Custom").join(", ");
        const custom = customMap[name] ? room[customMap[name]] : "";
        if (custom && name === "roomCategory" && room[name] === "Other") {
          // For a custom Room Category, display only the entered category name.
          value = custom;
        } else if (custom && (room[name] === "Other" || room[name] === "Custom" || (Array.isArray(room[name]) && room[name].some((item) => ["Other","Custom"].includes(item))))) {
          value = value ? `${value}, ${custom}` : custom;
        }
        return value === undefined || value === null || value === "" ? null : { name, label, value: String(value) };
      }).filter(Boolean);
      const title = room.customRoomCategory || room.customAccommodationType || room.customVillaType || room.customRoomType || room.customTentType || room.customLodgeUnitType || room.customDormitoryType || room.customApartmentType || room.roomCategory || room.accommodationType || room.villaType || room.roomType || room.tentType || room.lodgeUnitType || room.dormitoryType || room.apartmentType || room.unitName || `Accommodation Unit ${index + 1}`;
      const photos = Array.isArray(room.photos) ? room.photos : [];
      const photoUrl = (photo) => photo?.previewUrl || (photo?.driveFileId ? hotelPhotoPreviewUrls[photo.driveFileId] : "") || photo?.url || photo?.downloadURL || photo?.photoURL || "";
      const amenitiesField = fields.find((field) => field.name === "amenities");
      const amenities = amenitiesField ? amenitiesField.value.split(/,\s*/).filter(Boolean) : [];
      const detailFields = fields.filter((field) => !["description","roomDescription","amenities","customAmenities"].includes(field.name));
      const iconFor = (name) => /bed|bedroom|adult|child|guest/i.test(name) ? "bed-double" : /bath|toilet/i.test(name) ? "bath" : /kitchen|meal|food/i.test(name) ? "utensils" : /pool/i.test(name) ? "waves" : /room|unit|count|number/i.test(name) ? "door-open" : /size|area/i.test(name) ? "ruler" : "check-circle-2";
      return (
        <article key={room.id || index} style={{ display: "grid", gridTemplateColumns: "minmax(250px, .95fr) minmax(0, 1.2fr)", gap: "18px", padding: "16px", border: `1px solid ${selectedCategoryTheme?.border || "#DCE5ED"}`, borderRadius: "13px", background: "#FFFFFF", boxShadow: "0 5px 18px rgba(15,35,60,.06)" }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", marginBottom: "10px" }}><strong style={{ color: selectedCategoryTheme?.primary || "#173B70", fontSize: "11px", letterSpacing: ".5px" }}>UNIT {String(index + 1).padStart(2,"0")} · PHOTO GALLERY</strong><span style={{ color: "#64748B", fontSize: "10px" }}>{photos.length} photos</span></div>
            <div style={{ display: "flex", gap: "9px", overflowX: "auto", paddingBottom: "8px", scrollSnapType: "x mandatory" }}>
              {photos.length ? photos.map((photo, photoIndex) => <div key={`${photo.driveFileId || photo.name || "photo"}-${photoIndex}`} style={{ flex: "0 0 88%", minWidth: "215px", scrollSnapAlign: "start", overflow: "hidden", border: "1px solid #DCE5ED", borderRadius: "9px", background: "#F1F5F9" }}>{photoUrl(photo) ? <img src={photoUrl(photo)} alt={photo.name || `${title} photo ${photoIndex+1}`} onClick={() => window.open(photoUrl(photo),"_blank")} style={{ width: "100%", height: "220px", display: "block", objectFit: "cover", cursor: "zoom-in" }}/> : <div style={{ height: "220px", display: "grid", placeItems: "center", color: "#64748B", fontSize: "11px" }}><PropertyDetailIcon name="image-off" size="24px"/>Preview unavailable</div>}<div style={{ padding: "6px 8px", fontSize: "10px", color: "#526579", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{photo.name || `Photo ${photoIndex+1}`}</div></div>) : <div style={{ height: "220px", width: "100%", display: "grid", placeItems: "center", border: "1px dashed #B8C7D8", borderRadius: "9px", background: "#F7FAFC", color: "#64748B", fontSize: "11px" }}><div style={{ textAlign: "center" }}><PropertyDetailIcon name="images" size="27px"/><div style={{ marginTop: "7px" }}>No room photos added yet</div></div></div>}
            </div>
            <label style={{ display: "inline-flex", alignItems: "center", gap: "7px", marginTop: "5px", padding: "8px 11px", borderRadius: "7px", background: selectedCategoryTheme?.light || "#EEF3FA", border: `1px solid ${selectedCategoryTheme?.border || "#DCE5ED"}`, color: selectedCategoryTheme?.primary || "#173B70", cursor: "pointer", fontSize: "10px", fontWeight: 850 }}><PropertyDetailIcon name="image-plus" size="14px"/> ADD ROOM PHOTOS<input type="file" accept="image/*" multiple hidden onChange={async (event) => { const files = Array.from(event.target.files || []); if (files.length) await handleAddSavedRoomPhotos(room.id,files); event.target.value = ""; }}/></label>
            {photos.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "8px" }}>{photos.map((photo,photoIndex) => <button key={`${photo.name || "photo"}-${photoIndex}`} type="button" onClick={() => handleDeleteSavedRoomPhoto(room.id,photoIndex)} style={{ padding: "4px 7px", border: "1px solid #FECACA", borderRadius: "5px", background: "#FFF5F5", color: "#B91C1C", fontSize: "9px", cursor: "pointer" }}>Remove {photoIndex+1}</button>)}</div>}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ marginBottom: "12px" }}><div style={{ color: "#64748B", fontSize: "9px", fontWeight: 900, letterSpacing: "1px", marginBottom: "4px" }}>ACCOMMODATION UNIT</div><h3 style={{ margin: 0, color: "#1F2937", fontSize: "20px", lineHeight: 1.25 }}>{title}</h3></div>
            {(room.description || room.roomDescription) && <p style={{ margin: "0 0 13px", color: "#526579", fontSize: "12px", lineHeight: 1.65 }}>{room.description || room.roomDescription}</p>}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: "8px", marginBottom: "14px" }}>{detailFields.map((field) => <div key={field.name} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "9px", border: "1px solid #E4EAF1", borderRadius: "8px", background: "#FAFCFE", minWidth: 0 }}><span style={{ color: selectedCategoryTheme?.primary || "#173B70" }}><PropertyDetailIcon name={iconFor(field.name)} size="16px"/></span><span style={{ minWidth: 0 }}><small style={{ display: "block", color: "#718096", fontSize: "9px", fontWeight: 750 }}>{field.label}</small><strong style={{ display: "block", color: "#263746", fontSize: "11px", marginTop: "2px", overflowWrap: "anywhere" }}>{field.value}</strong></span></div>)}</div>
            {amenities.length > 0 && <div style={{ borderTop: "1px solid #E7EDF3", paddingTop: "12px" }}><div style={{ color: "#526579", fontSize: "10px", fontWeight: 900, letterSpacing: ".6px", marginBottom: "9px" }}>UNIT AMENITIES & FACILITIES</div><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: "9px" }}>{amenities.map((amenity,amenityIndex) => { const a=amenity.toLowerCase(); const iconName=/wi[\s-]?fi|internet|wireless/.test(a)?"wifi":/tea|coffee/.test(a)?"coffee":/tv|television/.test(a)?"tv":/bed/.test(a)?"bed-double":/air condition|ac/.test(a)?"snowflake":/balcon/.test(a)?"mountain":/bath|shower/.test(a)?"bath":/wardrobe|closet/.test(a)?"door-closed":/desk/.test(a)?"briefcase-business":/water/.test(a)?"glass-water":"check-circle-2"; return <div key={`${amenity}-${amenityIndex}`} style={{ display: "flex", alignItems: "center", gap: "8px", color: "#3F5368", fontSize: "11px" }}><span style={{ color: selectedCategoryTheme?.primary || "#173B70", display: "inline-flex" }}><PropertyDetailIcon name={iconName} size="16px"/></span>{amenity}</div>; })}</div></div>}
            {fields.filter((field) => field.name === "customAmenities").map((field) => <div key={field.name} style={{ marginTop: "10px", color: "#526579", fontSize: "11px" }}><strong>Additional facilities:</strong> {field.value}</div>)}
          </div>
        </article>
      );
    })}
    {(!selectedHotelProperty?.roomCategories || selectedHotelProperty.roomCategories.length === 0) && <div style={{ padding: "35px", textAlign: "center", border: "1px dashed #B8C7D8", borderRadius: "10px", color: "#64748B" }}><PropertyDetailIcon name="bed-double" size="28px"/><div style={{ marginTop: "8px", fontWeight: 750 }}>No accommodation units registered.</div></div>}
  </div>

) : section.number === "05" ? (
  <div style={{ display: "grid", gap: "11px", width: "100%" }}>
    {(() => {
      const categoryId=selectedHotelProperty?.categoryId;
      const facilityFieldNames={HOTEL:["conferenceFacilities"],RESORT:["recreationalFacilities"],HOMESTAY:["familyFacilities"],VILLA:["privatePool"],SAFARI_CAMP:["safariActivities"],SAFARI_LODGE:["safariFacilities"],GUEST_HOUSE:["mealArrangements"],SERVICED_APARTMENT:["kitchenFacilities"]};
      const allowed=facilityFieldNames[categoryId]||[];
      const categoryFields=HOTEL_CATEGORY_FORM_CONFIG[categoryId]?.fields||[];
      const selectedFields=categoryFields.filter((field)=>allowed.includes(field.name));
      const amenities=Array.isArray(selectedHotelProperty?.amenities)?selectedHotelProperty.amenities.filter(Boolean):[];
      const groups=[];
      if(amenities.length) groups.push({label:"Property Amenities",icon:"sparkles",items:amenities});
      selectedFields.forEach((field)=>{const raw=selectedHotelProperty?.[field.name];const custom=selectedHotelProperty?.[`${field.name}Custom`];let values=Array.isArray(raw)?raw.filter((item)=>item&&item!=="Other"):raw&&raw!=="Other"?[String(raw)]:[];if(custom&&(raw==="Other"||(Array.isArray(raw)&&raw.includes("Other"))))values.push(custom);if(values.length)groups.push({label:field.label,icon:/conference|meeting/i.test(field.label)?"presentation":/recreat|activity|sport/i.test(field.label)?"trophy":/pool|wellness|spa/i.test(field.label)?"waves":/meal|food|kitchen/i.test(field.label)?"utensils":"sparkles",items:values});});
      if(!groups.length)return <div style={{color:"#64748B",fontSize:"11px"}}>No property amenities or category-specific facilities recorded.</div>;
      return groups.map((group,index)=><div key={`${group.label}-${index}`} style={{padding:"13px 15px",border:"1px solid #E2EAF2",borderRadius:"10px",background:"#FFFFFF"}}><div style={{display:"flex",alignItems:"center",gap:"9px",marginBottom:"13px",color:"#173B70",fontSize:"13px",fontWeight:850}}><span style={{display:"grid",placeItems:"center",width:"32px",height:"32px",borderRadius:"9px",background:selectedCategoryTheme?.light||"#EEF3FA",color:selectedCategoryTheme?.primary||"#173B70"}}><PropertyDetailIcon name={group.icon} size="17px"/></span>{group.label}</div><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))",columnGap:"20px",rowGap:"13px"}}>{group.items.flatMap((entry)=>String(entry).split(/,\s*/)).filter(Boolean).map((item,itemIndex)=>{const x=item.toLowerCase();const iconName=/wi[\s-]?fi|internet|wireless/.test(x)?"wifi":/pool|swim/.test(x)?"waves":/spa|wellness/.test(x)?"heart-pulse":/restaurant|dining|meal|food/.test(x)?"utensils":/parking|car/.test(x)?"car":/conference|meeting/.test(x)?"presentation":/game|sport/.test(x)?"trophy":/garden|outdoor/.test(x)?"trees":"check-circle-2";return <div key={`${item}-${itemIndex}`} style={{display:"flex",alignItems:"center",gap:"9px",minWidth:0,padding:"2px 0",color:"#43566B",fontSize:"12px",fontWeight:550,lineHeight:1.45}}><span style={{display:"inline-flex",flex:"0 0 auto",color:selectedCategoryTheme?.primary||"#173B70"}}><PropertyDetailIcon name={iconName} size="17px"/></span><span>{item}</span></div>;})}</div></div>);
    })()}
  </div>

) : section.number === "06" ? (
  <div style={{ display: "grid", gap: "14px", width: "100%" }}>
    <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "15px 17px", borderRadius: "12px", background: `linear-gradient(115deg, ${selectedCategoryTheme?.light || "#EEF3FA"} 0%, #FFFFFF 82%)`, border: `1px solid ${selectedCategoryTheme?.border || "#DCE5ED"}` }}>
      <span style={{ display: "grid", placeItems: "center", width: "46px", height: "46px", borderRadius: "13px", background: selectedCategoryTheme?.primary || "#173B70", color: "#FFFFFF" }}><PropertyDetailIcon name="calendar-clock" size="22px" color="#FFFFFF"/></span>
      <span><strong style={{ display: "block", color: "#263746", fontSize: "15px" }}>Guest operations</strong><small style={{ display: "block", color: "#64748B", fontSize: "11px", marginTop: "3px" }}>Arrival, departure and on-site communication</small></span>
    </div>
    {(() => {
      const checkIn = selectedHotelProperty?.checkInTime || "";
      const checkOut = selectedHotelProperty?.checkOutTime || "";
      const languages = Array.isArray(selectedHotelProperty?.languages) ? selectedHotelProperty.languages.filter(Boolean) : [];
      const hasAny = Boolean(checkIn || checkOut || languages.length);
      return (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: "12px" }}>
            {[
              {label:"Check-in",value:checkIn,icon:"log-in",desc:"Guest arrival time"},
              {label:"Check-out",value:checkOut,icon:"log-out",desc:"Guest departure time"},
            ].filter((item) => item.value).map((item) => (
              <div key={item.label} style={{ position: "relative", overflow: "hidden", display: "flex", alignItems: "center", gap: "14px", padding: "17px", border: "1px solid #E2EAF2", borderRadius: "12px", background: "#FFFFFF", boxShadow: "0 5px 16px rgba(15,35,60,.055)" }}>
                <span style={{ display: "grid", placeItems: "center", width: "48px", height: "48px", flex: "0 0 48px", borderRadius: "14px", background: selectedCategoryTheme?.light || "#EEF3FA", color: selectedCategoryTheme?.primary || "#173B70" }}><PropertyDetailIcon name={item.icon} size="22px"/></span>
                <span><small style={{ display: "block", color: "#718096", fontSize: "10px", fontWeight: 850, textTransform: "uppercase", letterSpacing: ".45px" }}>{item.label}</small><strong style={{ display: "block", color: "#263746", fontSize: "22px", lineHeight: 1.2, marginTop: "4px" }}>{item.value}</strong><small style={{ display: "block", color: "#94A3B8", fontSize: "10px", marginTop: "3px" }}>{item.desc}</small></span>
              </div>
            ))}
          </div>
          {languages.length > 0 && (
            <div style={{ padding: "15px 17px", border: "1px solid #E2EAF2", borderRadius: "12px", background: "#FFFFFF", boxShadow: "0 5px 16px rgba(15,35,60,.04)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}><span style={{ display: "grid", placeItems: "center", width: "38px", height: "38px", borderRadius: "11px", background: selectedCategoryTheme?.light || "#EEF3FA", color: selectedCategoryTheme?.primary || "#173B70" }}><PropertyDetailIcon name="languages" size="19px"/></span><span><strong style={{ display: "block", color: "#263746", fontSize: "13px" }}>Languages Spoken</strong><small style={{ color: "#94A3B8", fontSize: "10px" }}>Languages available to assist guests</small></span></div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>{languages.map((language,index) => <span key={`${language}-${index}`} style={{ padding: "7px 12px", borderRadius: "20px", background: selectedCategoryTheme?.light || "#EEF3FA", border: `1px solid ${selectedCategoryTheme?.border || "#DCE5ED"}`, color: "#334155", fontSize: "11px", fontWeight: 750 }}>{language}</span>)}</div>
            </div>
          )}
          {!hasAny && <div style={{ padding: "24px", border: "1px dashed #CBD5E1", borderRadius: "12px", background: "#FFFFFF", color: "#64748B", textAlign: "center", fontSize: "12px" }}>No operational details have been recorded for this property.</div>}
        </>
      );
    })()}
  </div>

) : section.number === "07" ? (
  <div
    style={{
      display: "flex",
      flexWrap: "wrap",
      gap: "8px",
      width: "100%",
    }}
  >


{hotelPropertySaveMessage && (
  <div
    style={{
      width: "100%",
      boxSizing: "border-box",
      padding: "10px 13px",
      borderRadius: "7px",
      background: "#ECFDF5",
      border: "1px solid #A7F3D0",
      color: "#047857",
      fontSize: "12px",
      fontWeight: 700,
    }}
  >
    {hotelPropertySaveMessage}
  </div>
)}

{hotelPropertySaveError && (
  <div
    style={{
      width: "100%",
      boxSizing: "border-box",
      padding: "10px 13px",
      borderRadius: "7px",
      background: "#FEF2F2",
      border: "1px solid #FECACA",
      color: "#B91C1C",
      fontSize: "12px",
      fontWeight: 700,
    }}
  >
    {hotelPropertySaveError}
  </div>
)}


    {(() => {
      const photos = Array.isArray(selectedHotelProperty?.photos)
        ? selectedHotelProperty.photos.filter(Boolean)
        : [];

      return (
        <>


<div
  style={{
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    width: "190px",
    minHeight: "190px",
    padding: "10px",
    border: "1px dashed #8BA8C8",
    borderRadius: "8px",
    background: "#F4F8FC",
    color: selectedCategoryTheme?.primary || "#173B70",
  }}
>
  <PropertyDetailIcon name="plus-circle" size="24px" />


<button
  type="button"
  onClick={handleConnectGoogleDrive}
  style={{
    width: "100%",
    border: "1px solid #C7D6E9",
    background: "#FFFFFF",
    color: selectedCategoryTheme?.primary || "#173B70",
    borderRadius: "5px",
    padding: "6px 3px",
    cursor: "pointer",
    fontSize: "9px",
    fontWeight: 750,
  }}
>
  CONNECT DRIVE
</button>


  <span style={{ fontSize: "10px", fontWeight: 800 }}>
    ADD PHOTOS
  </span>

  <input
    type="file"
    accept="image/jpeg,image/png,image/webp"
    multiple
    onChange={async (e) => {
      const selectedFiles = Array.from(e.target.files || []);
      await handleAddSavedPropertyPhotos(selectedFiles);
      e.target.value = "";
    }}
    style={{
      width: "100%",
      fontSize: "9px",
      cursor: "pointer",
    }}
  />
</div>


          {photos.map((photo, index) => (
           <div
  key={`${photo.name || "property-photo"}-${index}`}
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "7px",
    width: "190px",
    padding: "8px",
    border: "1px solid #C7D6E9",
    borderRadius: "8px",
    background: "#FFFFFF",
  }}
>
  {(photo.previewUrl ||
    (photo.driveFileId && hotelPhotoPreviewUrls[photo.driveFileId])) ? (
    <img
  src={
    photo.previewUrl ||
    hotelPhotoPreviewUrls[photo.driveFileId]
  }
  alt={photo.name || "Property photo"}
  onClick={() => {
    const imageUrl =
      photo.previewUrl ||
      hotelPhotoPreviewUrls[photo.driveFileId];

    if (imageUrl) {
      window.open(imageUrl, "_blank");
    }
  }}
  style={{
    width: "100%",
    height: "132px",
    objectFit: "cover",
    borderRadius: "5px",
    border: "1px solid #E2E8F0",
    cursor: "zoom-in",
  }}
/>
  ) : (
    <div
      style={{
        height: "132px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#F1F5F9",
        borderRadius: "5px",
        color: "#64748B",
      }}
    >
      <PropertyDetailIcon name="image" size="22px" />
    </div>
  )}

  <span
    title={photo.name || `Property Photo ${index + 1}`}
    style={{
      color: selectedCategoryTheme?.primary || "#173B70",
      fontSize: "10px",
      fontWeight: 700,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
    }}
  >
    {photo.name || `Property Photo ${index + 1}`}
  </span>


<button
  type="button"
  onClick={() => handleDeleteSavedPropertyPhoto(index)}
  style={{
    width: "100%",
    border: "none",
    background: "#FEF2F2",
    color: "#B91C1C",
    borderRadius: "5px",
    padding: "6px 4px",
    cursor: "pointer",
    fontSize: "10px",
    fontWeight: 750,
  }}
>
  Delete Photo
</button>

</div>
          ))}

          {photos.length === 0 && (
            <div style={{ color: "#64748B", fontSize: "11px" }}>
              No property photos recorded.
            </div>
          )}
        </>
      );
    })()}
  </div>
 ) : section.number === "08" ? (
  <div style={{ display: "grid", gridTemplateColumns: "minmax(240px, .9fr) minmax(280px, 1.4fr)", gap: "13px", width: "100%" }}>
    {(() => {
      const status = selectedHotelProperty?.status || "Active";
      const isActive = status === "Active";
      const recordId = selectedHotelProperty?.propertyId || selectedHotelProperty?.id || "";
      const formatStamp = (value) => {
        if (!value) return "";
        try {
          const date = value?.toDate ? value.toDate() : new Date(value);
          return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
        } catch { return ""; }
      };
      const created = formatStamp(selectedHotelProperty?.createdAt);
      const updated = formatStamp(selectedHotelProperty?.updatedAt || selectedHotelProperty?.lastUpdatedAt);
      return (
        <>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "16px", minHeight: "150px", padding: "19px", border: `1px solid ${isActive ? "#B7E4C7" : "#F4D6A0"}`, borderRadius: "13px", background: isActive ? "linear-gradient(135deg,#F0FDF4 0%,#FFFFFF 100%)" : "linear-gradient(135deg,#FFFBEB 0%,#FFFFFF 100%)", boxShadow: "0 5px 16px rgba(15,35,60,.045)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}><small style={{ color: "#64748B", fontSize: "9px", fontWeight: 900, letterSpacing: ".7px" }}>PROPERTY REGISTRATION</small><span style={{ display: "grid", placeItems: "center", width: "42px", height: "42px", borderRadius: "13px", background: isActive ? "#DCFCE7" : "#FEF3C7", color: isActive ? "#15803D" : "#B45309" }}><PropertyDetailIcon name={isActive ? "badge-check" : "alert-circle"} size="22px"/></span></div>
            <div><strong style={{ display: "block", color: isActive ? "#15803D" : "#B45309", fontSize: "25px", lineHeight: 1.15 }}>{status}</strong><small style={{ display: "block", color: "#64748B", fontSize: "11px", marginTop: "5px" }}>{isActive ? "This property is marked as active." : "This property is currently marked inactive."}</small></div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: "10px", alignContent: "start" }}>
            {recordId && <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "14px", border: "1px solid #E2EAF2", borderRadius: "11px", background: "#FFFFFF" }}><span style={{ display: "grid", placeItems: "center", width: "38px", height: "38px", borderRadius: "11px", background: selectedCategoryTheme?.light || "#EEF3FA", color: selectedCategoryTheme?.primary || "#173B70" }}><PropertyDetailIcon name="fingerprint" size="19px"/></span><span style={{ minWidth: 0 }}><small style={{ display: "block", color: "#718096", fontSize: "9px", fontWeight: 850 }}>PROPERTY RECORD ID</small><strong style={{ display: "block", color: "#263746", fontSize: "12px", marginTop: "4px", overflowWrap: "anywhere" }}>{recordId}</strong></span></div>}
            {created && <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "14px", border: "1px solid #E2EAF2", borderRadius: "11px", background: "#FFFFFF" }}><span style={{ display: "grid", placeItems: "center", width: "38px", height: "38px", borderRadius: "11px", background: selectedCategoryTheme?.light || "#EEF3FA", color: selectedCategoryTheme?.primary || "#173B70" }}><PropertyDetailIcon name="calendar-plus" size="19px"/></span><span><small style={{ display: "block", color: "#718096", fontSize: "9px", fontWeight: 850 }}>RECORD CREATED</small><strong style={{ display: "block", color: "#263746", fontSize: "11px", marginTop: "4px" }}>{created}</strong></span></div>}
            {updated && <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "14px", border: "1px solid #E2EAF2", borderRadius: "11px", background: "#FFFFFF" }}><span style={{ display: "grid", placeItems: "center", width: "38px", height: "38px", borderRadius: "11px", background: selectedCategoryTheme?.light || "#EEF3FA", color: selectedCategoryTheme?.primary || "#173B70" }}><PropertyDetailIcon name="clock" size="19px"/></span><span><small style={{ display: "block", color: "#718096", fontSize: "9px", fontWeight: 850 }}>LAST UPDATED</small><strong style={{ display: "block", color: "#263746", fontSize: "11px", marginTop: "4px" }}>{updated}</strong></span></div>}
          </div>
        </>
      );
    })()}
  </div>
) : (
  <div style={{ color: "#526579", fontSize: "11px", lineHeight: 1.55 }}>
    {section.note}
  </div>
)}




  </div>
))}

  </div>
)}

{/* HOTEL PROPERTY REGISTRATION FORM */}

{hotelMasterPage === "registration" && selectedAccommodationCategory && (
  <div
    style={{
      marginTop: "20px",
      padding: "22px",
      background: "#FFFFFF",
      border: `1px solid ${selectedCategoryTheme?.border}`,
      borderTop: `5px solid ${selectedCategoryTheme?.primary}`,
      borderRadius: "12px",
      textAlign: "left",
    }}
  >
    
{/* FORM HEADER */}
<div
  style={{
    background: selectedCategoryTheme?.light,
    borderLeft: `5px solid ${selectedCategoryTheme?.primary}`,
    borderRadius: "8px",
    padding: "15px 18px",
    marginBottom: "22px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "15px",
    flexWrap: "wrap",
  }}
>
  <div>
    <h2
      style={{
        color: selectedCategoryTheme?.primary,
        fontSize: "20px",
        fontWeight: 850,
        margin: 0,
        textAlign: "left",
      }}
    >
      {isEditingHotelProperty
  ? `EDIT ${selectedAccommodationCategory.label.toUpperCase()}`
  : `REGISTER NEW ${selectedAccommodationCategory.label.toUpperCase()}`}
    </h2>

    <p
      style={{
        color: "#64748B",
        fontSize: "12px",
        margin: "5px 0 0",
      }}
    >
     {isEditingHotelProperty
  ? "Update Existing Property Details"
  : "New Property Registration"}
    </p>
  </div>

  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "flex-end",
      flexWrap: "wrap",
      gap: "12px",
    }}
  >
    <div role="group" aria-label="Form navigation actions" style={{ display: "inline-flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
    <button
      type="button"
      onClick={() => {
        if (!confirmDiscardHotelForm()) return;
        setIsHotelFormDirty(false);
        setHotelMasterPage("listing");
        setHotelFormData({});
        setIsHotelFormDirty(false);
        setActiveAddEditSection("basic");
        setAddEditViewMode("section");
        setSavedHotelProperty(null);
        setIsEditingHotelProperty(false);
      }}
      onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }}
      onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
      onFocus={(e) => { e.currentTarget.style.textDecoration = "underline"; e.currentTarget.style.outline = "2px solid rgba(8,127,140,.45)"; e.currentTarget.style.outlineOffset = "4px"; }}
      onBlur={(e) => { e.currentTarget.style.textDecoration = "none"; e.currentTarget.style.outline = "none"; }}
      style={{ padding: "6px 1px", border: "none", borderRadius: 0, background: "transparent", color: "#087F8C", fontSize: "12px", fontWeight: 800, cursor: "pointer", whiteSpace: "nowrap", textDecoration: "none", textUnderlineOffset: "5px", textDecorationThickness: "2px" }}
    >
      <span aria-hidden="true" style={{ display: "inline-flex", verticalAlign: "-2px", marginRight: 5 }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
      </span>
      Back to Directory
    </button>

    <span aria-hidden="true" style={{ width: 1, height: 18, background: "rgba(100,116,139,.42)", flex: "0 0 1px", alignSelf: "center" }} />

    <button
      type="button"
      onClick={() => {
        if (!confirmDiscardHotelForm()) return;
        setIsHotelFormDirty(false);
        setSelectedAccommodationCategory(null);
        setHotelMasterPage("categories");
        setHotelFormData({});
        setSavedHotelProperty(null);
        setIsEditingHotelProperty(false);
      }}
      onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }}
      onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
      onFocus={(e) => { e.currentTarget.style.textDecoration = "underline"; e.currentTarget.style.outline = "2px solid rgba(81,70,165,.35)"; e.currentTarget.style.outlineOffset = "4px"; }}
      onBlur={(e) => { e.currentTarget.style.textDecoration = "none"; e.currentTarget.style.outline = "none"; }}
      style={{ padding: "6px 1px", border: "none", borderRadius: 0, background: "transparent", color: "#5146A5", fontSize: "12px", fontWeight: 800, cursor: "pointer", whiteSpace: "nowrap", textDecoration: "none", textUnderlineOffset: "5px", textDecorationThickness: "2px" }}
    >
      <span aria-hidden="true" style={{ display: "inline-flex", verticalAlign: "-2px", marginRight: 5 }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
      </span>
      Back to Categories
    </button>
    </div>
    <span aria-hidden="true" style={{ width: 1, height: 27, background: "rgba(100,116,139,.42)", flex: "0 0 1px" }} />
    <div
      role="group"
      aria-label="Form view mode"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "13px",
        padding: 0,
        border: "none",
        borderRadius: 0,
        background: "transparent",
        flex: "0 0 auto",
      }}
    >
      {[
        ["section", "panels-top-left", "Section"],
        ["full", "scroll-text", "Full Form"],
      ].map(([mode, icon, label]) => {
        const selected = addEditViewMode === mode;
        return (
          <button
            key={mode}
            type="button"
            onClick={() => setAddEditViewMode(mode)}
            aria-pressed={selected}
            onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }}
            onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
            onFocus={(e) => { e.currentTarget.style.textDecoration = "underline"; e.currentTarget.style.outline = "2px solid rgba(8,127,140,.35)"; e.currentTarget.style.outlineOffset = "3px"; }}
            onBlur={(e) => { e.currentTarget.style.textDecoration = "none"; e.currentTarget.style.outline = "none"; }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "5px",
              padding: "6px 1px",
              border: "none",
              borderRadius: 0,
              borderBottom: selected ? "2px solid #087F8C" : "2px solid transparent",
              background: "transparent",
              color: selected ? "#087F8C" : "#526579",
              fontSize: "11px",
              fontWeight: selected ? 850 : 700,
              cursor: "pointer",
              whiteSpace: "nowrap",
              textDecoration: "none",
              textUnderlineOffset: "4px",
            }}
          >
            <PropertyDetailIcon name={icon} size="14px" />
            {label}
          </button>
        );
      })}
    </div>
  </div>
</div>



{/* PROPERTY SCOPE — REQUIRED IN ALL HOTELS VIEW */}
{hotelMasterView === "all-hotels" && (
  <div
    style={{
      padding: "15px",
      marginBottom: "22px",
      background: selectedCategoryTheme?.light,
      border: `1px solid ${selectedCategoryTheme?.border}`,
      borderRadius: "8px",
    }}
  >
    <label
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        color: selectedCategoryTheme?.primary,
        fontSize: "13px",
        fontWeight: 800,
        maxWidth: "360px",
      }}
    >
      PROPERTY SCOPE
      <OrbitzSelect
        value={hotelFormData.propertyScope || ""}
        onChange={(e) => {
          const scope = e.target.value;

          setIsHotelFormDirty(true);
          setHotelFormData((prev) => ({
            ...prev,
            propertyScope: scope,
            country: scope === "domestic" ? "India" : "",
            stateProvince: "",
            city: "",
            area: "",
            postalCode: "",
            fullAddress: "",
            googleMapsLocation: "",
          }));

          setHotelStates([]);
          setHotelCities([]);
          setLocationApiError("");
        }}
        style={{
          padding: "11px",
          border: `1px solid ${selectedCategoryTheme?.border}`,
          borderRadius: "7px",
          background: "#FFFFFF",
          fontSize: "13px",
        }}
      >
        <option value="">Select Property Scope</option>
        <option value="domestic">Domestic Property — India</option>
        <option value="international">International Property</option>
      </OrbitzSelect>
    </label>
  </div>
)}



    
<div ref={addEditDashboardRef} style={{
  position: "relative",
  height: addEditViewMode === "full" && isAddEditDashboardStuck ? `${addEditDashboardHeight}px` : "auto",
  marginTop: "18px",
  marginBottom: "18px",
}}>
<div style={{
  position: addEditViewMode === "full" && isAddEditDashboardStuck ? "fixed" : (addEditViewMode === "full" ? "sticky" : "relative"),
  top: addEditViewMode === "full" ? 0 : "auto",
  left: addEditViewMode === "full" && isAddEditDashboardStuck ? 0 : "auto",
  right: addEditViewMode === "full" && isAddEditDashboardStuck ? 0 : "auto",
  transform: "none",
  width: addEditViewMode === "full" && isAddEditDashboardStuck ? "100vw" : "100%",
  maxWidth: "none",
  boxSizing: "border-box",
  zIndex: addEditViewMode === "full" ? 1000 : 1,
  marginTop: 0,
  marginBottom: 0,
  background: "#243945",
  border: "1px solid #344D5A",
  borderRadius: "13px",
  padding: "10px 12px 12px",
  boxShadow: "0 5px 16px rgba(20,42,54,0.13)",
}}>
  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "3px 5px 10px" }}>
    <div style={{ color: "#E7F0F3", fontSize: "11px", fontWeight: 850, letterSpacing: "1px" }}>PROPERTY SECTIONS</div>
    <div style={{ display: "inline-flex", alignItems: "center", gap: "5px", color: "#B9D5D6", fontSize: "10px", fontWeight: 700, whiteSpace: "nowrap" }}><span style={{ display: "inline-grid", placeItems: "center", width: "14px", height: "14px", flex: "0 0 14px", borderRadius: "50%", background: "#83E2D1" }}><svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true" style={{ display: "block" }}><path d="M3.2 8.2 6.4 11.2 12.8 4.8" fill="none" stroke="#173B45" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span> Information entered</div>
  </div>
  <div style={{ display: "grid", gridTemplateColumns: "repeat(8, minmax(112px, 1fr))", overflowX: "auto", scrollbarWidth: "thin" }}>
    {[
      ["basic","Basic Details","building-2"], ["location","Location","map-pin"], ["contact","Contact","contact"], ["units","Rooms & Units","bed-double"],
      ["amenities","Amenities","sparkles"], ["operational","Operations","clipboard-list"], ["photos","Photos","images"], ["status","Status","badge-check"]
    ].map(([key,label,icon], index) => {
      const active = activeAddEditSection === key;
      return <button key={key} type="button" onClick={() => {
        setActiveAddEditSection(key);
        if (addEditViewMode === "full") {
          window.requestAnimationFrame(() => {
            document.getElementById(`add-edit-section-${key}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
          });
        }
      }} style={{ position: "relative", minWidth: "112px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "7px", padding: "12px 7px 13px", border: 0, borderRight: index === 7 ? "none" : "1px solid #526773", borderRadius: 0, background: active ? "rgba(131,226,209,0.075)" : "transparent", color: active ? "#83E2D1" : "#B9C8D0", cursor: "pointer", transition: "background 160ms ease", fontSize: "10px", fontWeight: active ? 850 : 700, whiteSpace: "nowrap" }}>
        <span style={{ display: "grid", placeItems: "center", width: "29px", height: "29px", borderRadius: "9px", background: active ? (selectedCategoryTheme?.light || "#E8F5F2") : "rgba(255,255,255,0.07)", color: active ? (selectedCategoryTheme?.primary || "#138A75") : "#B9C8D0" }}><PropertyDetailIcon name={icon} size="16px" /></span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>{label}{sectionHasEnteredData(key) && <span aria-label="Information entered" title="Information entered" style={{ display: "inline-grid", placeItems: "center", width: "14px", height: "14px", flex: "0 0 14px", borderRadius: "50%", background: "#83E2D1" }}><svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true" style={{ display: "block" }}><path d="M3.2 8.2 6.4 11.2 12.8 4.8" fill="none" stroke="#173B45" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}</span>
        <span style={{ position: "absolute", bottom: 0, left: "12%", right: "12%", height: "3px", borderRadius: "4px 4px 0 0", background: active ? "#F2B75E" : "transparent" }} />
      </button>;
    })}
  </div>
</div>
</div>

<div id="add-edit-section-basic"

  style={{
    scrollMarginTop: addEditViewMode === "full" ? "165px" : "0px",
    display: addEditViewMode === "full" || activeAddEditSection === "basic" ? "block" : "none",
    marginTop: "20px",
    padding: "20px",
    background: "#DCE8F4",
    border: "1px solid #8FAAC6",
    borderRadius: "12px",
    boxShadow: "0 3px 12px rgba(15, 35, 60, 0.035)",
  }}
>
{/* ADD / EDIT SECTION NAVIGATION */}


{/* BASIC PROPERTY DETAILS */}
<div
  style={{
      display: "flex",
      alignItems: "center",
      gap: "11px",
      width: "100%",
      marginBottom: "18px",
      paddingBottom: "13px",
      borderBottom: "1px solid #E9EEF3",
    }}
>
  <span
    style={{
      display: "inline-grid",
      placeItems: "center",
      width: "34px",
      height: "34px",
      flex: "0 0 34px",
      borderRadius: "9px",
      background: selectedCategoryTheme?.light || "#EEF5F5",
      color: selectedCategoryTheme?.primary || "#0D9488",
      fontSize: "12px",
      fontWeight: 900,
      letterSpacing: "0.2px",
    }}
  >
    01
  </span>
  <span style={{ display: "grid", placeItems: "center", width: "34px", height: "34px", flex: "0 0 34px", borderRadius: "9px", background: selectedCategoryTheme?.light || "#E8F5F2", color: selectedCategoryTheme?.primary || "#138A75" }}><PropertyDetailIcon name="building-2" size="17px" /></span>
  <span style={{ color: "#17324D", fontSize: "15px", fontWeight: 850, letterSpacing: "0.1px" }}>
    BASIC PROPERTY DETAILS
  </span>
</div>

<div
  style={{
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "15px",
  }}
>
  {HOTEL_COMMON_FIELDS.identification.map((fieldConfig) => (
    <label
      key={fieldConfig.name}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        color: "#334155",
        fontSize: "12px",
        fontWeight: 700,
      }}
    >
      {fieldConfig.label}
      {fieldConfig.type === "textarea" ? (
        <textarea
          value={hotelFormData[fieldConfig.name] || ""}
          required={fieldConfig.required}
          placeholder={`Enter ${fieldConfig.label.toLowerCase()}`}
          onChange={(e) =>
            handleHotelFormChange(fieldConfig.name, e.target.value)
          }
          style={{
            padding: "11px",
            minHeight: "85px",
            border: `1px solid ${selectedCategoryTheme?.border}`,
            borderRadius: "7px",
            background: "#FFFFFF",
            fontSize: "13px",
            resize: "vertical",
          }}
        />
      ) : fieldConfig.type === "select" ? (
        <>
          <OrbitzSelect
            value={hotelFormData[fieldConfig.name] || ""}
            required={fieldConfig.required}
            onChange={(e) =>
              handleHotelFormChange(fieldConfig.name, e.target.value)
            }
            style={{
              padding: "11px",
              border: `1px solid ${selectedCategoryTheme?.border}`,
              borderRadius: "7px",
              background: "#FFFFFF",
              fontSize: "13px",
            }}
          >
            <option value="">Select {fieldConfig.label}</option>

            {fieldConfig.options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}

            {fieldConfig.allowCustom &&
              !fieldConfig.options.includes("Other") && (
                <option value="Other">Other / Enter Manually</option>
              )}
          </OrbitzSelect>

          {fieldConfig.allowCustom &&
            hotelFormData[fieldConfig.name] === "Other" && (
              <input
                type="text"
                placeholder={`Enter custom ${fieldConfig.label.toLowerCase()}`}
                value={hotelFormData[`${fieldConfig.name}Custom`] || ""}
                onChange={(e) =>
                  handleHotelFormChange(
                    `${fieldConfig.name}Custom`,
                    e.target.value
                  )
                }
                style={{
                  padding: "11px",
                  border: `1px solid ${selectedCategoryTheme?.border}`,
                  borderRadius: "7px",
                  background: "#FFFFFF",
                  fontSize: "13px",
                }}
              />
            )}
        </>
      
) : fieldConfig.type === "multiselect" ? (
  <HotelMultiSelectDropdown
  values={hotelFormData[fieldConfig.name] || []}
  onChange={(value) =>
    handleHotelFormChange(fieldConfig.name, value)
  }
  theme={selectedCategoryTheme}
  placeholder={`Select ${fieldConfig.label.toLowerCase()}`}
  options={fieldConfig.options || []}
  allowCustom={fieldConfig.allowCustom || false}
/>
) : (
  <input
    type={fieldConfig.type === "number" ? "number" : "text"}

  min={fieldConfig.type === "number" ? "0" : undefined}
  value={hotelFormData[fieldConfig.name] || ""}
          required={fieldConfig.required}
          placeholder={`Enter ${fieldConfig.label.toLowerCase()}`}
          onChange={(e) =>
            handleHotelFormChange(fieldConfig.name, e.target.value)
          }
          style={{
            padding: "11px",
            border: `1px solid ${selectedCategoryTheme?.border}`,
            borderRadius: "7px",
            background: "#FFFFFF",
            outlineColor: selectedCategoryTheme?.primary,
            fontSize: "13px",
          }}
        />
      )}
    </label>
  ))}
</div>




{/* CATEGORY CLASSIFICATION */}

{selectedCategoryFormConfig?.classification && (
  <div
    style={{
      marginTop: "20px",
      paddingTop: "16px",
      borderTop: `1px solid ${selectedCategoryTheme?.border}`,
      display: "grid",
      gridTemplateColumns: "minmax(0, 30%) minmax(0, 70%)",
      gap: "14px",
      alignItems: "start",
    }}
  >
    {/* LEFT COLUMN: CATEGORY CLASSIFICATION */}

    <div>
      <h4
        style={{
          margin: "0 0 14px",
          color: selectedCategoryTheme?.primary,
          fontSize: "13px",
          fontWeight: 800,
          letterSpacing: "0.5px",
        }}
      >
        CATEGORY CLASSIFICATION
      </h4>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: "14px",
        }}
      >
        {(() => {
          const fieldConfig = selectedCategoryFormConfig.classification;

          return (
            <label
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                color: "#334155",
                fontSize: "12px",
                fontWeight: 700,
              }}
            >
              {fieldConfig.label}

              {fieldConfig.type === "select" ? (
                <>
                  <OrbitzSelect
                    value={hotelFormData[fieldConfig.name] || ""}
                    required={fieldConfig.required}
                    onChange={(e) =>
                      handleHotelFormChange(fieldConfig.name, e.target.value)
                    }
                    style={{
                      padding: "11px",
                      border: `1px solid ${selectedCategoryTheme?.border}`,
                      borderRadius: "7px",
                      background: "#FFFFFF",
                      fontSize: "13px",
                    }}
                  >
                    <option value="">Select {fieldConfig.label}</option>

                    {(fieldConfig.options || []).map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}

                    {fieldConfig.allowCustom &&
                      !fieldConfig.options?.includes("Other") && (
                        <option value="Other">Other / Enter Manually</option>
                      )}
                  </OrbitzSelect>

                  {fieldConfig.allowCustom &&
                    hotelFormData[fieldConfig.name] === "Other" && (
                      <input
                        type="text"
                        placeholder={`Enter custom ${fieldConfig.label.toLowerCase()}`}
                        value={hotelFormData[`${fieldConfig.name}Custom`] || ""}
                        onChange={(e) =>
                          handleHotelFormChange(
                            `${fieldConfig.name}Custom`,
                            e.target.value
                          )
                        }
                        style={{
                          padding: "11px",
                          border: `1px solid ${selectedCategoryTheme?.border}`,
                          borderRadius: "7px",
                          background: "#FFFFFF",
                          fontSize: "13px",
                        }}
                      />
                    )}
                </>
              ) : (
                <input
                  type={fieldConfig.type === "number" ? "number" : "text"}
                  min={fieldConfig.type === "number" ? "0" : undefined}
                  value={hotelFormData[fieldConfig.name] || ""}
                  required={fieldConfig.required}
                  placeholder={`Enter ${fieldConfig.label.toLowerCase()}`}
                  onChange={(e) =>
                    handleHotelFormChange(fieldConfig.name, e.target.value)
                  }
                  style={{
                    padding: "11px",
                    border: `1px solid ${selectedCategoryTheme?.border}`,
                    borderRadius: "7px",
                    background: "#FFFFFF",
                    fontSize: "13px",
                  }}
                />
              )}
            </label>
          );
        })()}
      </div>
    </div>

    {/* RIGHT COLUMN: CATEGORY-SPECIFIC PROPERTY DETAILS */}

    <div>
      {selectedCategoryFormConfig?.fields?.length > 0 && (
        <div>
          <h4
            style={{
              margin: "0 0 14px",
              color: selectedCategoryTheme?.primary,
              fontSize: "13px",
              fontWeight: 800,
              letterSpacing: "0.5px",
            }}
          >
            {selectedAccommodationCategory?.label?.toUpperCase()} SPECIFIC DETAILS
          </h4>

          <div
  style={{
    display: "grid",
   gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "14px",
  }}
>
            {selectedCategoryFormConfig.fields.map((fieldConfig) => (
              <label
                key={fieldConfig.name}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  color: "#334155",
                  fontSize: "12px",
                  fontWeight: 700,
                }}
              >
                {fieldConfig.label}

                {fieldConfig.type === "select" ? (
                  <>
                    <OrbitzSelect
                      value={hotelFormData[fieldConfig.name] || ""}
                      required={fieldConfig.required}
                      onChange={(e) =>
                        handleHotelFormChange(fieldConfig.name, e.target.value)
                      }
                      style={{
                        padding: "11px",
                        border: `1px solid ${selectedCategoryTheme?.border}`,
                        borderRadius: "7px",
                        background: "#FFFFFF",
                        fontSize: "13px",
                      }}
                    >
                      <option value="">Select {fieldConfig.label}</option>

                      {(fieldConfig.options || []).map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}

                      {fieldConfig.allowCustom &&
                        !fieldConfig.options?.includes("Other") && (
                          <option value="Other">Other / Enter Manually</option>
                        )}
                    </OrbitzSelect>

                    {fieldConfig.allowCustom &&
                      hotelFormData[fieldConfig.name] === "Other" && (
                        <input
                          type="text"
                          placeholder={`Enter custom ${fieldConfig.label.toLowerCase()}`}
                          value={hotelFormData[`${fieldConfig.name}Custom`] || ""}
                          onChange={(e) =>
                            handleHotelFormChange(
                              `${fieldConfig.name}Custom`,
                              e.target.value
                            )
                          }
                          style={{
                            padding: "11px",
                            border: `1px solid ${selectedCategoryTheme?.border}`,
                            borderRadius: "7px",
                            background: "#FFFFFF",
                            fontSize: "13px",
                          }}
                        />
                      )}
                  </>
                ) : fieldConfig.type === "multiselect" ? (
                  <HotelMultiSelectDropdown
                    values={hotelFormData[fieldConfig.name] || []}
                    onChange={(value) =>
                      handleHotelFormChange(fieldConfig.name, value)
                    }
                    theme={selectedCategoryTheme}
                    placeholder={`Select ${fieldConfig.label.toLowerCase()}`}
                    options={fieldConfig.options || []}
                    allowCustom={fieldConfig.allowCustom || false}
                  />
                ) : (
                  <input
                    type={fieldConfig.type === "number" ? "number" : "text"}
                    min={fieldConfig.type === "number" ? "0" : undefined}
                    value={hotelFormData[fieldConfig.name] || ""}
                    required={fieldConfig.required}
                    placeholder={`Enter ${fieldConfig.label.toLowerCase()}`}
                    onChange={(e) =>
                      handleHotelFormChange(fieldConfig.name, e.target.value)
                    }
                    style={{
                      padding: "11px",
                      border: `1px solid ${selectedCategoryTheme?.border}`,
                      borderRadius: "7px",
                      background: "#FFFFFF",
                      fontSize: "13px",
                    }}
                  />
                )}
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  </div>
)}


</div>


<div id="add-edit-section-location"

  style={{
    scrollMarginTop: addEditViewMode === "full" ? "165px" : "0px",
    display: addEditViewMode === "full" || activeAddEditSection === "location" ? "block" : "none",
    marginTop: "20px",
    padding: "20px",
    background: "#D4EAE8",
    border: "1px solid #83BDB8",
    borderRadius: "12px",
    boxShadow: "0 3px 12px rgba(15, 35, 60, 0.035)",
  }}
>
{/* LOCATION DETAILS */}
<div
  style={{
    display: "flex",
    alignItems: "center",
    gap: "11px",
    width: "100%",
    marginBottom: "18px",
    paddingBottom: "13px",
    borderBottom: "1px solid #E9EEF3",
  }}
>
  <span
    style={{
      display: "inline-grid",
      placeItems: "center",
      width: "34px",
      height: "34px",
      flex: "0 0 34px",
      borderRadius: "9px",
      background: selectedCategoryTheme?.light || "#EEF5F5",
      color: selectedCategoryTheme?.primary || "#0D9488",
      fontSize: "12px",
      fontWeight: 900,
      letterSpacing: "0.2px",
    }}
  >
    02
  </span>
  <span style={{ display: "grid", placeItems: "center", width: "34px", height: "34px", flex: "0 0 34px", borderRadius: "9px", background: selectedCategoryTheme?.light || "#E8F5F2", color: selectedCategoryTheme?.primary || "#138A75" }}><PropertyDetailIcon name="map-pin" size="17px" /></span>
  <span style={{ color: "#17324D", fontSize: "15px", fontWeight: 850, letterSpacing: "0.1px" }}>
    LOCATION DETAILS
  </span>
</div>

<div
  style={{
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "15px",
  }}
>
  {/* COUNTRY */}
<div
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
  }}
>
  <span>Country</span>

  {hotelFormData.propertyScope === "domestic" ? (
    <input
      type="text"
      value="India"
      readOnly
      style={{
        padding: "11px",
        border: `1px solid ${selectedCategoryTheme?.border}`,
        borderRadius: "7px",
        background: "#E8EEF5",
        color: "#173B70",
        fontSize: "13px",
        fontWeight: 700,
        cursor: "not-allowed",
      }}
    />
  ) : (
    <HotelSearchDropdown
      value={hotelFormData.country || ""}
      options={hotelCountries.map((country) => country.name)}
      placeholder={
        hotelFormData.propertyScope === "international"
          ? "Select or enter country"
          : "Select property scope first"
      }
      disabled={!hotelFormData.propertyScope}
      loading={countriesLoading}
      theme={selectedCategoryTheme}
      onChange={(country) => {
        setIsHotelFormDirty(true);
        setHotelFormData((prev) => ({
  ...prev,
  country,
  stateProvince: "",
  city: "",
  area: "",
  postalCode: "",
  fullAddress: "",
  googleMapsLocation: "",
}));

        setHotelStates([]);
        setHotelCities([]);
        setLocationApiError("");
      }}
    />
  )}
</div>



  {/* STATE / PROVINCE */}
<div
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
  }}
>
  <span>State / Province</span>

  <HotelSearchDropdown
    value={hotelFormData.stateProvince || ""}
    options={hotelStates}
    placeholder={
      !hotelFormData.country
        ? "Select country first"
        : "Select or enter state"
    }
    disabled={!hotelFormData.country}
    loading={statesLoading}
    theme={selectedCategoryTheme}
    onChange={(stateProvince) => {
      setIsHotelFormDirty(true);
      setHotelFormData((prev) => ({
  ...prev,
  stateProvince,
  city: "",
  area: "",
  postalCode: "",
  fullAddress: "",
  googleMapsLocation: "",
}));

      setHotelCities([]);
      setLocationApiError("");
    }}
  />

  <small
    style={{
      color: "#64748B",
      fontSize: "11px",
      fontWeight: 500,
    }}
  >
    {statesLoading
      ? "Loading available states / provinces..."
      : hotelFormData.country && hotelStates.length > 0
        ? `${hotelStates.length} suggestions available. You can also enter manually.`
        : hotelFormData.country
          ? "No suggestions available. Enter the state / province manually."
          : "Select a country first."}
  </small>
</div>




 {/* CITY */}
<div
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
  }}
>
  <span>City</span>

  <HotelSearchDropdown
    value={hotelFormData.city || ""}
    options={hotelCities}
    placeholder={
      !hotelFormData.stateProvince
        ? "Select state first"
        : "Select or enter city"
    }
    disabled={!hotelFormData.stateProvince}
    loading={citiesLoading}
    theme={selectedCategoryTheme}
    onChange={(city) => {
  setIsHotelFormDirty(true);
  setHotelFormData((prev) => ({
    ...prev,
    city,
    area: "",
    postalCode: "",
    fullAddress: "",
    googleMapsLocation: "",
  }));

  setLocationApiError("");
}}
  />

  <small
    style={{
      color: "#64748B",
      fontSize: "11px",
      fontWeight: 500,
    }}
  >
    {citiesLoading
      ? "Loading available cities..."
      : hotelFormData.stateProvince && hotelCities.length > 0
        ? `${hotelCities.length} suggestions available. You can also enter manually.`
        : hotelFormData.stateProvince
          ? "No suggestions available. Enter the city manually."
          : "Select a state / province first."}
  </small>
</div>




  {/* AREA / LOCALITY */}
  <label
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "6px",
      color: "#334155",
      fontSize: "12px",
      fontWeight: 700,
    }}
  >
    Area / Locality
    <input
      value={hotelFormData.area || ""}
      placeholder="Enter locality"
      onChange={(e) =>
        handleHotelFormChange("area", e.target.value)
      }
      style={{
        padding: "11px",
        border: `1px solid ${selectedCategoryTheme?.border}`,
        borderRadius: "7px",
        background: selectedCategoryTheme?.light,
        fontSize: "13px",
      }}
    />
  </label>

  {/* POSTAL CODE */}
  <label
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "6px",
      color: "#334155",
      fontSize: "12px",
      fontWeight: 700,
    }}
  >
    Postal Code
    <input
      value={hotelFormData.postalCode || ""}
      placeholder="Enter postal code"
      onChange={(e) =>
        handleHotelFormChange("postalCode", e.target.value)
      }
      style={{
        padding: "11px",
        border: `1px solid ${selectedCategoryTheme?.border}`,
        borderRadius: "7px",
        background: selectedCategoryTheme?.light,
        fontSize: "13px",
      }}
    />
  </label>


  {/* FULL ADDRESS */}
<label
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
  }}
>
  Full Address

  <textarea
    value={hotelFormData.fullAddress || ""}
    placeholder="Enter complete property address"
    onChange={(e) =>
      handleHotelFormChange("fullAddress", e.target.value)
    }
    rows={3}
    style={{
      padding: "11px",
      minHeight: "85px",
      border: `1px solid ${selectedCategoryTheme?.border}`,
      borderRadius: "7px",
      background: selectedCategoryTheme?.light,
      outlineColor: selectedCategoryTheme?.primary,
      fontSize: "13px",
      resize: "vertical",
    }}
  />
</label>

{/* GOOGLE MAPS LOCATION */}
<label
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
  }}
>
  Google Maps Location

  <input
    type="url"
    value={hotelFormData.googleMapsLocation || ""}
    placeholder="Paste Google Maps link"
    onChange={(e) =>
      handleHotelFormChange("googleMapsLocation", e.target.value)
    }
    style={{
      padding: "11px",
      border: `1px solid ${selectedCategoryTheme?.border}`,
      borderRadius: "7px",
      background: selectedCategoryTheme?.light,
      outlineColor: selectedCategoryTheme?.primary,
      fontSize: "13px",
    }}
  />
</label>


</div>

{locationApiError && (
  <div
    style={{
      marginTop: "10px",
      padding: "9px 12px",
      borderRadius: "7px",
      background: "#FFF7ED",
      color: "#9A3412",
      fontSize: "12px",
    }}
  >
    {locationApiError} Manual entry is available.
  </div>
)}




   

</div>
<div id="add-edit-section-contact"

  style={{
    scrollMarginTop: addEditViewMode === "full" ? "165px" : "0px",
    display: addEditViewMode === "full" || activeAddEditSection === "contact" ? "block" : "none",
    marginTop: "20px",
    padding: "20px",
    background: "#E2DDF1",
    border: "1px solid #B2A5D2",
    borderRadius: "12px",
    boxShadow: "0 3px 12px rgba(15, 35, 60, 0.035)",
  }}
>
{/* CONTACT DETAILS */}
<div
  style={{
    display: "flex",
    alignItems: "center",
    gap: "11px",
    width: "100%",
    marginBottom: "18px",
    paddingBottom: "13px",
    borderBottom: "1px solid #E9EEF3",
  }}
>
  <span
    style={{
      display: "inline-grid",
      placeItems: "center",
      width: "34px",
      height: "34px",
      flex: "0 0 34px",
      borderRadius: "9px",
      background: selectedCategoryTheme?.light || "#EEF5F5",
      color: selectedCategoryTheme?.primary || "#0D9488",
      fontSize: "12px",
      fontWeight: 900,
      letterSpacing: "0.2px",
    }}
  >
    03
  </span>
  <span style={{ display: "grid", placeItems: "center", width: "34px", height: "34px", flex: "0 0 34px", borderRadius: "9px", background: selectedCategoryTheme?.light || "#E8F5F2", color: selectedCategoryTheme?.primary || "#138A75" }}><PropertyDetailIcon name="contact" size="17px" /></span>
  <span style={{ color: "#17324D", fontSize: "15px", fontWeight: 850, letterSpacing: "0.1px" }}>
    CONTACT DETAILS
  </span>
</div>

<div
  style={{
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "15px",
  }}
>
  {[
    {
      name: "contactPerson",
      label: "Reservation Contact Person",
      placeholder: "Enter contact person",
      type: "text",
    },
    {
      name: "contactPhone",
      label: "Phone Number",
      placeholder: "Enter phone number",
      type: "tel",
    },
    {
      name: "whatsappNumber",
      label: "WhatsApp Number",
      placeholder: "Enter WhatsApp number",
      type: "tel",
    },
    {
      name: "email",
      label: "Email Address",
      placeholder: "Enter email address",
      type: "email",
    },
    {
      name: "website",
      label: "Website",
      placeholder: "Enter website URL",
      type: "url",
    },
  ].map((field) => (
    <label
      key={field.name}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        color: "#334155",
        fontSize: "12px",
        fontWeight: 700,
      }}
    >
      {field.label}

      <input
        type={field.type}
        value={hotelFormData[field.name] || ""}
        placeholder={field.placeholder}
        onChange={(e) =>
          handleHotelFormChange(field.name, e.target.value)
        }
        style={{
          padding: "11px",
          border: `1px solid ${selectedCategoryTheme?.border}`,
          borderRadius: "7px",
          background: selectedCategoryTheme?.light,
          outlineColor: selectedCategoryTheme?.primary,
          fontSize: "13px",
        }}
      />
    </label>
  ))}
</div>



    

</div>
<div id="add-edit-section-units"

  style={{
    scrollMarginTop: addEditViewMode === "full" ? "165px" : "0px",
    display: addEditViewMode === "full" || activeAddEditSection === "units" ? "block" : "none",
    marginTop: "20px",
    padding: "20px",
    background: "#F0DED2",
    border: "1px solid #C99B7B",
    borderRadius: "12px",
    boxShadow: "0 3px 12px rgba(15, 35, 60, 0.035)",
  }}
>
{/* CATEGORY-SPECIFIC ACCOMMODATION UNITS */}
<div
  style={{
    display: "flex",
    alignItems: "center",
    gap: "11px",
    width: "100%",
    marginBottom: "18px",
    paddingBottom: "13px",
    borderBottom: "1px solid #E9EEF3",
  }}
>
  <span
    style={{
      display: "inline-grid",
      placeItems: "center",
      width: "34px",
      height: "34px",
      flex: "0 0 34px",
      borderRadius: "9px",
      background: selectedCategoryTheme?.light || "#EEF5F5",
      color: selectedCategoryTheme?.primary || "#0D9488",
      fontSize: "12px",
      fontWeight: 900,
      letterSpacing: "0.2px",
    }}
  >
    04
  </span>
  <span style={{ display: "grid", placeItems: "center", width: "34px", height: "34px", flex: "0 0 34px", borderRadius: "9px", background: selectedCategoryTheme?.light || "#E8F5F2", color: selectedCategoryTheme?.primary || "#138A75" }}><PropertyDetailIcon name="bed-double" size="17px" /></span>
  <span style={{ color: "#17324D", fontSize: "15px", fontWeight: 850, letterSpacing: "0.1px", lineHeight: 1.35 }}>
    {selectedAccommodationCategory?.id === "RESORT"
      ? "RESORT ACCOMMODATION CATEGORIES"
      : selectedAccommodationCategory?.id === "VILLA"
      ? "VILLA ACCOMMODATION CATEGORIES"
      : selectedAccommodationCategory?.id === "HOMESTAY"
      ? "HOMESTAY ROOM CATEGORIES"
      : selectedAccommodationCategory?.id === "SAFARI_CAMP"
      ? "TENT / CAMP ACCOMMODATION CATEGORIES"
      : selectedAccommodationCategory?.id === "SAFARI_LODGE"
      ? "LODGE ACCOMMODATION CATEGORIES"
      : selectedAccommodationCategory?.id === "GUEST_HOUSE"
      ? "GUEST HOUSE ROOM CATEGORIES"
      : selectedAccommodationCategory?.id === "SERVICED_APARTMENT"
      ? "APARTMENT CATEGORIES"
      : selectedAccommodationCategory?.id === "BOUTIQUE_STAY"
      ? "BOUTIQUE ACCOMMODATION CATEGORIES"
      : selectedAccommodationCategory?.id === "HOSTEL"
      ? "DORMITORY / PRIVATE ROOM CATEGORIES"
      : selectedAccommodationCategory?.id === "OTHER"
      ? "ACCOMMODATION CATEGORIES"
      : "ROOM CATEGORIES"}
  </span>
</div>




{selectedAccommodationCategory?.id === "RESORT" ? (
  <ResortAccommodationForm
    roomCategories={hotelRoomCategories}
    onAdd={handleAddRoomCategory}
    onChange={handleRoomCategoryChange}
    onRemove={handleRemoveRoomCategory}
    expandedId={expandedHotelRoomCategoryId}
    onExpandedChange={setExpandedHotelRoomCategoryId}
    theme={selectedCategoryTheme}
    SearchDropdown={HotelSearchDropdown}
           MultiSelectDropdown={HotelMultiSelectDropdown}
  />
) : selectedAccommodationCategory?.id === "VILLA" ? (
  <VillaAccommodationForm
    roomCategories={hotelRoomCategories}
    onAdd={handleAddRoomCategory}
    onChange={handleRoomCategoryChange}
    onRemove={handleRemoveRoomCategory}
    expandedId={expandedHotelRoomCategoryId}
    onExpandedChange={setExpandedHotelRoomCategoryId}
    theme={selectedCategoryTheme}
    SearchDropdown={HotelSearchDropdown}
    MultiSelectDropdown={HotelMultiSelectDropdown}
 
  />
) : selectedAccommodationCategory?.id === "SAFARI_CAMP" ? (
  <SafariCampAccommodationForm
    roomCategories={hotelRoomCategories}
    onAdd={handleAddRoomCategory}
    onChange={handleRoomCategoryChange}
    onRemove={handleRemoveRoomCategory}
    expandedId={expandedHotelRoomCategoryId}
    onExpandedChange={setExpandedHotelRoomCategoryId}
    theme={selectedCategoryTheme}
    SearchDropdown={HotelSearchDropdown}
    MultiSelectDropdown={HotelMultiSelectDropdown}
  
  />
) : selectedAccommodationCategory?.id === "SAFARI_LODGE" ? (
  <SafariLodgeAccommodationForm
    roomCategories={hotelRoomCategories}
    onAdd={handleAddRoomCategory}
    onChange={handleRoomCategoryChange}
    onRemove={handleRemoveRoomCategory}
    expandedId={expandedHotelRoomCategoryId}
    onExpandedChange={setExpandedHotelRoomCategoryId}
    theme={selectedCategoryTheme}
    SearchDropdown={HotelSearchDropdown}
    MultiSelectDropdown={HotelMultiSelectDropdown}
  
  />
) : selectedAccommodationCategory?.id === "GUEST_HOUSE" ? (
  <GuestHouseAccommodationForm
    roomCategories={hotelRoomCategories}
    onAdd={handleAddRoomCategory}
    onChange={handleRoomCategoryChange}
    onRemove={handleRemoveRoomCategory}
    expandedId={expandedHotelRoomCategoryId}
    onExpandedChange={setExpandedHotelRoomCategoryId}
    theme={selectedCategoryTheme}
    SearchDropdown={HotelSearchDropdown}
    MultiSelectDropdown={HotelMultiSelectDropdown}
  
  />
) : selectedAccommodationCategory?.id === "SERVICED_APARTMENT" ? (
  <ServicedApartmentAccommodationForm
    roomCategories={hotelRoomCategories}
    onAdd={handleAddRoomCategory}
    onChange={handleRoomCategoryChange}
    onRemove={handleRemoveRoomCategory}
    expandedId={expandedHotelRoomCategoryId}
    onExpandedChange={setExpandedHotelRoomCategoryId}
    theme={selectedCategoryTheme}
    SearchDropdown={HotelSearchDropdown}
    MultiSelectDropdown={HotelMultiSelectDropdown}
  
  />
) : selectedAccommodationCategory?.id === "BOUTIQUE_STAY" ? (
  <BoutiqueStayAccommodationForm
    roomCategories={hotelRoomCategories}
    onAdd={handleAddRoomCategory}
    onChange={handleRoomCategoryChange}
    onRemove={handleRemoveRoomCategory}
    expandedId={expandedHotelRoomCategoryId}
    onExpandedChange={setExpandedHotelRoomCategoryId}
    theme={selectedCategoryTheme}
    SearchDropdown={HotelSearchDropdown}
    MultiSelectDropdown={HotelMultiSelectDropdown}
  />
) : selectedAccommodationCategory?.id === "HOSTEL" ? (
  <HostelAccommodationForm
    roomCategories={hotelRoomCategories}
    onAdd={handleAddRoomCategory}
    onChange={handleRoomCategoryChange}
    onRemove={handleRemoveRoomCategory}
    expandedId={expandedHotelRoomCategoryId}
    onExpandedChange={setExpandedHotelRoomCategoryId}
    theme={selectedCategoryTheme}
    SearchDropdown={HotelSearchDropdown}
    MultiSelectDropdown={HotelMultiSelectDropdown}
  />
) : selectedAccommodationCategory?.id === "HOMESTAY" ? (





  <HomestayAccommodationForm
    roomCategories={hotelRoomCategories}
    onAdd={handleAddRoomCategory}
    onChange={handleRoomCategoryChange}
    onRemove={handleRemoveRoomCategory}
    expandedId={expandedHotelRoomCategoryId}
    onExpandedChange={setExpandedHotelRoomCategoryId}
    theme={selectedCategoryTheme}
    SearchDropdown={HotelSearchDropdown}
    MultiSelectDropdown={HotelMultiSelectDropdown}
  />
) : selectedAccommodationCategory?.id === "OTHER" ? (
  <OtherAccommodationForm
    value={hotelFormData.otherAccommodation || {}}
    onChange={(next) => {
      setIsHotelFormDirty(true);
      setHotelFormData((prev) => ({
        ...prev,
        otherAccommodation: next,
      }));
    }}
    theme={selectedCategoryTheme}
    templates={otherAccommodationTemplates.filter((template) => template.isActive !== false)}
    onTemplatesChange={handleOtherAccommodationTemplatesChange}
  />
) : (

    
<div
  style={{
    padding: "16px",
    background: selectedCategoryTheme?.light,
    border: `1px solid ${selectedCategoryTheme?.border}`,
    borderRadius: "9px",
  }}
>
  {hotelRoomCategories.length === 0 ? (
    <div
      style={{
        padding: "18px",
        textAlign: "center",
        color: "#64748B",
        fontSize: "12px",
      }}
    >
      No room categories added yet. Click below to add the first room category.
    </div>
  ) : (
    
hotelRoomCategories.map((room, index) => {
  const isExpanded = expandedHotelRoomCategoryId === room.id;

  return (
    <div
      key={room.id}
      style={{
        marginBottom: "9px",
        background: "#FFFFFF",
        border: `1px solid ${selectedCategoryTheme?.border}`,
        borderLeft: `4px solid ${selectedCategoryTheme?.primary}`,
        borderRadius: "8px",
        
      }}
    >
      {/* COMPACT ROOM HEADER */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
          padding: "11px 13px",
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            flex: 1,
            minWidth: "180px",
          }}
        >
          <div
            style={{
              width: "29px",
              height: "29px",
              borderRadius: "7px",
              background: selectedCategoryTheme?.light,
              color: selectedCategoryTheme?.primary,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "12px",
              fontWeight: 800,
            }}
          >
            {String(index + 1).padStart(2, "0")}
          </div>

          <div style={{ minWidth: 0 }}>
            <div
              style={{
                color: "#17324D",
                fontSize: "13px",
                fontWeight: 800,
              }}
            >
              {room.roomCategory === "Other"
                ? room.customRoomCategory || "Custom Room Category"
                : room.roomCategory || "New Room Category"}
            </div>

            <div
  style={{
    display: "inline-flex",
    alignItems: "center",
    marginTop: "5px",
    padding: "3px 9px",
    borderRadius: "5px",
    background: selectedCategoryTheme?.light,
    border: `1px solid ${selectedCategoryTheme?.border}`,
    color: selectedCategoryTheme?.primary,
    fontSize: "11px",
    fontWeight: 800,
    letterSpacing: "0.2px",
  }}
>
  <PropertyDetailIcon name="bed-double" size="xs" />
  <span style={{ marginLeft: "5px" }}>
    {room.numberOfRooms
      ? `${room.numberOfRooms} ROOMS`
      : "ROOM COUNT PENDING"}
  </span>
</div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <button
            type="button"
            onClick={() =>
              setExpandedHotelRoomCategoryId(
                isExpanded ? null : room.id
              )
            }
            style={{
              padding: "7px 11px",
              border: `1px solid ${selectedCategoryTheme?.border}`,
              borderRadius: "6px",
              background: selectedCategoryTheme?.light,
              color: selectedCategoryTheme?.primary,
              fontSize: "11px",
              fontWeight: 750,
              cursor: "pointer",
            }}
          >
            {isExpanded ? "Collapse" : "Edit"}
            {" "}
            {isExpanded ? "▲" : "▼"}
          </button>

          <button
            type="button"
            onClick={() => {
              handleRemoveRoomCategory(room.id);

              if (isExpanded) {
                setExpandedHotelRoomCategoryId(null);
              }
            }}
            style={{
              padding: "7px 10px",
              border: "1px solid #FECACA",
              borderRadius: "6px",
              background: "#FEF2F2",
              color: "#B91C1C",
              fontSize: "11px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Remove
          </button>
        </div>
      </div>

      {/* EXPANDABLE ROOM DETAILS */}
      {isExpanded && (
        <div
          style={{
            padding: "14px",
            borderTop: "1px solid #E8EEF5",
            background: "#FAFCFF",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "13px",
            }}
          >

            
            {/* ROOM CATEGORY */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                color: "#334155",
                fontSize: "12px",
                fontWeight: 700,
              }}
            >
              <span>Room Category</span>

              <HotelSearchDropdown
                value={room.roomCategory}
                options={[
                  "Standard Room",
                  "Deluxe Room",
                  "Super Deluxe Room",
                  "Premium Room",
                  "Executive Room",
                  "Family Room",
                  "Junior Suite",
                  "Suite",
                  "Executive Suite",
                  "Presidential Suite",
                  "Dormitory",
                  "Other",
                ]}
                placeholder="Select or enter room category"
                theme={selectedCategoryTheme}
                onChange={(value) =>
                  handleRoomCategoryChange(
                    room.id,
                    "roomCategory",
                    value
                  )
                }
              />
            </div>

            {/* CUSTOM ROOM CATEGORY */}
            {room.roomCategory === "Other" && (
              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  color: "#334155",
                  fontSize: "12px",
                  fontWeight: 700,
                }}
              >
                Custom Room Category

                <input
                  value={room.customRoomCategory}
                  placeholder="Enter room category"
                  onChange={(e) =>
                    handleRoomCategoryChange(
                      room.id,
                      "customRoomCategory",
                      e.target.value
                    )
                  }
                  style={{
                    padding: "11px",
                    border: `1px solid ${selectedCategoryTheme?.border}`,
                    borderRadius: "7px",
                    background: selectedCategoryTheme?.light,
                    fontSize: "13px",
                  }}
                />
              </label>
            )}

            {/* NUMBER OF ROOMS */}
            <label
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                color: "#334155",
                fontSize: "12px",
                fontWeight: 700,
              }}
            >
              Number of Rooms

              <input
                type="number"
                min="0"
                value={room.numberOfRooms}
                placeholder="Enter number of rooms"
                onChange={(e) =>
                  handleRoomCategoryChange(
                    room.id,
                    "numberOfRooms",
                    e.target.value
                  )
                }
                style={{
  height: "42px",
  minHeight: "42px",
  boxSizing: "border-box",
  padding: "0 11px",
  border: `1px solid ${selectedCategoryTheme?.border}`,
  borderRadius: "7px",
  background: selectedCategoryTheme?.light,
  fontSize: "13px",
}}
              />
            </label>



            {/* BED CONFIGURATION */}
<div
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
  }}
>
  <span>Bed Configuration</span>

  <HotelMultiSelectDropdown
    values={room.bedConfiguration || []}
    options={[
      "Single Bed",
      "Twin Beds",
      "Double Bed",
      "Queen Bed",
      "King Bed",
      "Hollywood Twin",
      "Triple Bed",
      "Bunk Bed",
      "Sofa Bed",
      "Extra Bed",
      "Other",
    ]}
    placeholder="Select bed configuration"
    theme={selectedCategoryTheme}
    onChange={(values) =>
      handleRoomCategoryChange(
        room.id,
        "bedConfiguration",
        values
      )
    }
  />
</div>

{(room.bedConfiguration || []).includes("Other") && (
  <label
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "6px",
      color: "#334155",
      fontSize: "12px",
      fontWeight: 700,
    }}
  >
    Other Bed Configuration

    <input
      type="text"
      value={room.customBedConfiguration || ""}
      placeholder="Enter bed configuration"
      onChange={(e) =>
        handleRoomCategoryChange(
          room.id,
          "customBedConfiguration",
          e.target.value
        )
      }
      style={{
        height: "42px",
        boxSizing: "border-box",
        padding: "0 11px",
        border: `1px solid ${selectedCategoryTheme?.border}`,
        borderRadius: "7px",
        background: selectedCategoryTheme?.light,
        fontSize: "13px",
      }}
    />
  </label>
)}



{/* MAXIMUM ADULTS */}
<label
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
  }}
>
  Maximum Adults
  <input
    type="number"
    min="1"
    value={room.maximumAdults}
    placeholder="Enter maximum adults"
    onChange={(e) =>
      handleRoomCategoryChange(
        room.id,
        "maximumAdults",
        e.target.value
      )
    }
    style={{
  height: "42px",
  minHeight: "42px",
  boxSizing: "border-box",
  padding: "0 11px",
  border: `1px solid ${selectedCategoryTheme?.border}`,
  borderRadius: "7px",
  background: selectedCategoryTheme?.light,
  fontSize: "13px",
}}
  />
</label>

{/* MAXIMUM CHILDREN */}
<label
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
  }}
>
  Maximum Children
  <input
    type="number"
    min="0"
    value={room.maximumChildren}
    placeholder="Enter maximum children"
    onChange={(e) =>
      handleRoomCategoryChange(
        room.id,
        "maximumChildren",
        e.target.value
      )
    }
    style={{
  height: "42px",
  minHeight: "42px",
  boxSizing: "border-box",
  padding: "0 11px",
  border: `1px solid ${selectedCategoryTheme?.border}`,
  borderRadius: "7px",
  background: selectedCategoryTheme?.light,
  fontSize: "13px",
}}
  />
</label>

{/* EXTRA BED AVAILABILITY */}
<div
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
  }}
>
  <span>Extra Bed Availability</span>
  <HotelSearchDropdown
    value={room.extraBedAvailable}
    options={["Available", "Not Available", "On Request"]}
    placeholder="Select availability"
    theme={selectedCategoryTheme}
    onChange={(value) =>
      handleRoomCategoryChange(
        room.id,
        "extraBedAvailable",
        value
      )
    }
  />
</div>



{/* MEAL PLAN */}
<div
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
  }}
>
  <span>Meal Plan</span>

  <HotelMultiSelectDropdown
    values={room.mealPlans || []}
    options={[
      "EP - Room Only",
      "CP - Breakfast",
      "MAP - Breakfast + Lunch or Dinner",
      "AP - Breakfast + Lunch + Dinner",
      "Custom",
    ]}
    placeholder="Select meal plans"
    theme={selectedCategoryTheme}
    onChange={(values) =>
      handleRoomCategoryChange(
        room.id,
        "mealPlans",
        values
      )
    }
  />
</div>

{/* CUSTOM MEAL PLAN */}
{room.mealPlans?.includes("Custom") && (
  <label
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "6px",
      color: "#334155",
      fontSize: "12px",
      fontWeight: 700,
    }}
  >
    Custom Meal Plan Description

    <input
      type="text"
      value={room.customMealPlan || ""}
      placeholder="Describe the custom meal arrangement"
      onChange={(e) =>
        handleRoomCategoryChange(
          room.id,
          "customMealPlan",
          e.target.value
        )
      }
      style={{
        height: "42px",
        minHeight: "42px",
        boxSizing: "border-box",
        padding: "0 11px",
        border: `1px solid ${selectedCategoryTheme?.border}`,
        borderRadius: "7px",
        background: selectedCategoryTheme?.light,
        fontSize: "13px",
      }}
    />
  </label>
)}




{/* ROOM AMENITIES */}
<div
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
  }}
>
  <span>Room Amenities / Facilities</span>

  <HotelMultiSelectDropdown
    values={room.amenities || []}
    options={[
      "Air Conditioning",
      "Free Wi-Fi",
      "Television",
      "Mini Bar",
      "Tea / Coffee Maker",
      "Balcony",
      "Bathtub",
      "Shower",
      "Hair Dryer",
      "Wardrobe",
      "Work Desk",
      "Safe / Locker",
      "Telephone",
      "Refrigerator",
      "Room Service",
      "Other",
    ]}
    placeholder="Select room amenities"
    theme={selectedCategoryTheme}
    onChange={(values) =>
      handleRoomCategoryChange(
        room.id,
        "amenities",
        values
      )
    }
  />
</div>

{/* CUSTOM ROOM AMENITIES */}
{room.amenities?.includes("Other") && (
  <label
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "6px",
      color: "#334155",
      fontSize: "12px",
      fontWeight: 700,
    }}
  >
    Other Room Amenities

    <input
      type="text"
      value={room.customAmenities || ""}
      placeholder="Enter additional room amenities"
      onChange={(e) =>
        handleRoomCategoryChange(
          room.id,
          "customAmenities",
          e.target.value
        )
      }
      style={{
        height: "42px",
        minHeight: "42px",
        boxSizing: "border-box",
        padding: "0 11px",
        border: `1px solid ${selectedCategoryTheme?.border}`,
        borderRadius: "7px",
        background: selectedCategoryTheme?.light,
        fontSize: "13px",
      }}
    />
  </label>
)}





{/* ROOM PHOTOS */}
<div
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
    gridColumn: "1 / -1",
  }}
>
  <span>Room Photos (Optional)</span>

  <label
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "9px",
      padding: "15px",
      border: `1px dashed ${selectedCategoryTheme?.primary}`,
      borderRadius: "8px",
      background: selectedCategoryTheme?.light,
      color: selectedCategoryTheme?.primary,
      cursor: "pointer",
      fontSize: "12px",
      fontWeight: 750,
    }}
  >
    + SELECT ROOM PHOTOS

    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      multiple
      hidden
      onChange={(e) => {
        const selectedFiles = Array.from(e.target.files || []);

        const photosWithPreview = selectedFiles.map((file) =>
          Object.assign(file, {
            previewUrl: URL.createObjectURL(file),
          })
        );

        handleRoomCategoryChange(
          room.id,
          "photos",
          [
            ...(room.photos || []),
            ...photosWithPreview,
          ]
        );

        e.target.value = "";
      }}
    />
  </label>

  {room.photos?.length > 0 && (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(135px, 1fr))",
        gap: "10px",
        padding: "12px",
        background: "#FFFFFF",
        border: "1px solid #E2E8F0",
        borderRadius: "7px",
      }}
    >
      {room.photos.map((photo, photoIndex) => (
       <div
  key={`${photo.name}-${photoIndex}`}
  style={{
    minWidth: 0,
    border: "1px solid #E2E8F0",
    borderRadius: "7px",
    overflow: "hidden",
    background: "#F8FAFC",
  }}
>
  <img
    src={
      photo.previewUrl ||
      (photo.driveFileId && hotelPhotoPreviewUrls[photo.driveFileId]) ||
      ""
    }
    alt={photo.name || "Unit photo"}
    style={{
      display: "block",
      width: "100%",
      height: "105px",
      objectFit: "cover",
      background: "#E2E8F0",
    }}
  />

  <div style={{ padding: "7px" }}>
    <div
      style={{
        fontSize: "10px",
        color: "#334155",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        marginBottom: "7px",
      }}
      title={photo.name}
    >
      {photo.name}
    </div>

    <div style={{ display: "flex", gap: "5px" }}>
      <button
        type="button"
        onClick={() => {
          const imageUrl =
            photo.previewUrl ||
            hotelPhotoPreviewUrls[photo.driveFileId];

          if (imageUrl) {
            window.open(imageUrl, "_blank");
          }
        }}
        style={{
          flex: 1,
          border: "none",
          background: selectedCategoryTheme?.light,
          color: selectedCategoryTheme?.primary,
          borderRadius: "4px",
          padding: "6px 4px",
          cursor: "pointer",
          fontSize: "10px",
          fontWeight: 700,
        }}
      >
        View
      </button>

      <button
        type="button"
        onClick={() =>
  handleRemoveRoomPhoto(room.id, photoIndex)
}
        style={{
          flex: 1,
          border: "none",
          background: "#FEF2F2",
          color: "#B91C1C",
          borderRadius: "4px",
          padding: "6px 4px",
          cursor: "pointer",
          fontSize: "10px",
          fontWeight: 700,
        }}
      >
        Remove
      </button>
    </div>
  </div>
</div>

      ))}
    </div>
  )}

  <small
    style={{
      color: "#64748B",
      fontSize: "11px",
      fontWeight: 500,
    }}
  >
    Select multiple JPG, PNG or WebP photos. Click a thumbnail's View option to open the full image.
  </small>
</div>





{/* ROOM DESCRIPTION */}
<label
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
    gridColumn: "1 / -1",
  }}
>
  Room Description
  <textarea
    value={room.roomDescription}
    placeholder="Describe the room, its features and special arrangements"
    rows={3}
    onChange={(e) =>
      handleRoomCategoryChange(
        room.id,
        "roomDescription",
        e.target.value
      )
    }
    style={{
      padding: "11px",
      border: `1px solid ${selectedCategoryTheme?.border}`,
      borderRadius: "7px",
      background: selectedCategoryTheme?.light,
      fontSize: "13px",
      resize: "vertical",
    }}
  />
</label>


          </div>
        </div>
      )}
    </div>
  );
})
)}



  <button
    type="button"
    onClick={handleAddRoomCategory}
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "7px",
      width: "100%",
      padding: "12px",
      border: `1px dashed ${selectedCategoryTheme?.primary}`,
      borderRadius: "7px",
      background: "#FFFFFF",
      color: selectedCategoryTheme?.primary,
      fontSize: "12px",
      fontWeight: 800,
      cursor: "pointer",
    }}
  >
    + ADD ANOTHER ROOM CATEGORY
  </button>
</div>

)}

</div>

<div
  style={{
    display: (activeAddEditSection === "amenities" || activeAddEditSection === "operational") ? "grid" : "none",
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: "14px",
    alignItems: "stretch",
    marginTop: "20px",
  }}
>




{/* PROPERTY AMENITIES */}
<div id="add-edit-section-amenities"

  style={{
    scrollMarginTop: addEditViewMode === "full" ? "165px" : "0px",
    display: addEditViewMode === "full" || activeAddEditSection === "amenities" ? "block" : "none",
    marginTop: "20px",
    padding: "16px",
    background: "#D9EADF",
    border: "1px solid #8DB99A",
    borderRadius: "10px",
    boxShadow: "0 2px 8px rgba(15, 35, 60, 0.035)",
  }}
>
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: "10px",
      marginBottom: "16px",
      paddingBottom: "12px",
      borderBottom: "1px solid #E8EEF4",
    }}
  >
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "34px",
        height: "34px",
        flex: "0 0 34px",
        borderRadius: "8px",
        background: selectedCategoryTheme?.light || "#EEF3FA",
        color: selectedCategoryTheme?.primary || "#173B70",
        fontSize: "12px",
        fontWeight: 900,
      }}
    >
      05
    </span>
  <span style={{ display: "grid", placeItems: "center", width: "34px", height: "34px", flex: "0 0 34px", borderRadius: "9px", background: selectedCategoryTheme?.light || "#E8F5F2", color: selectedCategoryTheme?.primary || "#138A75" }}><PropertyDetailIcon name="sparkles" size="17px" /></span>
    <span
      style={{
        color: "#17324F",
        fontSize: "14px",
        fontWeight: 850,
        letterSpacing: "0.25px",
        lineHeight: 1.3,
      }}
    >
      PROPERTY AMENITIES & FACILITIES
    </span>
  </div>

  <div
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "7px",
      color: "#334155",
      fontSize: "12px",
      fontWeight: 700,
    }}
  >
    <span>Property Amenities</span>

    <HotelMultiSelectDropdown
  values={hotelFormData.amenities || []}
  onChange={(value) =>
    handleHotelFormChange("amenities", value)
  }
  theme={selectedCategoryTheme}
  placeholder="Select property amenities"
  allowCustom={false}
  customTriggerOption="Other"
  options={getPropertyAmenityOptions(selectedAccommodationCategory?.id)}
/>
  </div>
</div>




{/* PROPERTY OPERATIONAL DETAILS */}
<div id="add-edit-section-operational"

  style={{
    scrollMarginTop: addEditViewMode === "full" ? "165px" : "0px",
    display: addEditViewMode === "full" || activeAddEditSection === "operational" ? "block" : "none",
    marginTop: "20px",
    padding: "16px",
    background: "#D8E7F0",
    border: "1px solid #8EB4CC",
    borderRadius: "10px",
    boxShadow: "0 2px 8px rgba(15, 35, 60, 0.035)",
  }}
>
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: "10px",
      marginBottom: "16px",
      paddingBottom: "12px",
      borderBottom: "1px solid #E8EEF4",
    }}
  >
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: "34px",
        height: "34px",
        padding: "0 8px",
        borderRadius: "9px",
        background: selectedCategoryTheme?.light || "#EEF3FA",
        color: selectedCategoryTheme?.primary || "#173B70",
        fontSize: "12px",
        fontWeight: 900,
      }}
    >
      06
    </span>
  <span style={{ display: "grid", placeItems: "center", width: "34px", height: "34px", flex: "0 0 34px", borderRadius: "9px", background: selectedCategoryTheme?.light || "#E8F5F2", color: selectedCategoryTheme?.primary || "#138A75" }}><PropertyDetailIcon name="clipboard-list" size="17px" /></span>
    <span
      style={{
        color: "#17324F",
        fontSize: "14px",
        fontWeight: 850,
        letterSpacing: "0.25px",
        lineHeight: 1.3,
      }}
    >
      PROPERTY OPERATIONAL DETAILS
    </span>
  </div>

  
<div
  style={{
    display: "flex",
    flexDirection: "row",
flexWrap: "wrap",
gap: "10px",
  }}
>
  {/* CHECK-IN */}
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "10px",
      flex: "1 1 180px",
minWidth: "180px",
      padding: "8px 10px",
      background: "#FFFFFF",
      border: "1px solid #CBD5E1",
      borderRadius: "7px",
    }}
  >
    <span style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
      Check-in
    </span>

    <input
      type="time"
      value={hotelFormData.checkInTime || ""}
      onChange={(e) =>
        handleHotelFormChange("checkInTime", e.target.value)
      }
      style={{
        width: "135px",
        height: "34px",
        boxSizing: "border-box",
        padding: "0 7px",
        border: "1px solid #E2E8F0",
        borderRadius: "5px",
        background: "#F8FAFC",
        color: "#173B70",
        fontSize: "12px",
      }}
    />
  </div>

  {/* CHECK-OUT */}
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "10px",
      flex: "1 1 180px",
minWidth: "180px",
      padding: "8px 10px",
      background: "#FFFFFF",
      border: "1px solid #CBD5E1",
      borderRadius: "7px",
    }}
  >
    <span style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
      Check-out
    </span>

    <input
      type="time"
      value={hotelFormData.checkOutTime || ""}
      onChange={(e) =>
        handleHotelFormChange("checkOutTime", e.target.value)
      }
      style={{
        width: "135px",
        height: "34px",
        boxSizing: "border-box",
        padding: "0 7px",
        border: "1px solid #E2E8F0",
        borderRadius: "5px",
        background: "#F8FAFC",
        color: "#173B70",
        fontSize: "12px",
      }}
    />
  </div>
</div>



{/* LANGUAGES SPOKEN */}
<div
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "7px",
    marginTop: "12px",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 700,
  }}
>
  <span>Languages Spoken</span>

  <HotelMultiSelectDropdown
    values={hotelFormData.languages || []}
    onChange={(value) =>
      handleHotelFormChange("languages", value)
    }
    theme={selectedCategoryTheme}
    placeholder="Select languages spoken"
    options={[
      "English",
      "Hindi",
      "Bengali",
      "Assamese",
      "Gujarati",
      "Kannada",
      "Malayalam",
      "Marathi",
      "Odia",
      "Punjabi",
      "Tamil",
      "Telugu",
      "Urdu",
      "French",
      "German",
      "Spanish",
      "Arabic",
      "Chinese",
      "Japanese",
      "Russian",
      "Other",
    ]}
  />
</div>


</div>
</div>




{/* PROPERTY PHOTOS */}
<div id="add-edit-section-photos"

  style={{
    scrollMarginTop: addEditViewMode === "full" ? "165px" : "0px",
    display: addEditViewMode === "full" || activeAddEditSection === "photos" ? "block" : "none",
    marginTop: "20px",
    padding: "18px",
    background: "#EEDCE4",
    border: "1px solid #C99AAF",
    borderRadius: "11px",
    boxShadow: "0 3px 12px rgba(15, 35, 60, 0.045)",
  }}
>
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: "11px",
      width: "100%",
      paddingBottom: "13px",
      marginBottom: "16px",
      borderBottom: "1px solid #E7EDF3",
    }}
  >
    <span
      aria-hidden="true"
      style={{
        display: "grid",
        placeItems: "center",
        flex: "0 0 auto",
        width: "34px",
        height: "34px",
        borderRadius: "9px",
        background: selectedCategoryTheme?.light || "#EEF3FA",
        color: selectedCategoryTheme?.primary || "#173B70",
        fontSize: "12px",
        fontWeight: 900,
      }}
    >
      07
    </span>
  <span style={{ display: "grid", placeItems: "center", width: "34px", height: "34px", flex: "0 0 34px", borderRadius: "9px", background: selectedCategoryTheme?.light || "#E8F5F2", color: selectedCategoryTheme?.primary || "#138A75" }}><PropertyDetailIcon name="images" size="17px" /></span>
    <span style={{ color: "#17324F", fontSize: "14px", fontWeight: 850, letterSpacing: "0.2px" }}>
      PROPERTY PHOTOS
    </span>
  </div>

  <div
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "8px",
      color: "#334155",
      fontSize: "12px",
      fontWeight: 700,
    }}
  >
    <span>Property Photos (Optional)</span>



{isEditingHotelProperty && (
  <button
    type="button"
    onClick={handleConnectGoogleDrive}
    style={{
      width: "100%",
      border: "1px solid #C7D6E9",
      background: "#FFFFFF",
      color: selectedCategoryTheme?.primary || "#173B70",
      borderRadius: "6px",
      padding: "9px 12px",
      cursor: "pointer",
      fontSize: "11px",
      fontWeight: 800,
    }}
  >
    CONNECT DRIVE
  </button>
)}


    <label
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "9px",
        padding: "15px",
        border: `1px dashed ${selectedCategoryTheme?.primary}`,
        borderRadius: "8px",
        background: "#FFFFFF",
        color: selectedCategoryTheme?.primary,
        cursor: "pointer",
        fontSize: "12px",
        fontWeight: 750,
      }}
    >
      + SELECT PROPERTY PHOTOS

      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => {
          const selectedFiles = Array.from(e.target.files || []);

          const photosWithPreview = selectedFiles.map((file) =>
            Object.assign(file, {
              previewUrl: URL.createObjectURL(file),
            })
          );

          handleHotelFormChange("photos", [
            ...(hotelFormData.photos || []),
            ...photosWithPreview,
          ]);

          e.target.value = "";
        }}
      />
    </label>

    {hotelFormData.photos?.length > 0 && (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(145px, 1fr))",
          gap: "10px",
          padding: "12px",
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: "7px",
        }}
      >
        {hotelFormData.photos.map((photo, photoIndex) => (
          <div
            key={`${photo.name}-${photoIndex}`}
            style={{
              minWidth: 0,
              border: "1px solid #E2E8F0",
              borderRadius: "7px",
              overflow: "hidden",
              background: "#F8FAFC",
            }}
          >
            <img
              src={
  photo.previewUrl ||
  hotelPhotoPreviewUrls[photo.driveFileId] ||
  ""
}
              alt={photo.name}
              style={{
                display: "block",
                width: "100%",
                height: "110px",
                objectFit: "cover",
                background: "#E2E8F0",
              }}
            />

            <div style={{ padding: "7px" }}>
              <div
                title={photo.name}
                style={{
                  fontSize: "10px",
                  color: "#334155",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  marginBottom: "7px",
                }}
              >
                {photo.name}
              </div>

              <div style={{ display: "flex", gap: "5px" }}>
                <button
                  type="button"
                 onClick={() => {
  const imageUrl =
    photo.previewUrl ||
    hotelPhotoPreviewUrls[photo.driveFileId];

  if (imageUrl) {
    window.open(imageUrl, "_blank");
  }
}}
                  style={{
                    flex: 1,
                    border: "none",
                    background: selectedCategoryTheme?.light,
                    color: selectedCategoryTheme?.primary,
                    borderRadius: "4px",
                    padding: "6px 4px",
                    cursor: "pointer",
                    fontSize: "10px",
                    fontWeight: 700,
                  }}
                >
                  View
                </button>

                <button
                  type="button"
                  onClick={() => handleRemovePropertyPhoto(photoIndex)}
                  style={{
                    flex: 1,
                    border: "none",
                    background: "#FEF2F2",
                    color: "#B91C1C",
                    borderRadius: "4px",
                    padding: "6px 4px",
                    cursor: "pointer",
                    fontSize: "10px",
                    fontWeight: 700,
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    )}

    <small
      style={{
        color: "#64748B",
        fontSize: "11px",
        fontWeight: 500,
      }}
    >
      Add multiple JPG, PNG or WebP photos of the property. These photos will appear in the Property Details page.
    </small>
  </div>
</div>




{/* PROPERTY STATUS */}
<div id="add-edit-section-status"

  style={{
    scrollMarginTop: addEditViewMode === "full" ? "165px" : "0px",
    display: addEditViewMode === "full" || activeAddEditSection === "status" ? "block" : "none",
    marginTop: "20px",
    padding: "18px",
    background: "#EEE5D0",
    border: "1px solid #C8B27A",
    borderRadius: "11px",
    boxShadow: "0 3px 12px rgba(15, 35, 60, 0.045)",
  }}
>
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: "11px",
      width: "100%",
      paddingBottom: "13px",
      marginBottom: "16px",
      borderBottom: "1px solid #E7EDF3",
    }}
  >
    <span
      aria-hidden="true"
      style={{
        display: "grid",
        placeItems: "center",
        flex: "0 0 auto",
        width: "34px",
        height: "34px",
        borderRadius: "9px",
        background: selectedCategoryTheme?.light || "#EEF3FA",
        color: selectedCategoryTheme?.primary || "#173B70",
        fontSize: "12px",
        fontWeight: 900,
      }}
    >
      08
    </span>
  <span style={{ display: "grid", placeItems: "center", width: "34px", height: "34px", flex: "0 0 34px", borderRadius: "9px", background: selectedCategoryTheme?.light || "#E8F5F2", color: selectedCategoryTheme?.primary || "#138A75" }}><PropertyDetailIcon name="badge-check" size="17px" /></span>
    <span style={{ color: "#17324F", fontSize: "14px", fontWeight: 850, letterSpacing: "0.2px" }}>
      PROPERTY STATUS
    </span>
  </div>

  <div
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "7px",
      maxWidth: "280px",
      color: "#334155",
      fontSize: "12px",
      fontWeight: 700,
    }}
  >
    <span>Registration Status</span>

    <OrbitzSelect
      value={hotelFormData.status || "Active"}
      onChange={(e) =>
        handleHotelFormChange("status", e.target.value)
      }
      style={{
        width: "100%",
        height: "42px",
        boxSizing: "border-box",
        padding: "0 11px",
        border: "1px solid #CBD5E1",
        borderRadius: "7px",
        background: "#FFFFFF",
        color: hotelFormData.status === "Inactive"
          ? "#B45309"
          : "#15803D",
        fontSize: "13px",
        fontWeight: 700,
        cursor: "pointer",
      }}
    >
      <option value="Active">Active</option>
      <option value="Inactive">Inactive</option>
    </OrbitzSelect>

    <small
      style={{
        color: "#64748B",
        fontSize: "11px",
        fontWeight: 500,
      }}
    >
      Inactive properties remain registered but can be excluded from normal property selection lists.
    </small>
  </div>
</div>




{hotelPropertySaveMessage && (
  <div
    style={{
      marginTop: "16px",
      padding: "12px 15px",
      borderRadius: "7px",
      background: "#ECFDF5",
      border: "1px solid #A7F3D0",
      color: "#047857",
      fontSize: "13px",
      fontWeight: 700,
    }}
  >
    {hotelPropertySaveMessage}
  </div>
)}

{hotelPropertySaveError && (
  <div
    style={{
      marginTop: "16px",
      padding: "12px 15px",
      borderRadius: "7px",
      background: "#FEF2F2",
      border: "1px solid #FECACA",
      color: "#B91C1C",
      fontSize: "13px",
      fontWeight: 700,
    }}
  >
    {hotelPropertySaveError}
  </div>
)}





    {/* FORM ACTIONS */}
    <div
      style={{
        display: "flex",
        justifyContent: "flex-end",
        gap: "10px",
        marginTop: "25px",
        padding: "12px 14px",
        flexWrap: "wrap",
        position: "sticky",
        bottom: "0",
        zIndex: 20,
        background: "rgba(255,255,255,0.96)",
        border: "1px solid #DCE5EC",
        borderRadius: "10px",
        boxShadow: "0 -5px 18px rgba(25,48,62,0.09)",
        backdropFilter: "blur(8px)",
      }}
    >
      <button
        type="button"
      onClick={() => {
  if (!confirmDiscardHotelForm()) return;
  setIsHotelFormDirty(false);
  setHotelPropertySaveMessage("");
  setHotelPropertySaveError("");

  if (isEditingHotelProperty && selectedHotelProperty?.id) {
    // Discard unsaved form changes and return to the originating property details.
    setHotelFormData(selectedHotelProperty);
    setPendingHotelPhotoDeletions([]);
    setIsEditingHotelProperty(false);
    setHotelMasterPage("details-preview");
  } else {
    // Preserve the existing Cancel behaviour for a new property registration.
    setHotelMasterPage("listing");
  }
}}
        style={{
          padding: "10px 18px",
          border: "1px solid #CBD5E1",
          borderRadius: "7px",
          background: "#FFFFFF",
          color: "#475569",
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        Cancel
      </button>





      <button
  type="button"
  onClick={handleSaveHotelProperty}
  disabled={isSavingHotelProperty}
  style={{
    padding: "10px 20px",
    border: "none",
    borderRadius: "7px",
    background: isSavingHotelProperty
      ? "#94A3B8"
      : selectedCategoryTheme?.primary || "#173B70",
    color: "#FFFFFF",
    fontWeight: 700,
    cursor: isSavingHotelProperty ? "not-allowed" : "pointer",
    opacity: isSavingHotelProperty ? 0.75 : 1,
  }}
>
  {isSavingHotelProperty ? "Saving Property..." : "Save Property"}
</button>
    </div>
  </div>
)}

  </div>


) : activeSection === "hotel-suppliers" ? (
  <div className="orbitz-glass-surface" style={{ marginTop: "12px", padding: "10px", background: "rgba(255,255,255,.10)", border: "1px solid #E1E8F0", borderRadius: "12px", width:"100%", maxWidth:"none", minWidth:0, boxSizing:"border-box", backdropFilter:"none", WebkitBackdropFilter:"none" }}>
    <HotelSuppliers
      isAdmin={isAdmin}
      accommodationTemplates={otherAccommodationTemplates}
      restoreSupplierId={supplierReturnSupplierId}
      onSupplierDetailsRestored={() => setSupplierReturnSupplierId("")}
      onViewLinkedProperty={(property, supplierId) => {
        const category = ACCOMMODATION_CATEGORIES.find(
          (item) => item.id === property.categoryId
        ) || ACCOMMODATION_CATEGORIES.find(
          (item) => String(item.label || "").trim().toLowerCase() ===
            String(property.categoryLabel || "").trim().toLowerCase()
        );

        if (!category) {
          console.error("Unable to identify linked property's accommodation category:", property);
          return;
        }

        setSupplierReturnSupplierId(supplierId || "");
        setSelectedAccommodationCategory(category);
        setSelectedHotelProperty(property);
        setActivePropertyDetailSection("home");
        setHotelMasterPage("details-preview");
        setActiveSection("hotel-master");
      }}
    />
  </div>
) : (
  <div style={{ marginTop: "25px", padding: "25px", background: "#FFFFFF", border: "1px solid #E1E8F0", borderRadius: "12px" }}>
    <h2 style={{ color: "#17324D", fontSize: "21px", fontWeight: 800, margin: 0 }}>{activeItem?.title}</h2>
    <p style={{ color: "#64748B", fontSize: "13px", margin: "6px 0 0" }}>{activeItem?.description}</p>
  </div>
)}


    </div>
  );
}
