import OrbitzSelect from "../OrbitzSelect.jsx";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { auth } from "../../firebase";
import { getHotelProperties } from "../../utils/hotelPropertyStorage";
import { getHotelStates, getHotelCities } from "../../utils/hotelLocationService";
import {
  createHotelSupplier,
  deleteHotelSupplier,
  getHotelSuppliers,
  getHotelSupplierPropertyLinks,
  linkHotelSupplierToProperty,
  setHotelSupplierActiveStatus,
  unlinkHotelSupplierFromProperty,
  updateHotelSupplier,
} from "../../utils/hotelSupplierStorage";
import {
  getEligibleSupplierMasterRecords,
  getHotelSupplierSupplierMasterLinks,
  getLinkedSupplierMasterRecords,
  linkHotelSupplierToSupplierMaster,
  unlinkHotelSupplierFromSupplierMaster,
} from "../../utils/hotelSupplierDmcLinkStorage";
import {
  createAccommodationEnquiryBlock,
  createStandaloneServiceEnquiries,
  updateAccommodationEnquiryBlock,
  updateStandaloneServiceEnquiry,
  buildSupplierApplicableRequirementBlocks,
  COMMON_QUERY_SERVICE_KEYS,
} from "../../utils/hotelSupplierQueryComposition";
import {
  createHotelSupplierQueryHistory,
  getHotelSupplierQueryHistory,
  appendHotelSupplierQueryCommunication,
  markHotelSupplierCommunicationSent,
  updateHotelSupplierQueryHistory,
  deleteHotelSupplierQueryHistory,
} from "../../utils/hotelSupplierQueryHistoryStorage";
import SupplierReplyWorkspace from "./SupplierReplyWorkspace";

const STANDARD_SUPPLIER_TYPES = [
  "Hotels",
  "Resorts",
  "Homestays",
  "Villas",
  "Safari Camps / Tented Camps",
  "Safari Lodges",
  "Guest Houses",
  "Serviced Apartments",
  "Boutique Stays",
  "Hostels",
  "Other Accommodation",
];

const INDIA_STATE_DESTINATIONS = {
  "Andhra Pradesh": ["Visakhapatnam", "Tirupati", "Vijayawada", "Araku Valley"],
  "Arunachal Pradesh": ["Tawang", "Ziro", "Itanagar", "Bomdila"],
  "Assam": ["Guwahati", "Kaziranga", "Jorhat", "Dibrugarh", "Majuli"],
  "Bihar": ["Patna", "Bodh Gaya", "Rajgir", "Nalanda"],
  "Chhattisgarh": ["Raipur", "Jagdalpur", "Bilaspur", "Chitrakote"],
  "Goa": ["Panaji", "Calangute", "Candolim", "Margao", "Palolem"],
  "Gujarat": ["Ahmedabad", "Dwarka", "Somnath", "Kutch", "Vadodara", "Gir"],
  "Haryana": ["Gurugram", "Faridabad", "Kurukshetra", "Panipat"],
  "Himachal Pradesh": ["Shimla", "Manali", "Dharamshala", "Dalhousie", "Kullu", "Spiti", "Kasol"],
  "Jharkhand": ["Ranchi", "Jamshedpur", "Deoghar", "Netarhat"],
  "Karnataka": ["Bengaluru", "Mysuru", "Coorg", "Hampi", "Gokarna", "Chikmagalur"],
  "Kerala": ["Kochi", "Munnar", "Alleppey", "Thekkady", "Wayanad", "Kovalam", "Kumarakom"],
  "Madhya Pradesh": ["Bhopal", "Indore", "Khajuraho", "Ujjain", "Kanha", "Bandhavgarh", "Pachmarhi"],
  "Maharashtra": ["Mumbai", "Pune", "Mahabaleshwar", "Lonavala", "Nashik", "Aurangabad"],
  "Manipur": ["Imphal", "Loktak Lake", "Ukhrul"],
  "Meghalaya": ["Shillong", "Cherrapunji", "Mawlynnong", "Dawki"],
  "Mizoram": ["Aizawl", "Lunglei", "Champhai"],
  "Nagaland": ["Kohima", "Dimapur", "Mon"],
  "Odisha": ["Bhubaneswar", "Puri", "Konark", "Chilika", "Cuttack"],
  "Punjab": ["Amritsar", "Ludhiana", "Jalandhar", "Patiala"],
  "Rajasthan": ["Jaipur", "Udaipur", "Jodhpur", "Jaisalmer", "Pushkar", "Bikaner", "Mount Abu", "Ranthambore"],
  "Sikkim": ["Gangtok", "Pelling", "Lachung", "Lachen", "Namchi", "Ravangla", "Yuksom"],
  "Tamil Nadu": ["Chennai", "Ooty", "Kodaikanal", "Madurai", "Rameswaram", "Kanyakumari", "Mahabalipuram"],
  "Telangana": ["Hyderabad", "Warangal", "Nizamabad"],
  "Tripura": ["Agartala", "Udaipur", "Unakoti"],
  "Uttar Pradesh": ["Agra", "Varanasi", "Lucknow", "Prayagraj", "Mathura", "Ayodhya"],
  "Uttarakhand": ["Dehradun", "Mussoorie", "Nainital", "Rishikesh", "Haridwar", "Jim Corbett", "Auli", "Chopta"],
  "West Bengal": ["Kolkata", "Darjeeling", "Kalimpong", "Siliguri", "Dooars", "Digha", "Mandarmani", "Sundarbans", "Shantiniketan"],
  "Andaman and Nicobar Islands": ["Port Blair", "Havelock Island", "Neil Island"],
  "Chandigarh": ["Chandigarh"],
  "Dadra and Nagar Haveli and Daman and Diu": ["Daman", "Diu", "Silvassa"],
  "Delhi": ["New Delhi"],
  "Jammu and Kashmir": ["Srinagar", "Gulmarg", "Pahalgam", "Jammu", "Sonamarg"],
  "Ladakh": ["Leh", "Nubra Valley", "Pangong Lake", "Kargil"],
  "Lakshadweep": ["Kavaratti", "Agatti", "Bangaram"],
  "Puducherry": ["Puducherry", "Karaikal", "Mahe"],
};
const INDIA_STATES_AND_UTS = Object.keys(INDIA_STATE_DESTINATIONS).sort((a, b) => a.localeCompare(b));

const EMPTY_FORM = {
  companyName: "",
  supplierType: "Hotels",
  supplierTypes: ["Hotels"],
  market: "Domestic",
  country: "India",
  stateProvince: "",
  city: "",
  contactPerson: "",
  mobile: "",
  whatsapp: "",
  email: "",
  website: "",
  officeAddress: "",
  taxRegistration: "",
  notes: "",
  accommodationCoverage: [{ market: "Domestic", country: "India", stateProvince: "", city: "", supplierTypes: [] }],
  serviceCapabilities: [],
};


const ADDITIONAL_CAPABILITY_LABELS = {
  TRANSPORT: "Transport / Transfers",
  ACTIVITIES: "Activities / Sightseeing",
  OTHER_GROUND_SERVICES: "Other Ground Services",
};

function capabilityLabel(serviceKey) {
  return ADDITIONAL_CAPABILITY_LABELS[String(serviceKey || "").toUpperCase()] || String(serviceKey || "").replaceAll("_", " ");
}

function supplierMasterCategoryLabel(category) {
  const value = String(category || "").trim();
  const key = value.toLowerCase();
  if (key.includes("transport")) return "Transport / Transfers";
  if (key.includes("activit")) return "Activities / Sightseeing";
  if (key === "other" || key.includes("ground")) return "Other Ground Services";
  return value;
}

function capabilityArrangementLabel(mode) {
  if (mode === "direct_provider") return "Direct provider / operates the service";
  if (mode === "arranged_by_supplier") return "Arranged by this supplier";
  if (mode === "known_third_party") return "Known third-party provider";
  return mode || "Not specified";
}

const styles = {
  page: { color: "#17324D", fontSize: 13 },
  panel: { background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, padding: 18, marginBottom: 14 },
  heading: { margin: 0, color: "#17324D", fontSize: 19, fontWeight: 800 },
  muted: { color: "#64748B", fontSize: 12 },
  input: { width: "100%", boxSizing: "border-box", padding: "10px 11px", border: "1px solid #CBD5E1", borderRadius: 7, fontSize: 13, background: "#FFFFFF", color: "#1E293B" },
  label: { display: "block", marginBottom: 6, color: "#475569", fontSize: 11, fontWeight: 800, letterSpacing: ".35px" },
  primary: { border: 0, borderRadius: 7, padding: "10px 16px", background: "#173B70", color: "#FFFFFF", fontWeight: 800, cursor: "pointer" },
  secondary: { border: "1px solid #CBD5E1", borderRadius: 7, padding: "9px 14px", background: "#FFFFFF", color: "#334155", fontWeight: 700, cursor: "pointer" },
  danger: { border: "1px solid #FECACA", borderRadius: 7, padding: "9px 14px", background: "#FFF1F2", color: "#B91C1C", fontWeight: 800, cursor: "pointer" },
};

function getSupplierDirectoryLocation(item) {
  const market = String(item?.market || "Domestic").trim().toLowerCase();
  if (market === "international") {
    return [item?.city, item?.country]
      .map((value) => String(value || "").trim())
      .filter(Boolean)
      .join(", ") || "—";
  }
  return [item?.city, item?.stateProvince]
    .map((value) => String(value || "").trim())
    .filter(Boolean)
    .join(", ") || "—";
}

function getSupplierCoverageEntries(item) {
  const saved = Array.isArray(item?.accommodationCoverage) ? item.accommodationCoverage : [];
  if (saved.length) return saved;
  const types = Array.isArray(item?.supplierTypes) && item.supplierTypes.length
    ? item.supplierTypes : [item?.supplierType];
  return [{
    market: item?.market || "Domestic",
    country: item?.country || "India",
    stateProvince: item?.stateProvince || "",
    city: item?.city || "",
    supplierTypes: types.filter(Boolean),
  }];
}

function getCoverageLocationLabel(entry) {
  const city = String(entry?.city || "").trim();
  const state = String(entry?.stateProvince || "").trim();
  const country = String(entry?.country || "").trim();
  if (city) return [city, state || country].filter(Boolean).join(", ");
  if (state) return [state, country].filter(Boolean).join(", ");
  return country || "Location not specified";
}

function currentActor() {
  return auth.currentUser?.email || auth.currentUser?.uid || "Unknown user";
}

function getSupplierCategoryImage(category) {
  const value = String(category || "").toLowerCase();
  const images = [
    { match: ["resort"], url: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=82" },
    { match: ["hotel"], url: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=82" },
    { match: ["homestay", "home stay"], url: "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=900&q=82" },
    { match: ["villa"], url: "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=900&q=82" },
    { match: ["safari camp", "tented camp", "camp"], url: "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=900&q=82" },
    { match: ["safari lodge", "lodge"], url: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=900&q=82" },
    { match: ["guest house", "guesthouse"], url: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=900&q=82" },
    { match: ["serviced apartment", "apartment"], url: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=82" },
    { match: ["boutique"], url: "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=900&q=82" },
    { match: ["hostel"], url: "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=82" },
  ];
  return images.find((item) => item.match.some((term) => value.includes(term)))?.url
    || "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=82";
}

function buildNewSourcingMessage(draft, requirements, supplier = null) {
  const contactName = String(supplier?.contactPerson || "").trim();
  const companyName = String(supplier?.companyName || "").trim();
  const greeting = contactName ? `Dear ${contactName},` : companyName ? `Dear ${companyName} Team,` : "Dear Team,";
  const lines = [greeting, "", "Greetings from Orbitz Holidays!", "", "We are preparing a travel arrangement for our clients and would appreciate your best quotation based on the requirements below:", ""];
  const customerDestinations = Array.isArray(draft.destinations) && draft.destinations.length
    ? draft.destinations.map((item) => String(item || "").trim()).filter(Boolean)
    : [draft.destination || draft.city, draft.stateProvince, draft.country].filter(Boolean);
  const location = customerDestinations.join(" • ");
  if (location) lines.push(`DESTINATION: ${location}`, "");
  const addSection = (title, pairs) => {
    const values = pairs.filter(([, value]) => String(value ?? "").trim() !== "");
    if (!values.length) return;
    lines.push(`${title.toUpperCase()}:`);
    values.forEach(([label, value]) => lines.push(`${label}: ${value}`));
    lines.push("");
  };
  if (draft.services.includes("Accommodation")) {
    addSection("Accommodation", [
      ["Accommodation type", (requirements.accommodationTypes || []).join(", ")],
      ["Check-in", requirements.checkIn], ["Check-out", requirements.checkOut],
      ["Rooms / Units", requirements.rooms], ["Adults", requirements.adults],
      ["Children", requirements.children], ["Room configuration", requirements.roomConfiguration],
      ["Category", requirements.category], ["Meal plan", requirements.mealPlan],
      ["Special requirements", requirements.accommodationNotes],
    ]);
  }
  if (draft.services.includes("Transport / Transfers")) {
    addSection("Transport / Transfers", [
      ["Travel date", requirements.travelDate], ["Pickup", requirements.pickup],
      ["Drop", requirements.drop], ["Pickup time", requirements.pickupTime],
      ["Vehicle category", requirements.vehicle], ["Vehicles", requirements.vehicleCount],
      ["Passengers", requirements.passengers], ["Luggage", requirements.luggage],
      ["Route / itinerary", requirements.route], ["Special requirements", requirements.transportNotes],
    ]);
  }
  if (draft.services.includes("Activities / Sightseeing")) {
    addSection("Activities / Sightseeing", [
      ["Activity / sightseeing date", requirements.activityDate], ["Activities / places", requirements.activities],
      ["Adults", requirements.activityAdults], ["Children", requirements.activityChildren],
      ["Duration", requirements.activityDuration], ["Guide required", requirements.guide],
      ["Tickets / entry fees", requirements.tickets], ["Transfers required", requirements.activityTransfers],
      ["Special requirements", requirements.activityNotes],
    ]);
  }
  if (draft.services.includes("Other Ground Services")) {
    addSection("Other Ground Services", [
      ["Service required", requirements.otherService], ["Service date", requirements.otherDate],
      ["Reporting time", requirements.otherTime], ["Duration", requirements.otherDuration],
      ["Quantity", requirements.otherQuantity], ["Unit / basis", requirements.otherUnit],
      ["Service specifications", requirements.otherSpecifications],
      ["Special requirements", requirements.otherNotes],
    ]);
  }
  lines.push("Kindly confirm availability and share your inclusions, applicable terms and conditions, and best net rates.", "", "We look forward to your response.", "", "Regards,", "Team Orbitz Holidays");
  return lines.join("\\n").replaceAll("\\n", "\n");
}

function formatIndividualQueryMessage(supplier, coverage, selectedServices, formData) {
  const contactName = String(supplier?.contactPerson || "").trim();
  const companyName = String(supplier?.companyName || "").trim();
  const greeting = contactName ? `Dear ${contactName},` : companyName ? `Dear ${companyName} Team,` : "Dear Team,";
  const lines = [greeting, "", "🌍 Greetings from Orbitz Holidays!", "", "We are preparing a travel arrangement for our clients and would appreciate your best quotation based on the requirements below:", ""];
  const customerDestinations = Array.isArray(coverage?.customerDestinations)
    ? coverage.customerDestinations.map((item) => String(item || "").trim()).filter(Boolean)
    : [];
  const location = customerDestinations.length
    ? customerDestinations.join(" • ")
    : [coverage?.city, coverage?.stateProvince, coverage?.country].filter(Boolean).join(", ");
  if (location) lines.push(`DESTINATION: ${location}`, "");

  const normalize = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  const selected = new Set((Array.isArray(selectedServices) ? selectedServices : []).map(normalize));
  const humanize = (key) => {
    const labels = {
      childrenAges: "Children's Ages",
      accommodationCategory: "Accommodation Category",
      mealPlan: "Meal Plan",
      roomConfiguration: "Room Configuration",
      specialRequirements: "Special Accommodation Requirements",
      specialVillaRequirements: "Special Villa Requirements",
      checkIn: "Check-in",
      checkOut: "Check-out",
    };
    return labels[key] || String(key).replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
  };
  const addSection = (title, value) => {
    if (!value || typeof value !== "object") return;
    const entries = Object.entries(value).filter(([key, item]) => {
      if (["id", "key"].includes(key) || item === null || item === undefined || item === "") return false;
      if (Array.isArray(item)) return item.length > 0 && item.some((entry) => entry && typeof entry === "object" ? Object.values(entry).some((v) => String(v ?? "").trim()) : String(entry ?? "").trim());
      if (typeof item === "object") return Object.values(item).some((v) => String(v ?? "").trim());
      return String(item).trim() !== "";
    });
    if (!entries.length) return;

    // Match the visual form sequence: occupancy/general fields, itinerary,
    // then the special-requirements fields.
    const itineraryEntry = entries.find(([key]) => key === "itinerary");
    const specialEntries = entries.filter(([key]) => /specialRequirements|customRequirements|accommodationNotes|transportNotes|activityNotes|otherNotes/i.test(key));
    const regularEntries = entries.filter(([key]) => key !== "itinerary" && !/specialRequirements|customRequirements|accommodationNotes|transportNotes|activityNotes|otherNotes/i.test(key));
    const orderedEntries = [...regularEntries, ...(itineraryEntry ? [itineraryEntry] : []), ...specialEntries];

    const rendered = [];
    orderedEntries.forEach(([key, item]) => {
      if (key === "itinerary" && Array.isArray(item)) {
        const rows = item.map((row) => {
          if (!row || typeof row !== "object") return String(row ?? "").trim();
          return [
            row.destination ? `Destination: ${row.destination}` : "",
            row.nights ? `Nights: ${row.nights}` : "",
            row.checkIn ? `Check-in: ${row.checkIn}` : "",
            row.checkOut ? `Check-out: ${row.checkOut}` : "",
            row.touristSpots?.length ? `Tourist Spots: ${Array.isArray(row.touristSpots) ? row.touristSpots.join(", ") : row.touristSpots}` : "",
            row.customSpots ? `Other Spots: ${row.customSpots}` : "",
          ].filter(Boolean).join(" | ");
        }).filter(Boolean);
        if (rows.length) rendered.push(`OVERNIGHT ITINERARY:\n${rows.join("\n")}`);
        return;
      }
      if (Array.isArray(item)) {
        item.forEach((entry, index) => {
          if (entry && typeof entry === "object") {
            const detail = Object.entries(entry).filter(([, v]) => String(v ?? "").trim()).map(([k, v]) => `${humanize(k)}: ${v}`).join("; ");
            if (detail) rendered.push(`${humanize(key)} ${index + 1}: ${detail}`);
          } else if (String(entry ?? "").trim()) rendered.push(`${humanize(key)}: ${entry}`);
        });
      } else if (item && typeof item === "object") {
        const detail = Object.entries(item).filter(([, v]) => String(v ?? "").trim()).map(([k, v]) => `${humanize(k)}: ${v}`).join("; ");
        if (detail) rendered.push(`${humanize(key)}: ${detail}`);
      } else if (String(item).trim()) rendered.push(`${humanize(key)}: ${item}`);
    });
    if (!rendered.length) return;
    lines.push(`${title.toUpperCase()} REQUIREMENTS`, ...rendered, "");
  };

  // Individual Query's selected services contain the actual accommodation
  // category labels (e.g. Hotels, Homestays), not only the umbrella
  // "Accommodation" key. Recognise both representations.
  const accommodationForms = [
    ["Hotels", "hotel"], ["Homestays", "homestay"], ["Resorts", "resort"],
    ["Villas", "villa"], ["Safari Camps / Tented Camps", "safariCamp"],
    ["Safari Lodges", "safariLodge"], ["Guest Houses", "guestHouse"],
    ["Serviced Apartments", "servicedApartment"], ["Boutique Stays", "boutiqueStay"],
    ["Hostels", "hostel"], ["Other Accommodation", "otherAccommodation"],
  ];
  const accommodationAliases = {
    hotels: ["hotel", "hotels"],
    homestays: ["homestay", "homestays"],
    resorts: ["resort", "resorts"],
    villas: ["villa", "villas"],
    safaricampstentedcamps: ["safaricamps", "safaritentedcamps", "safaricampstentedcamps"],
    safarilodges: ["safarilodge", "safarilodges"],
    guesthouses: ["guesthouse", "guesthouses"],
    servicedapartments: ["servicedapartment", "servicedapartments"],
    boutiquestays: ["boutiquestay", "boutiquestays"],
    hostels: ["hostel", "hostels"],
    otheraccommodation: ["otheraccommodation"],
  };
  const selectedAccommodation = accommodationForms.filter(([label]) => {
    const key = normalize(label);
    return selected.has(key) || (accommodationAliases[key] || []).some((alias) => selected.has(alias));
  });
  const umbrellaAccommodationSelected = selected.has("accommodation");
  const formsToRender = umbrellaAccommodationSelected
    ? accommodationForms.filter(([, key]) => formData[key])
    : selectedAccommodation;

  formsToRender.forEach(([label, key]) => addSection(label, formData[key]));

  if ((umbrellaAccommodationSelected || selectedAccommodation.length) && formData.otherAccommodationTemplateValues) {
    const customValues = Object.fromEntries(Object.entries(formData.otherAccommodationTemplateValues).filter(([, value]) =>
      Array.isArray(value) ? value.length > 0 : String(value ?? "").trim() !== ""
    ));
    if (Object.keys(customValues).length) addSection("Other Accommodation Custom Fields", customValues);
  }

  if (selected.has(normalize("Transport / Transfers"))) addSection("TRANSPORT / TRANSFERS ENQUIRY", formData.transport);
  if (selected.has(normalize("Activities / Sightseeing"))) addSection("ACTIVITIES / SIGHTSEEING ENQUIRY", formData.activities);
  if (selected.has(normalize("Other Ground Services"))) addSection("OTHER GROUND SERVICES ENQUIRY", formData.otherGround);

  lines.push("🙏 Kindly confirm availability and share your inclusions, applicable terms and conditions, and best net rates.", "", "We look forward to your response.", "", "Regards,", "Team Orbitz Holidays");
  return lines.join("\n");
}

function normalizeSourcingText(value) {
  return String(value || "").trim().toLocaleLowerCase().replace(/\s+/g, " ");
}

function getSourcingCoverageMatch(supplier, draft) {
  return getSupplierCoverageEntries(supplier).filter((entry) => {
    if (normalizeSourcingText(entry.market || "Domestic") !== normalizeSourcingText(draft.market)) return false;
    if (normalizeSourcingText(entry.country) !== normalizeSourcingText(draft.country)) return false;
    if (draft.stateProvince && normalizeSourcingText(entry.stateProvince) !== normalizeSourcingText(draft.stateProvince)) return false;
    if (draft.city && entry.city && normalizeSourcingText(entry.city) !== normalizeSourcingText(draft.city)) return false;
    return true;
  });
}

function getSourcingServiceMatches(supplier, draft, coverageEntries, directoryServices = []) {
  const services = [];
  const allLabels = directoryServices.map(normalizeSourcingText);
  if (draft.services.includes("Accommodation")) {
    const requestedTypes = (draft.accommodationTypes || [])
      .map(normalizeSourcingText)
      .filter(Boolean);

    // An umbrella Accommodation selection does not mean every category
    // registered by a supplier has been requested. Only carry category
    // requirements into the message when the user explicitly selected them.
    const matchingTypes = requestedTypes.length
      ? [...new Set(coverageEntries.flatMap((entry) => Array.isArray(entry.supplierTypes) ? entry.supplierTypes : []))]
          .filter((type) => requestedTypes.includes(normalizeSourcingText(type)))
      : [];

    // Keep the supplier eligible for a general accommodation enquiry when
    // the umbrella service is selected, but leave accommodationTypes empty.
    // This prevents registered supplier categories/default form values from
    // being mistaken for categories selected by the user.
    if (coverageEntries.length && (!requestedTypes.length || matchingTypes.length)) {
      services.push({ key: "Accommodation", accommodationTypes: matchingTypes });
    }
  }
  const hasLabel = (terms) => allLabels.some((label) => terms.some((term) => label.includes(term)));
  if (draft.services.includes("Transport / Transfers") && hasLabel(["transport", "transfer", "vehicle", "car rental"])) services.push({ key: "Transport / Transfers" });
  if (draft.services.includes("Activities / Sightseeing") && hasLabel(["activit", "sightseeing", "excursion", "ticket", "guide"])) services.push({ key: "Activities / Sightseeing" });
  if (draft.services.includes("Other Ground Services") && hasLabel(["other ground", "ground service", "ground support", "airport assistance", "meet and greet", "porterage"])) services.push({ key: "Other Ground Services" });
  return services;
}

function buildSupplierSourcingMessage(draft, requirements, matchedServices, supplier = null, composition = null) {
  // The enquiry must carry every accommodation category explicitly selected
  // in the Common Query form, not only the subset used to qualify this supplier.
  // Supplier matching still decides which suppliers are eligible; the message
  // preserves the user's complete requested category list.
  const requestedAccommodationTypes = Array.isArray(requirements?.accommodationTypes)
    ? requirements.accommodationTypes
    : Array.isArray(draft?.accommodationTypes)
      ? draft.accommodationTypes
      : [];
  // For a selected supplier, only use accommodation categories matched to its
  // registered coverage. Before supplier selection, preserve the full request.
  const accommodationMatch = (Array.isArray(matchedServices) ? matchedServices : [])
    .find((service) => service?.key === "Accommodation");
  const matchedAccommodationTypes = [...new Set(
    (supplier
      ? (accommodationMatch && Array.isArray(accommodationMatch.accommodationTypes)
          ? accommodationMatch.accommodationTypes
          : [])
      : requestedAccommodationTypes)
      .map((type) => String(type || "").trim()).filter(Boolean)
  )];
  const independentServiceKeys = [
    "Transport / Transfers",
    "Activities / Sightseeing",
    "Other Ground Services",
  ];
  const matchedServiceKeys = matchedServices
    .map((service) => service.key)
    .filter((key) => independentServiceKeys.includes(key));
  const supplierDraft = {
    ...draft,
    // Linked service requirements are rendered from their independent blocks below.
    // Keep the legacy global service sections out of this supplier-specific message.
    services: matchedServices.some((service) => service.key === "Accommodation") ? ["Accommodation"] : [],
    accommodationTypes: matchedAccommodationTypes,
  };
  // Build the preview from the live Common Query requirement state. The
  // category-specific detail objects are also read from the current render's
  // composition snapshot, so every form edit is reflected immediately.
  const liveRequirements = { ...requirements, accommodationTypes: matchedAccommodationTypes };
  const lines = [buildNewSourcingMessage(supplierDraft, liveRequirements, supplier)];
  const snapshot = composition || { accommodationBlocks: [], standaloneServices: {} };
  // Accommodation-linked transport/activity requirements belong only to suppliers
  // that actually matched an accommodation category. A transport-only supplier
  // receives the independent service enquiry, never every accommodation block.
  // Linked service blocks follow the supplier match:
  // - If the supplier matches Accommodation + a linked service, include only
  //   the linked blocks for the accommodation categories it actually matches.
  // - If the supplier matches a linked service (e.g. Transfers) but no
  //   Accommodation category, include that service's blocks for every
  //   accommodation category selected in Section 02. This preserves the
  //   Transfers-only supplier workflow requested by the user.
  const linkedBlockAccommodationTypes = accommodationMatch
    ? matchedAccommodationTypes
    : requestedAccommodationTypes;
  const applicableBlocks = linkedBlockAccommodationTypes.length && matchedServiceKeys.length
    ? buildSupplierApplicableRequirementBlocks(
        snapshot.accommodationBlocks || [],
        linkedBlockAccommodationTypes,
        matchedServiceKeys,
      )
    : [];
  const fieldLabels = {
    childrenAges: "Children's Ages",
    accommodationCategory: "Accommodation Category",
    mealPlan: "Meal Plan",
    roomConfiguration: "Room Configuration",
    roomCategory: "Room Category",
    roomCategoryCustom: "Custom Room Category",
    specialRequirements: "Special Requirements",
    specialVillaRequirements: "Special Villa Requirements",
    specialAccommodationRequirements: "Special Accommodation Requirements",
    specialRequirementsOther: "Special Requirements",
    checkIn: "Check-in",
    checkOut: "Check-out",
    pickupTime: "Pickup Time",
    travelDate: "Travel Date",
    sightseeingDate: "Sightseeing Date",
    reportingTime: "Reporting Time",
  };
  const humanize = (key) => fieldLabels[key] || String(key)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());
  const renderPairs = (value, sectionLabel = "") => {
    if (!value || typeof value !== "object") return [];
    const entries = Object.entries(value).filter(([key, item]) =>
      !["id", "key"].includes(key) && item !== null && item !== undefined && item !== ""
    );

    // The form UI places OVERNIGHT ITINERARY after the occupancy / room-count
    // and other accommodation selections, and before the final special-requirements field.
    // State objects initialise itinerary first, so explicitly move it to match the form.
    const itineraryEntry = entries.find(([key]) => key === "itinerary");
    const specialRequirementEntries = entries.filter(([key]) =>
      /specialRequirements|customRequirements|accommodationNotes|transportNotes|activityNotes|otherNotes/i.test(key)
    );
    const regularEntries = entries.filter(([key]) =>
      key !== "itinerary" && !/specialRequirements|customRequirements|accommodationNotes|transportNotes|activityNotes|otherNotes/i.test(key)
    );
    const orderedEntries = [
      ...regularEntries,
      ...(itineraryEntry ? [itineraryEntry] : []),
      ...specialRequirementEntries,
    ];

    return orderedEntries.flatMap(([key, item]) => {
      if (key === "itinerary" && Array.isArray(item)) {
        const itineraryRows = item.map((row) => {
          if (!row || typeof row !== "object") return String(row ?? "").trim();
          const rowParts = [
            row.destination ? `Destination: ${row.destination}` : "",
            row.nights ? `Nights: ${row.nights}` : "",
            row.checkIn ? `Check-in: ${row.checkIn}` : "",
            row.checkOut ? `Check-out: ${row.checkOut}` : "",
            row.touristSpots?.length ? `Tourist Spots: ${Array.isArray(row.touristSpots) ? row.touristSpots.join(", ") : row.touristSpots}` : "",
            row.customSpots ? `Other Spots: ${row.customSpots}` : "",
          ].filter(Boolean);
          return rowParts.join(" | ");
        }).filter(Boolean);
        return itineraryRows.length ? [`OVERNIGHT ITINERARY:\n${itineraryRows.join("\n")}`] : [];
      }
      if (Array.isArray(item)) {
        const entries = item.map((entry) => typeof entry === "object" && entry !== null
          ? Object.entries(entry).filter(([, v]) => String(v ?? "").trim()).map(([k, v]) => `${humanize(k)}: ${v}`).join("; ")
          : String(entry ?? "").trim()).filter(Boolean);
        return entries.length ? [`${humanize(key)}: ${entries.join(" | ")}`] : [];
      }
      if (typeof item === "object") {
        const detail = Object.entries(item).filter(([, v]) => String(v ?? "").trim()).map(([k, v]) => `${humanize(k)}: ${v}`).join("; ");
        return detail ? [`${humanize(key)}: ${detail}`] : [];
      }
      const label = key === "specialRequirements" && sectionLabel
        ? (sectionLabel.toLowerCase().includes("hotel") ? "Special Accommodation Requirements" : humanize(key))
        : humanize(key);
      return String(item).trim() ? [`${label}: ${item}`] : [];
    });
  };
  const accommodationSections = [];
  const accommodationDetails = snapshot.accommodationDetails || {};
  const normalizeCategory = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  const canonicalAccommodationCategory = (value) => {
    const key = normalizeCategory(value);
    if (key.includes("safari") && (key.includes("camp") || key.includes("tented"))) return "safaricamp";
    if (key.includes("guesthouse")) return "guesthouse";
    if (key.includes("servicedapartment")) return "servicedapartment";
    if (key.includes("boutique")) return "boutiquestay";
    if (key.includes("hostel")) return "hostel";
    if (key.includes("safarilodge")) return "safarilodge";
    if (key.includes("homestay")) return "homestay";
    if (key.includes("resort")) return "resort";
    if (key.includes("villa")) return "villa";
    if (key.includes("hotel")) return "hotel";
    if (key.includes("otheraccommodation")) return "otheraccommodation";
    return key.replace(/s$/, "");
  };
  const accommodationStateByCategory = [
    ["Hotels", "hotelQuery", "hotel"],
    ["Homestays", "homestayQuery", "homestay"],
    ["Resorts", "resortQuery", "resort"],
    ["Villas", "villaQuery", "villa"],
    ["Safari Camps / Tented Camps", "safariCampQuery", "safaricamp"],
    ["Safari Lodges", "safariLodgeQuery", "safarilodge"],
    ["Guest Houses", "guestHouseQuery", "guesthouse"],
    ["Serviced Apartments", "servicedApartmentQuery", "servicedapartment"],
    ["Boutique Stays", "boutiqueStayQuery", "boutiquestay"],
    ["Hostels", "hostelQuery", "hostel"],
    ["Other Accommodation", "otherAccommodationQuery", "otheraccommodation"],
  ];
  const accommodationDefaultsByStateKey = {
    hotelQuery: { rooms: "1", adults: "2", children: "0" },
    homestayQuery: { rooms: "1", adults: "2", children: "0" },
    resortQuery: { rooms: "1", adults: "2", children: "0" },
    villaQuery: { bedrooms: "1", adults: "2", children: "0" },
    safariCampQuery: { tents: "1", adults: "2", children: "0" },
    safariLodgeQuery: { rooms: "1", adults: "2", children: "0" },
    guestHouseQuery: { rooms: "1", adults: "2", children: "0" },
    servicedApartmentQuery: { units: "1", adults: "2", children: "0" },
    boutiqueStayQuery: { rooms: "1", adults: "2", children: "0" },
    hostelQuery: { privateRooms: "0", adults: "2", children: "0" },
    otherAccommodationQuery: { units: "1", adults: "2", children: "0" },
  };
  matchedAccommodationTypes.forEach((matchedCategory) => {
    const canonicalKey = canonicalAccommodationCategory(matchedCategory);
    const entry = accommodationStateByCategory.find(([, , categoryKey]) => categoryKey === canonicalKey);
    if (!entry) return;
    const [, stateKey] = entry;
    const liveDetail = accommodationDetails[stateKey];
    const detail = {
      ...(accommodationDefaultsByStateKey[stateKey] || {}),
      ...(liveDetail && typeof liveDetail === "object" ? liveDetail : {}),
    };
    const pairs = renderPairs(detail, matchedCategory);
    if (pairs.length) accommodationSections.push(`${matchedCategory.toUpperCase()} – ACCOMMODATION REQUIREMENTS:\n${pairs.join("\n")}`);
  });

  // Custom accommodation templates (e.g. Tree House) have two independent
  // Common Query value stores: the shared accommodation-detail form and the
  // Admin-configured template fields. Include both, preserving live edits.
  (snapshot.otherAccommodationTemplates || []).forEach((template) => {
    const category = String(template.accommodationType || "").trim();
    if (!matchedAccommodationTypes.some((type) => normalizeCategory(type) === normalizeCategory(category))) return;

    const baseDetails = snapshot.otherAccommodationBaseDetails?.[category] || {
      itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
      accommodationTypeCustom: "", unitConfiguration: "", unitConfigurationCustom: "",
      units: "1", bedrooms: "", bathrooms: "", adults: "2", children: "0", childrenAges: "",
      occupancy: "", mealArrangement: "", bathroomType: "", facilities: "", customRequirements: "", specialRequirements: "",
    };
    const values = {};
    (template.fields || []).forEach((field) => {
      const fieldKey = String(field.name || field.id || field.label || "").trim();
      const valueKey = `${category}::${fieldKey}`;
      const liveValue = snapshot.otherAccommodationTemplateValues?.[valueKey];
      const value = liveValue !== undefined
        ? liveValue
        : (field.defaultValue ?? field.default ?? field.initialValue ?? (field.type === "multiselect" ? [] : ""));
      const hasValue = Array.isArray(value) ? value.length > 0 : String(value ?? "").trim() !== "";
      if (hasValue) values[field.label || fieldKey] = Array.isArray(value) ? value.join(", ") : value;
    });

    const pairs = [
      ...renderPairs(baseDetails, category),
      ...renderPairs(values, category),
    ];
    if (pairs.length) accommodationSections.push(`${category.toUpperCase()} – ACCOMMODATION REQUIREMENTS:\n${pairs.join("\n")}`);
  });

  const serviceSections = [];
  applicableBlocks.forEach((block) => {
    matchedServiceKeys.forEach((serviceKey) => {
      const pairs = renderPairs(block.serviceRequirements?.[serviceKey]);
      if (pairs.length) serviceSections.push(`${block.category.toUpperCase()} – ${serviceKey.toUpperCase()}:\n${pairs.join("\n")}`);
    });
  });
  // Standalone service requirements are independent of accommodation.
  // Include them whenever the supplier matched that service capability, whether
  // or not accommodation categories were also selected in the overall query.
  matchedServiceKeys.forEach((serviceKey) => {
    const alreadyIncludedAsLinkedBlock = applicableBlocks.some((block) => {
      const linkedValues = block.serviceRequirements?.[serviceKey];
      return linkedValues && typeof linkedValues === "object"
        && Object.values(linkedValues).some((value) => value !== "" && value !== null && value !== undefined);
    });
    if (alreadyIncludedAsLinkedBlock) return;
    const pairs = renderPairs(snapshot.standaloneServices?.[serviceKey]);
    if (pairs.length) serviceSections.push(`${serviceKey.toUpperCase()} ENQUIRY:\n${pairs.join("\n")}`);
  });
  // buildNewSourcingMessage() already includes the availability request and
  // signature. Separate that closing block before adding the service details,
  // otherwise the accommodation/service sections end up after "Regards".
  const originalMessage = String(lines[0] || "").trim();
  const closingMatch = originalMessage.match(
    /\n(?=(?:🙏\s*)?(?:Kindly confirm availability|Kindly share availability|We would appreciate availability|We look forward to your response\.|Regards,))/i
  );
  const base = (closingMatch
    ? originalMessage.slice(0, closingMatch.index)
    : originalMessage
  ).trim();
  const closing = closingMatch
    ? originalMessage.slice(closingMatch.index).trim()
    : ["Kindly share availability, inclusions and your best net rates.", "", "Regards,", "Team Orbitz Holidays"].join("\n");

  const composed = [base, ...accommodationSections, ...serviceSections, closing]
    .filter((part) => part !== "")
    .join("\n\n");
  // Deduplicate repeated closing/signature lines, including older drafts
  // where Regards was inserted twice with blank lines between occurrences.
  const seenClosingLines = new Set();
  const cleanedLines = composed.split(/\r?\n/).map((line) => line.trim()).filter((line) => {
    const key = line.toLocaleLowerCase();
    if (key === "regards," || key === "team orbitz holidays") {
      if (seenClosingLines.has(key)) return false;
      seenClosingLines.add(key);
    }
    return true;
  });
  return cleanedLines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}


// Email-friendly presentation for Individual Query.
// Keeps the WhatsApp formatter separate and avoids WhatsApp-only asterisk markup.
function formatEmailSourcingMessage(message) {
  const sectionEmoji = (heading) => {
    const value = String(heading || "").toUpperCase();
    if (value.includes("DESTINATION")) return "📍";
    if (value.includes("ACCOMMODATION") || value.includes("HOTEL") || value.includes("HOMESTAY") || value.includes("RESORT") || value.includes("VILLA") || value.includes("HOSTEL") || value.includes("LODGE") || value.includes("CAMP")) return "🏨";
    if (value.includes("TRANSPORT") || value.includes("TRANSFER")) return "🚗";
    if (value.includes("ACTIVIT") || value.includes("SIGHTSEEING")) return "🏟️";
    if (value.includes("GROUND SERVICE")) return "🧭";
    return "📌";
  };

  const lines = String(message || "").split(/\r?\n/).map((rawLine) =>
    String(rawLine || "")
      .replace(/\uFFFD/g, "")
      .replace(/\\/g, "")
      .replace(/\*/g, "")
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .trim()
  );

  const output = [];
  lines.forEach((line) => {
    if (!line) {
      if (output.length && output[output.length - 1] !== "") output.push("");
      return;
    }
    if (/^Greetings from Orbitz Holidays!?$/i.test(line)) {
      output.push("🌍 *Greetings from Orbitz Holidays!*");
      return;
    }
    if (/^Please share your best quotation for the following requirements:$/i.test(line)) {
      output.push("We would appreciate your best quotation for the requirements outlined below:");
      return;
    }
    if (/^DESTINATION\s*:/i.test(line)) {
      output.push(`${sectionEmoji("DESTINATION")} *DESTINATION:* ${line.replace(/^DESTINATION\s*:/i, "").trim()}`);
      return;
    }
    if (/^(Kindly share availability|We would appreciate availability)/i.test(line)) {
      output.push(`🙏 ${line}`);
      return;
    }
    if (/^Regards,$/i.test(line)) {
      // The source Individual Query message already includes the closing sentence.
      // Do not insert it again while formatting the email body.
      output.push("Regards,");
      return;
    }
    if (/^Team Orbitz Holidays$/i.test(line)) {
      output.push("*Team Orbitz Holidays*");
      return;
    }
    if (/^[A-Z0-9][A-Z0-9 /&()–—.,-]{2,}:?$/.test(line)) {
      const heading = line.replace(/:$/, "").trim();
      output.push(`${sectionEmoji(heading)} *${heading}:*`);
      return;
    }
    const pair = line.match(/^([^:]{2,}):\s*(.*)$/);
    if (pair) {
      output.push(`*${pair[1].trim()}:* ${pair[2].trim()}`);
      return;
    }
    output.push(line);
  });

  return output.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

// Convert both clean enquiry text and legacy/preformatted text into one
// predictable WhatsApp-safe format. The source message remains unchanged.
function formatWhatsAppSourcingMessage(message) {
  const sectionEmoji = (heading) => {
    const value = String(heading || "").toUpperCase();
    if (value.includes("DESTINATION")) return "\u{1F4CD}";
    if (value.includes("ACCOMMODATION") || value.includes("HOTEL") || value.includes("HOMESTAY") || value.includes("RESORT") || value.includes("VILLA") || value.includes("HOSTEL") || value.includes("LODGE") || value.includes("CAMP")) return "\u{1F3E8}";
    if (value.includes("TRANSPORT") || value.includes("TRANSFER")) return "\u{1F697}";
    if (value.includes("ACTIVIT") || value.includes("SIGHTSEEING")) return "\u{1F3DF}\u{FE0F}";
    if (value.includes("GROUND SERVICE")) return "\u{1F9ED}";
    return "\u{1F4CC}";
  };

  const plainLine = (rawLine) => String(rawLine || "")
    // Remove replacement characters from previously corrupted emoji,
    // escaped markdown slashes, and existing asterisks before reformatting.
    .replace(/\uFFFD/g, "")
    .replace(/\\+/g, "")
    .replace(/\*/g, "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim();

  const lines = String(message || "").split(/\r?\n/).map(plainLine);
  const output = [];

  lines.forEach((line) => {
    if (!line) {
      if (output.length && output[output.length - 1] !== "") output.push("");
      return;
    }

    if (/^Greetings from Orbitz Holidays!?$/i.test(line)) {
      output.push("\u{1F30D} *Greetings from Orbitz Holidays!*");
      return;
    }
    if (/^Please share your best quotation for the following requirements:$/i.test(line)) {
      output.push("We would appreciate your best quotation for the following requirements:");
      return;
    }
    if (/^DESTINATION\s*:/i.test(line)) {
      output.push(`${sectionEmoji("DESTINATION")} *DESTINATION:* ${line.replace(/^DESTINATION\s*:/i, "").trim()}`);
      return;
    }
    if (/^(Kindly share availability|We would appreciate availability)/i.test(line)) {
      output.push(`\u{1F64F} ${line}`);
      return;
    }
    if (/^Regards,$/i.test(line)) {
      output.push("Regards,");
      return;
    }
    if (/^Team Orbitz Holidays$/i.test(line)) {
      output.push("*Team Orbitz Holidays*");
      return;
    }

    // Section headings are bolded with WhatsApp's single-asterisk syntax.
    if (/^[A-Z0-9][A-Z0-9 /&()–—.,-]{2,}:?$/.test(line)) {
      const heading = line.replace(/:$/, "").trim();
      output.push(`${sectionEmoji(heading)} *${heading}:*`);
      return;
    }

    // Field labels are bold; values are preserved as entered.
    const pair = line.match(/^([^:]{2,55}):\s*(.*)$/);
    if (pair) {
      output.push(`*${pair[1].trim()}:* ${pair[2]}`);
      return;
    }
    output.push(line);
  });

  return output.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}



async function prepareWhatsAppWithOrbitzHelper(rawMobile, message) {
  // A blank number is intentional: Orbitz Helper will open WhatsApp Web
  // in New Chat mode so staff can enter the recipient manually.
  let mobile = String(rawMobile || "").replace(/\D/g, "");
  if (mobile.length === 10) mobile = `91${mobile}`;
  if (mobile && (mobile.length !== 12 || !mobile.startsWith("91"))) {
    throw new Error("Enter a valid Indian WhatsApp mobile number, or leave it blank to choose the recipient manually.");
  }

  const response = await fetch("http://127.0.0.1:38765/prepare-whatsapp-message", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mobile, message: String(message || "") }),
  });

  let result = {};
  try { result = await response.json(); } catch (_) {}
  if (!response.ok || (result.status && result.status !== "OK")) {
    throw new Error(result.message || result.error || "Orbitz Helper could not prepare the WhatsApp message.");
  }
  return result;
}

function SupplierCoverageLocationFields({ entry, index, suppliers, updateCoverageField }) {
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [statesLoading, setStatesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [customCity, setCustomCity] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (entry.market === "Domestic") {
        setStates(INDIA_STATES_AND_UTS);
        return;
      }
      if (!entry.country?.trim()) { setStates([]); return; }
      setStatesLoading(true);
      try {
        const result = await getHotelStates(entry.country.trim());
        if (!cancelled) setStates(Array.isArray(result) ? result : []);
      } catch (error) {
        console.error("Unable to load supplier coverage states:", error);
        if (!cancelled) setStates([]);
      } finally { if (!cancelled) setStatesLoading(false); }
    };
    load();
    return () => { cancelled = true; };
  }, [entry.market, entry.country]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setCities([]);
      if (!entry.country?.trim() || !entry.stateProvince?.trim()) return;
      setCitiesLoading(true);
      try {
        const result = await getHotelCities(entry.country.trim(), entry.stateProvince.trim());
        if (!cancelled) {
          const savedCities = suppliers.flatMap((supplier) => (supplier.accommodationCoverage || [])
            .filter((coverage) => coverage.country === entry.country && coverage.stateProvince === entry.stateProvince)
            .map((coverage) => coverage.city)).filter(Boolean);
          setCities([...new Set([...(Array.isArray(result) ? result : []), ...savedCities])].sort((a,b)=>a.localeCompare(b)));
        }
      } catch (error) {
        console.error("Unable to load supplier coverage cities:", error);
        if (!cancelled) setCities([]);
      } finally { if (!cancelled) setCitiesLoading(false); }
    };
    load();
    return () => { cancelled = true; };
  }, [entry.country, entry.stateProvince, suppliers]);

  const currentCityIsListed = Boolean(entry.city) && cities.some((city) => city.toLowerCase() === String(entry.city).toLowerCase());
  const showCustomCity = customCity || (Boolean(entry.city) && !currentCityIsListed);
  return <>
    <Field label="STATE / UT *">
      {entry.market === "Domestic" ? (
        <OrbitzSelect required style={styles.input} value={entry.stateProvince || ""} onChange={(e) => { updateCoverageField(index, "stateProvince", e.target.value); updateCoverageField(index, "city", ""); setCustomCity(false); }}>
          <option value="">Select State / UT</option>{INDIA_STATES_AND_UTS.map((state) => <option key={state} value={state}>{state}</option>)}
        </OrbitzSelect>
      ) : (
        <input required list={`orbitz-coverage-states-${index}`} style={styles.input} value={entry.stateProvince || ""} onChange={(e) => { updateCoverageField(index, "stateProvince", e.target.value); updateCoverageField(index, "city", ""); }} placeholder={statesLoading ? "Loading states / provinces..." : "Select or type state / province"} />
      )}
      {entry.market === "International" && <datalist id={`orbitz-coverage-states-${index}`}>{states.map((state) => <option key={state} value={state} />)}</datalist>}
      <small style={{ color: "#64748B", fontSize: 10 }}>{statesLoading ? "Loading location suggestions..." : entry.market === "Domestic" ? "Select from all Indian States and Union Territories." : states.length ? `${states.length} suggestions loaded. Custom entry is also available.` : "No suggestions available; enter state / province manually."}</small>
    </Field>
    <Field label="CITY / DESTINATION (OPTIONAL)">
      <OrbitzSelect style={styles.input} disabled={!entry.stateProvince} value={showCustomCity ? "__custom__" : (entry.city || "")} onChange={(e) => { const value = e.target.value; setCustomCity(value === "__custom__"); updateCoverageField(index, "city", value === "__custom__" ? "" : value); }}>
        <option value="">Entire state / province</option>
        {cities.map((city) => <option key={city} value={city}>{city}</option>)}
        <option value="__custom__">＋ Custom entry</option>
      </OrbitzSelect>
      {showCustomCity && <input style={{ ...styles.input, marginTop: 6 }} value={entry.city || ""} onChange={(e) => updateCoverageField(index, "city", e.target.value)} placeholder="Enter custom city / destination" />}
      <small style={{ color: "#64748B", fontSize: 10 }}>{citiesLoading ? "Loading cities for selected state..." : cities.length ? `${cities.length} city / destination suggestions available.` : "Select a state to load city suggestions."}</small>
    </Field>
  </>;
}

function Field({ label, children, span, labelColor }) {
  return (
    <div
      style={{
        gridColumn: span ? "1 / -1" : undefined,
        minWidth: 0,
      }}
    >
      <label
        style={{
          ...styles.label,
          ...(labelColor ? { color: labelColor } : {}),
          textAlign: "left",
          ...(span
            ? {
                borderLeft: "4px solid #9333A8",
                paddingLeft: 9,
                marginBottom: 8,
              }
            : {}),
        }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}


function HotelAccommodationQueryForm({ value, onChange }) {
  const setValue = (updater) => onChange(typeof updater === "function" ? updater(value) : updater);
  return (
                    <div style={{ border: "1px solid #1E40AF", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "#1D4ED8", borderBottom: "1px solid #1E40AF", color: "#FFFFFF", fontSize: 13, fontWeight: 950 }}>HOTELS · ACCOMMODATION REQUIREMENTS</div>
                      <div style={{ padding: 15 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 11 }}>
                          {[
                            ["Rooms","rooms","number"],["Adults","adults","number"],["Children","children","number"]
                          ].map(([label,key,type]) => (
                            <label key={key} style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                              {label.toUpperCase()}
                              <input type={type} min="0" value={value[key]} onChange={(e)=>setValue(v=>({...v,[key]:e.target.value}))} style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554", background:"#FFFFFF", outlineColor:"#6366F1" }}/>
                            </label>
                          ))}
                          <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                            CHILDREN'S AGES
                            <input value={value.childrenAges} onChange={(e)=>setValue(v=>({...v,childrenAges:e.target.value}))} placeholder="e.g. 4, 8" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                          <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                            ACCOMMODATION CATEGORY
                            <OrbitzSelect value={value.accommodationCategory} onChange={(e)=>setValue(v=>({...v,accommodationCategory:e.target.value}))} style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554", background:"#FFFFFF" }}>
                              <option value="">Select category</option>
                              <option>Budget</option><option>Standard</option><option>Deluxe</option><option>Premium</option><option>Luxury</option><option>Any suitable category</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                            MEAL PLAN
                            <OrbitzSelect value={value.mealPlan} onChange={(e)=>setValue(v=>({...v,mealPlan:e.target.value}))} style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554", background:"#FFFFFF" }}>
                              <option value="">Select meal plan</option><option>Room Only</option><option>EP</option><option>CP / Breakfast</option><option>MAP</option><option>AP</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, gridColumn:"span 2" }}>
                            ROOM CONFIGURATION
                            <input value={value.roomConfiguration} onChange={(e)=>setValue(v=>({...v,roomConfiguration:e.target.value}))} placeholder="e.g. 2 Double Rooms, 1 Extra Bed" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                        </div>
                        <div style={{ marginTop: 15, padding: 12, background: "#F7F8FF", border: "1px solid #DCE3F5" }}>
                          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:10, marginBottom:10 }}>
                            <div style={{ color:"#303B70", fontSize:11, fontWeight:950 }}>OVERNIGHT ITINERARY</div>
                            <button type="button" onClick={()=>setValue(v=>({...v,itinerary:[...v.itinerary,{destination:"",nights:"",checkIn:"",checkOut:"",touristSpots:[],customSpots:""}]}))} style={{ border:"1px solid #B8C6EF", background:"#FFFFFF", color:"#37308A", padding:"6px 9px", fontSize:10, fontWeight:900, cursor:"pointer" }}>+ ADD DESTINATION</button>
                          </div>
                          <div style={{ display:"grid", gap:9 }}>
                            {value.itinerary.map((row,index)=>(
                              <div key={index} style={{ display:"grid", gridTemplateColumns:"minmax(180px,2fr) repeat(3,minmax(110px,1fr)) auto", gap:8, alignItems:"end", padding:10, background:"#FFFFFF", border:"1px solid #D8E0F0" }}>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>DESTINATION<input value={row.destination} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((r,i)=>i===index?{...r,destination:e.target.value}:r)}))} placeholder="Enter destination" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"8px",fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>NIGHTS<input type="number" min="1" value={row.nights} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((r,i)=>i===index?{...r,nights:e.target.value}:r)}))} placeholder="Nights" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"8px",fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-IN<input type="date" value={row.checkIn} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((r,i)=>i===index?{...r,checkIn:e.target.value}:r)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"8px",fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-OUT<input type="date" value={row.checkOut} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((r,i)=>i===index?{...r,checkOut:e.target.value}:r)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"8px",fontSize:12}}/></label>
                                <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:v.itinerary.filter((_,i)=>i!==index)}));}} style={{border:"1px solid #E5B9C0",background:"#FFF5F6",color:"#9F3446",padding:"8px",fontSize:10,fontWeight:900,cursor:"pointer"}}>REMOVE</button>
                              </div>
                            ))}
                          </div>
                        </div>
                        <label style={{ display:"grid", gap:5, marginTop:12, color:"#34436A", fontSize:10, fontWeight:900, textAlign:"left", justifyItems:"start" }}>
                          SPECIAL ACCOMMODATION REQUIREMENTS
                          <textarea value={value.specialRequirements} onChange={e=>setValue(v=>({...v,specialRequirements:e.target.value}))} rows={2} placeholder="Room preferences, property facilities, location preferences or other requirements..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical"}}/>
                        </label>
                      </div>
                    </div>
  );
}


const createDefaultHomestayQuery = () => ({
  itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
  rooms: "1", adults: "2", children: "0", childrenAges: "",
  roomConfiguration: "", mealArrangement: "", propertyStyle: "",
  hostInteraction: "", attachedBathroom: "", specialRequirements: "",
});


function VillaAccommodationQueryForm({ value, onChange }) {
  const setValue = (updater) => onChange(typeof updater === "function" ? updater(value) : updater);
  return (
                    <div style={{ border: "1px solid #9F1239", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "#BE123C", borderBottom: "1px solid #9F1239", color: "#FFFFFF", fontSize: 13, fontWeight: 950 }}>
                        VILLAS · ACCOMMODATION REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,minmax(0,1fr))", gap:11 }}>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            VILLA TYPE
                            <OrbitzSelect value={value.villaType} onChange={e=>setValue(v=>({...v,villaType:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select villa type</option><option>Private Villa</option><option>Luxury Villa</option><option>Pool Villa</option><option>Beachfront Villa</option><option>Hill / Mountain Villa</option><option>Garden Villa</option><option>Serviced Villa</option><option>Holiday Home</option><option>Other / Specify</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            BEDROOMS
                            <input type="number" min="1" value={value.bedrooms} onChange={e=>setValue(v=>({...v,bedrooms:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            BATHROOMS
                            <input type="number" min="0" value={value.bathrooms} onChange={e=>setValue(v=>({...v,bathrooms:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            ADULTS
                            <input type="number" min="0" value={value.adults} onChange={e=>setValue(v=>({...v,adults:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            CHILDREN
                            <input type="number" min="0" value={value.children} onChange={e=>setValue(v=>({...v,children:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            CHILDREN'S AGES
                            <input value={value.childrenAges} onChange={e=>setValue(v=>({...v,childrenAges:e.target.value}))} placeholder="e.g. 5, 9" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                          </label>
                          {[
                            ["PRIVATE POOL","privatePool",["Required","Not required","Optional"]],
                            ["KITCHEN ACCESS","kitchen",["Private kitchen","Shared kitchen","No kitchen required"]],
                            ["HOUSEKEEPING","housekeeping",["Daily","On request","Not required"]],
                            ["MEAL / CATERING","mealCatering",["Self-catering","Breakfast","Meals on request","Private chef","Full meal service","No preference"]],
                          ].map(([label,key,options])=>(
                            <label key={key} style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                              {label}
                              <OrbitzSelect value={value[key]} onChange={e=>setValue(v=>({...v,[key]:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                                <option value="">No preference</option>{options.map(option=><option key={option}>{option}</option>)}
                              </OrbitzSelect>
                            </label>
                          ))}
                        </div>
                        <div style={{marginTop:14,padding:12,background:"#F7F8FF",border:"1px solid #DCE3F5"}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,marginBottom:10,flexWrap:"wrap"}}>
                            <div style={{color:"#303B70",fontSize:11,fontWeight:950}}>VILLA STAY ITINERARY</div>
                            <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:[...v.itinerary,{destination:"",nights:"",checkIn:"",checkOut:""}]}));}} style={{border:"1px solid #B8C6EF",background:"#FFFFFF",color:"#37308A",padding:"6px 9px",fontSize:10,fontWeight:900,cursor:"pointer"}}>+ ADD DESTINATION</button>
                          </div>
                          <div style={{display:"grid",gap:8}}>
                            {value.itinerary.map((row,index)=>(
                              <div key={index} style={{display:"grid",gridTemplateColumns:"minmax(180px,2fr) repeat(3,minmax(110px,1fr)) auto",gap:8,alignItems:"end",padding:9,background:"#FFFFFF",border:"1px solid #D8E0F0"}}>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>DESTINATION<input value={row.destination} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,destination:e.target.value}:item)}))} placeholder="Villa destination" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>NIGHTS<input type="number" min="1" value={row.nights} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,nights:e.target.value}:item)}))} placeholder="Nights" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-IN<input type="date" value={row.checkIn} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkIn:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-OUT<input type="date" value={row.checkOut} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkOut:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:v.itinerary.filter((_,i)=>i!==index)}));}} style={{border:"1px solid #E5B9C0",background:"#FFF5F6",color:"#9F3446",padding:"8px 10px",fontSize:10,fontWeight:900,cursor:"pointer"}}>REMOVE</button>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11,marginTop:13}}>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            STAFF / SERVICE REQUIREMENTS
                            <textarea value={value.staffServices} onChange={e=>setValue(v=>({...v,staffServices:e.target.value}))} rows={2} placeholder="e.g. caretaker, cook, butler, security, pool attendant..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            FACILITIES / AMENITIES
                            <textarea value={value.facilities} onChange={e=>setValue(v=>({...v,facilities:e.target.value}))} rows={2} placeholder="e.g. garden, BBQ, sea view, parking, accessibility..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                          </label>
                        </div>
                        <label style={{display:"grid",gap:5,marginTop:13,color:"#34436A",fontSize:10,fontWeight:900, textAlign: "left", justifyItems: "start"}}>
                          SPECIAL VILLA REQUIREMENTS
                          <textarea value={value.specialRequirements} onChange={e=>setValue(v=>({...v,specialRequirements:e.target.value}))} rows={2} placeholder="Any specific villa layout, privacy, family, celebration or accessibility requirements..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                        </label>
                      </div>
                    </div>

  );
}

function ResortAccommodationQueryForm({ value, onChange }) {
  const setValue = (updater) => onChange(typeof updater === "function" ? updater(value) : updater);
  return (
<div style={{ border: "1px solid #92400E", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "#B45309", borderBottom: "1px solid #92400E", color: "#FFFFFF", fontSize: 13, fontWeight: 950 }}>
                        RESORTS · ACCOMMODATION REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,minmax(0,1fr))", gap:11 }}>
                          {[
                            ["ROOMS","rooms"],["ADULTS","adults"],["CHILDREN","children"]
                          ].map(([label,key])=>(
                            <label key={key} style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                              {label}
                              <input type="number" min="0" value={value[key]} onChange={e=>setValue(v=>({...v,[key]:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                            </label>
                          ))}
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            CHILDREN'S AGES
                            <input value={value.childrenAges} onChange={e=>setValue(v=>({...v,childrenAges:e.target.value}))} placeholder="e.g. 5, 9" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            ROOM / SUITE CATEGORY
                            <OrbitzSelect value={value.roomCategory} onChange={e=>setValue(v=>({...v,roomCategory:e.target.value,customRoomCategory:e.target.value==="Other / Specify"?v.customRoomCategory:""}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select room / suite category</option>
                              <option>Standard Room</option>
                              <option>Deluxe Room</option>
                              <option>Superior Room</option>
                              <option>Premium Room</option>
                              <option>Executive Room</option>
                              <option>Family Room</option>
                              <option>Junior Suite</option>
                              <option>Suite</option>
                              <option>Family Suite</option>
                              <option>Private Villa</option>
                              <option>Pool Villa</option>
                              <option>Presidential / Luxury Suite</option>
                              <option>Other / Specify</option>
                            </OrbitzSelect>
                          </label>
                          {value.roomCategory === "Other / Specify" && (
                            <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                              SPECIFY ROOM / SUITE CATEGORY
                              <input value={value.customRoomCategory} onChange={e=>setValue(v=>({...v,customRoomCategory:e.target.value}))} placeholder="Enter required room / suite category" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                            </label>
                          )}
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            MEAL PLAN
                            <OrbitzSelect value={value.mealPlan} onChange={e=>setValue(v=>({...v,mealPlan:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select meal plan</option><option>Room Only</option><option>Breakfast</option><option>Half Board</option><option>Full Board</option><option>All Inclusive</option><option>As per resort plan</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            RESORT SETTING
                            <OrbitzSelect value={value.resortSetting} onChange={e=>setValue(v=>({...v,resortSetting:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference</option><option>Beach</option><option>Hill / Mountain</option><option>Forest / Nature</option><option>Island</option><option>Wildlife / Safari</option><option>City / Urban</option><option>Other</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            PREFERRED VIEW
                            <OrbitzSelect value={value.preferredView} onChange={e=>setValue(v=>({...v,preferredView:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference</option><option>Sea / Ocean</option><option>Mountain / Valley</option><option>Garden</option><option>Pool</option><option>Forest / Nature</option><option>Any suitable view</option>
                            </OrbitzSelect>
                          </label>
                        </div>
                        <div style={{marginTop:14,padding:12,background:"#F7F8FF",border:"1px solid #DCE3F5"}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,marginBottom:10,flexWrap:"wrap"}}>
                            <div style={{color:"#303B70",fontSize:11,fontWeight:950}}>RESORT STAY ITINERARY</div>
                            <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:[...v.itinerary,{destination:"",nights:"",checkIn:"",checkOut:""}]}));}} style={{border:"1px solid #B8C6EF",background:"#FFFFFF",color:"#37308A",padding:"6px 9px",fontSize:10,fontWeight:900,cursor:"pointer"}}>+ ADD DESTINATION</button>
                          </div>
                          <div style={{display:"grid",gap:8}}>
                            {value.itinerary.map((row,index)=>(
                              <div key={index} style={{display:"grid",gridTemplateColumns:"minmax(180px,2fr) repeat(3,minmax(110px,1fr)) auto",gap:8,alignItems:"end",padding:9,background:"#FFFFFF",border:"1px solid #D8E0F0"}}>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>DESTINATION<input value={row.destination} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,destination:e.target.value}:item)}))} placeholder="Resort destination" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>NIGHTS<input type="number" min="1" value={row.nights} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,nights:e.target.value}:item)}))} placeholder="Nights" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-IN<input type="date" value={row.checkIn} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkIn:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-OUT<input type="date" value={row.checkOut} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkOut:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:v.itinerary.filter((_,i)=>i!==index)}));}} style={{border:"1px solid #E5B9C0",background:"#FFF5F6",color:"#9F3446",padding:"8px 10px",fontSize:10,fontWeight:900,cursor:"pointer"}}>REMOVE</button>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11,marginTop:13}}>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            RESORT FACILITIES / PREFERENCES
                            <textarea value={value.facilities} onChange={e=>setValue(v=>({...v,facilities:e.target.value}))} rows={2} placeholder="e.g. swimming pool, spa, kids' club, gym, private beach..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            INCLUDED SERVICES / ACTIVITIES
                            <textarea value={value.inclusions} onChange={e=>setValue(v=>({...v,inclusions:e.target.value}))} rows={2} placeholder="Any preferred inclusions, resort activities or services..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                          </label>
                        </div>
                        <label style={{display:"grid",gap:5,marginTop:13,color:"#34436A",fontSize:10,fontWeight:900, textAlign: "left", justifyItems: "start"}}>
                          SPECIAL RESORT REQUIREMENTS
                          <textarea value={value.specialRequirements} onChange={e=>setValue(v=>({...v,specialRequirements:e.target.value}))} rows={2} placeholder="Room location, accessibility, celebration setup, family requirements or other preferences..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                        </label>
                      </div>
                    </div>
  );
}

function HomestayAccommodationQueryForm({ value, onChange }) {
  const setValue = (updater) => onChange(typeof updater === "function" ? updater(value) : updater);
  return (

                    <div style={{ border: "1px solid #115E59", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "#0F766E", borderBottom: "1px solid #115E59", color: "#FFFFFF", fontSize: 13, fontWeight: 950 }}>
                        HOMESTAYS · ACCOMMODATION REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,minmax(0,1fr))", gap:11 }}>
                          {[
                            ["ROOMS","rooms","number"],["ADULTS","adults","number"],["CHILDREN","children","number"]
                          ].map(([label,key,type])=>(
                            <label key={key} style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                              {label}
                              <input type={type} min="0" value={value[key]} onChange={e=>setValue(v=>({...v,[key]:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                            </label>
                          ))}
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            CHILDREN'S AGES
                            <input value={value.childrenAges} onChange={e=>setValue(v=>({...v,childrenAges:e.target.value}))} placeholder="e.g. 5, 9" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900,gridColumn:"span 2"}}>
                            ROOM CONFIGURATION
                            <input value={value.roomConfiguration} onChange={e=>setValue(v=>({...v,roomConfiguration:e.target.value}))} placeholder="e.g. 2 double rooms, 1 family room" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            MEAL ARRANGEMENT
                            <OrbitzSelect value={value.mealArrangement} onChange={e=>setValue(v=>({...v,mealArrangement:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select meal arrangement</option><option>Room Only</option><option>Breakfast</option><option>Breakfast & Dinner</option><option>All Meals</option><option>As available at property</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            HOMESTAY STYLE
                            <OrbitzSelect value={value.propertyStyle} onChange={e=>setValue(v=>({...v,propertyStyle:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference</option><option>Family-run homestay</option><option>Traditional / Local home</option><option>Heritage homestay</option><option>Premium homestay</option><option>Any suitable homestay</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            HOST INTERACTION
                            <OrbitzSelect value={value.hostInteraction} onChange={e=>setValue(v=>({...v,hostInteraction:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference</option><option>Prefer interaction with host</option><option>Independent stay preferred</option><option>Not important</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            ATTACHED BATHROOM
                            <OrbitzSelect value={value.attachedBathroom} onChange={e=>setValue(v=>({...v,attachedBathroom:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference</option><option>Required</option><option>Not required</option><option>Mix of attached / shared</option>
                            </OrbitzSelect>
                          </label>
                        </div>
                        <div style={{marginTop:14,padding:12,background:"#F7F8FF",border:"1px solid #DCE3F5"}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,marginBottom:10,flexWrap:"wrap"}}>
                            <div style={{color:"#303B70",fontSize:11,fontWeight:950}}>OVERNIGHT ITINERARY</div>
                            <button type="button" onClick={()=>setValue(v=>({...v,itinerary:[...v.itinerary,{destination:"",nights:"",checkIn:"",checkOut:""}]}))} style={{border:"1px solid #B8C6EF",background:"#FFFFFF",color:"#37308A",padding:"6px 9px",fontSize:10,fontWeight:900,cursor:"pointer"}}>+ ADD DESTINATION</button>
                          </div>
                          <div style={{display:"grid",gap:8}}>
                            {value.itinerary.map((row,index)=>(
                              <div key={index} style={{display:"grid",gridTemplateColumns:"minmax(180px,2fr) repeat(3,minmax(110px,1fr)) auto",gap:8,alignItems:"end",padding:9,background:"#FFFFFF",border:"1px solid #D8E0F0"}}>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>DESTINATION<input value={row.destination} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,destination:e.target.value}:item)}))} placeholder="Enter destination" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>NIGHTS<input type="number" min="1" value={row.nights} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,nights:e.target.value}:item)}))} placeholder="Nights" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-IN<input type="date" value={row.checkIn} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkIn:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-OUT<input type="date" value={row.checkOut} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkOut:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:v.itinerary.filter((_,i)=>i!==index)}));}} style={{border:"1px solid #E5B9C0",background:"#FFF5F6",color:"#9F3446",padding:8,fontSize:10,fontWeight:900,cursor:"pointer"}}>REMOVE</button>
                              </div>
                            ))}
                          </div>
                        </div>
                        <label style={{display:"grid",gap:5,marginTop:13,color:"#34436A",fontSize:10,fontWeight:900, textAlign: "left", justifyItems: "start"}}>
                          SPECIAL HOMESTAY REQUIREMENTS
                          <textarea value={value.specialRequirements} onChange={e=>setValue(v=>({...v,specialRequirements:e.target.value}))} rows={2} placeholder="Property facilities, local experiences, accessibility, location or other preferences..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                        </label>
                      </div>
                    </div>

  );
}



function SafariCampAccommodationQueryForm({ value, onChange }) {
  const setValue = (updater) => onChange(typeof updater === "function" ? updater(value) : updater);
  return (
<div style={{ border: "1px solid #3F6212", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "#4D7C0F", borderBottom: "1px solid #3F6212", color: "#FFFFFF", fontSize: 13, fontWeight: 950 }}>
                        SAFARI CAMPS / TENTED CAMPS · ACCOMMODATION REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:11}}>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            TENT / ACCOMMODATION CATEGORY
                            <OrbitzSelect value={value.tentCategory} onChange={e=>setValue(v=>({...v,tentCategory:e.target.value,tentCategoryCustom:e.target.value==="Other / Specify"?v.tentCategoryCustom:""}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select tent category</option><option>Standard Safari Tent</option><option>Luxury Safari Tent</option><option>Deluxe Safari Tent</option><option>Luxury Tented Suite</option><option>Family Tent</option><option>Honeymoon / Romantic Tent</option><option>Canvas Tent</option><option>Permanent Tented Room</option><option>Other / Specify</option>
                            </OrbitzSelect>
                          </label>
                          {value.tentCategory === "Other / Specify" && (
                            <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                              SPECIFY TENT CATEGORY
                              <input value={value.tentCategoryCustom} onChange={e=>setValue(v=>({...v,tentCategoryCustom:e.target.value}))} placeholder="Enter tent / unit category" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                            </label>
                          )}
                          {[
                            ["NUMBER OF TENTS / UNITS","tents"],
                            ["ADULTS","adults"],
                            ["CHILDREN","children"],
                          ].map(([label,key])=>(
                            <label key={key} style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                              {label}
                              <input type="number" min="0" value={value[key]} onChange={e=>setValue(v=>({...v,[key]:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                            </label>
                          ))}
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            CHILDREN'S AGES
                            <input value={value.childrenAges} onChange={e=>setValue(v=>({...v,childrenAges:e.target.value}))} placeholder="e.g. 6, 10" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            OCCUPANCY / BED CONFIGURATION
                            <OrbitzSelect value={value.occupancy} onChange={e=>setValue(v=>({...v,occupancy:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select configuration</option><option>Double</option><option>Twin</option><option>Triple</option><option>Family</option><option>Single</option><option>As per camp availability</option><option>Other / Specify</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            BATHROOM TYPE
                            <OrbitzSelect value={value.bathroomType} onChange={e=>setValue(v=>({...v,bathroomType:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference</option><option>En-suite attached bathroom</option><option>Shared bathroom</option><option>Private outdoor bathroom</option><option>Open-air / nature bathroom</option><option>Mix of attached / shared</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            BOARD BASIS
                            <OrbitzSelect value={value.boardBasis} onChange={e=>setValue(v=>({...v,boardBasis:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select board basis</option><option>Room Only</option><option>Bed & Breakfast</option><option>Half Board</option><option>Full Board</option><option>All Inclusive</option><option>Game Package / Fully Inclusive</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            CAMP STYLE
                            <OrbitzSelect value={value.campStyle} onChange={e=>setValue(v=>({...v,campStyle:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference</option><option>Classic / Traditional Safari Camp</option><option>Luxury Safari Camp</option><option>Mobile Tented Camp</option><option>Eco / Conservation Camp</option><option>Glamping</option><option>Family Safari Camp</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            GAME DRIVE ARRANGEMENT
                            <OrbitzSelect value={value.gameDrivePreference} onChange={e=>setValue(v=>({...v,gameDrivePreference:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference / quote options</option><option>Included game drives preferred</option><option>Private game drives</option><option>Shared game drives</option><option>Self-drive arrangement</option><option>Not required</option>
                            </OrbitzSelect>
                          </label>
                        </div>
                        <div style={{marginTop:14,padding:12,background:"#F7F8FF",border:"1px solid #DCE3F5"}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,marginBottom:10,flexWrap:"wrap"}}>
                            <div style={{color:"#303B70",fontSize:11,fontWeight:950}}>CAMP STAY ITINERARY</div>
                            <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:[...v.itinerary,{destination:"",nights:"",checkIn:"",checkOut:""}]}));}} style={{border:"1px solid #B8C6EF",background:"#FFFFFF",color:"#37308A",padding:"6px 9px",fontSize:10,fontWeight:900,cursor:"pointer"}}>+ ADD DESTINATION</button>
                          </div>
                          <div style={{display:"grid",gap:8}}>
                            {value.itinerary.map((row,index)=>(
                              <div key={index} style={{display:"grid",gridTemplateColumns:"minmax(180px,2fr) repeat(3,minmax(110px,1fr)) auto",gap:8,alignItems:"end",padding:9,background:"#FFFFFF",border:"1px solid #D8E0F0"}}>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>DESTINATION / GAME RESERVE<input value={row.destination} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,destination:e.target.value}:item)}))} placeholder="e.g. Maasai Mara, Serengeti" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>NIGHTS<input type="number" min="1" value={row.nights} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,nights:e.target.value}:item)}))} placeholder="Nights" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-IN<input type="date" value={row.checkIn} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkIn:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-OUT<input type="date" value={row.checkOut} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkOut:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:v.itinerary.filter((_,i)=>i!==index)}));}} style={{border:"1px solid #E5B9C0",background:"#FFF5F6",color:"#9F3446",padding:"8px 10px",fontSize:10,fontWeight:900,cursor:"pointer"}}>REMOVE</button>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11,marginTop:13}}>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            CAMP FACILITIES / AMENITIES
                            <textarea value={value.campFacilities} onChange={e=>setValue(v=>({...v,campFacilities:e.target.value}))} rows={2} placeholder="e.g. lounge, campfire, viewing deck, Wi-Fi, laundry, accessibility..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            INCLUDED SERVICES / SAFARI EXPERIENCES
                            <textarea value={value.inclusions} onChange={e=>setValue(v=>({...v,inclusions:e.target.value}))} rows={2} placeholder="e.g. guided walks, transfers, conservation fees, cultural experiences..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                          </label>
                        </div>
                        <label style={{display:"grid",gap:5,marginTop:13,color:"#34436A",fontSize:10,fontWeight:900, textAlign: "left", justifyItems: "start"}}>
                          SPECIAL CAMP / TENT REQUIREMENTS
                          <textarea value={value.specialRequirements} onChange={e=>setValue(v=>({...v,specialRequirements:e.target.value}))} rows={2} placeholder="e.g. family tent, accessible unit, camp location, special occasion or other preferences..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                        </label>
                      </div>
                    </div>
  );
}


function SafariLodgeAccommodationQueryForm({ value, onChange }) {
  const setValue = (updater) => onChange(typeof updater === "function" ? updater(value) : updater);
  return (
                    <div style={{ border: "1px solid #155E75", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "#0E7490", borderBottom: "1px solid #155E75", color: "#FFFFFF", fontSize: 13, fontWeight: 950 }}>
                        SAFARI LODGES · ACCOMMODATION REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:11}}>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            LODGE ROOM CATEGORY
                            <OrbitzSelect value={value.roomCategory} onChange={e=>setValue(v=>({...v,roomCategory:e.target.value,roomCategoryCustom:e.target.value==="Other / Specify"?v.roomCategoryCustom:""}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select room category</option><option>Standard Room</option><option>Classic Room</option><option>Deluxe Room</option><option>Superior Room</option><option>Luxury Room</option><option>Suite</option><option>Family Suite</option><option>Private Chalet</option><option>Luxury Chalet</option><option>Villa / Lodge Residence</option><option>Other / Specify</option>
                            </OrbitzSelect>
                          </label>
                          {value.roomCategory === "Other / Specify" && (
                            <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                              SPECIFY ROOM CATEGORY
                              <input value={value.roomCategoryCustom} onChange={e=>setValue(v=>({...v,roomCategoryCustom:e.target.value}))} placeholder="Enter lodge room / unit category" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                            </label>
                          )}
                          {[
                            ["NUMBER OF ROOMS / UNITS","rooms"],
                            ["ADULTS","adults"],
                            ["CHILDREN","children"],
                          ].map(([label,key])=>(
                            <label key={key} style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                              {label}
                              <input type="number" min="0" value={value[key]} onChange={e=>setValue(v=>({...v,[key]:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                            </label>
                          ))}
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            CHILDREN'S AGES
                            <input value={value.childrenAges} onChange={e=>setValue(v=>({...v,childrenAges:e.target.value}))} placeholder="e.g. 6, 10" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            OCCUPANCY / BED CONFIGURATION
                            <OrbitzSelect value={value.occupancy} onChange={e=>setValue(v=>({...v,occupancy:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select configuration</option><option>Single</option><option>Double</option><option>Twin</option><option>Triple</option><option>Family</option><option>As per lodge availability</option><option>Other / Specify</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            BATHROOM TYPE
                            <OrbitzSelect value={value.bathroomType} onChange={e=>setValue(v=>({...v,bathroomType:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference</option><option>En-suite attached bathroom</option><option>Private outdoor bathroom</option><option>Shared bathroom</option><option>Indoor / outdoor bathroom</option><option>Accessible bathroom required</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            BOARD BASIS
                            <OrbitzSelect value={value.boardBasis} onChange={e=>setValue(v=>({...v,boardBasis:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select board basis</option><option>Bed & Breakfast</option><option>Half Board</option><option>Full Board</option><option>All Inclusive</option><option>Game Package / Fully Inclusive</option><option>As per lodge plan</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            LODGE SETTING
                            <OrbitzSelect value={value.lodgeSetting} onChange={e=>setValue(v=>({...v,lodgeSetting:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference</option><option>Inside National Park / Reserve</option><option>Private Conservancy</option><option>Waterfront / River</option><option>Forest / Woodland</option><option>Mountain / Highland</option><option>Near Park / Reserve Gate</option><option>Other</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            GAME DRIVE ARRANGEMENT
                            <OrbitzSelect value={value.gameDrivePreference} onChange={e=>setValue(v=>({...v,gameDrivePreference:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference / quote options</option><option>Included game drives preferred</option><option>Private game drives</option><option>Shared game drives</option><option>Self-drive arrangement</option><option>Not required</option>
                            </OrbitzSelect>
                          </label>
                        </div>
                        <div style={{marginTop:14,padding:12,background:"#F7F8FF",border:"1px solid #DCE3F5"}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,marginBottom:10,flexWrap:"wrap"}}>
                            <div style={{color:"#303B70",fontSize:11,fontWeight:950}}>LODGE STAY ITINERARY</div>
                            <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:[...v.itinerary,{destination:"",nights:"",checkIn:"",checkOut:""}]}));}} style={{border:"1px solid #B8C6EF",background:"#FFFFFF",color:"#37308A",padding:"6px 9px",fontSize:10,fontWeight:900,cursor:"pointer"}}>+ ADD DESTINATION</button>
                          </div>
                          <div style={{display:"grid",gap:8}}>
                            {value.itinerary.map((row,index)=>(
                              <div key={index} style={{display:"grid",gridTemplateColumns:"minmax(180px,2fr) repeat(3,minmax(110px,1fr)) auto",gap:8,alignItems:"end",padding:9,background:"#FFFFFF",border:"1px solid #D8E0F0"}}>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>DESTINATION / GAME RESERVE<input value={row.destination} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,destination:e.target.value}:item)}))} placeholder="e.g. Kruger, Serengeti" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>NIGHTS<input type="number" min="1" value={row.nights} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,nights:e.target.value}:item)}))} placeholder="Nights" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-IN<input type="date" value={row.checkIn} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkIn:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-OUT<input type="date" value={row.checkOut} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkOut:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:v.itinerary.filter((_,i)=>i!==index)}));}} style={{border:"1px solid #E5B9C0",background:"#FFF5F6",color:"#9F3446",padding:"8px 10px",fontSize:10,fontWeight:900,cursor:"pointer"}}>REMOVE</button>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11,marginTop:13}}>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            LODGE FACILITIES / AMENITIES
                            <textarea value={value.lodgeFacilities} onChange={e=>setValue(v=>({...v,lodgeFacilities:e.target.value}))} rows={2} placeholder="e.g. pool, spa, viewing deck, Wi-Fi, laundry, accessibility..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            INCLUDED SERVICES / EXPERIENCES
                            <textarea value={value.inclusions} onChange={e=>setValue(v=>({...v,inclusions:e.target.value}))} rows={2} placeholder="e.g. guided game drives, transfers, park fees, nature walks..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                          </label>
                        </div>
                        <label style={{display:"grid",gap:5,marginTop:13,color:"#34436A",fontSize:10,fontWeight:900, textAlign: "left", justifyItems: "start"}}>
                          SPECIAL LODGE REQUIREMENTS
                          <textarea value={value.specialRequirements} onChange={e=>setValue(v=>({...v,specialRequirements:e.target.value}))} rows={2} placeholder="e.g. room location, wildlife viewing preference, family setup, special occasion..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                        </label>
                      </div>
                    </div>
  );
}

function ServicedApartmentAccommodationQueryForm({ value, onChange }) {
  const setValue = (updater) => onChange(typeof updater === "function" ? updater(value) : updater);
  return (
<div style={{ border: "1px solid #3730A3", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "#4338CA", borderBottom: "1px solid #3730A3", color: "#FFFFFF", fontSize: 13, fontWeight: 950 }}>
                        SERVICED APARTMENTS · ACCOMMODATION REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:11}}>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            APARTMENT TYPE
                            <OrbitzSelect value={value.apartmentType} onChange={e=>setValue(v=>({...v,apartmentType:e.target.value,apartmentTypeCustom:e.target.value==="Other / Specify"?v.apartmentTypeCustom:""}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select apartment type</option><option>Studio Apartment</option><option>One-Bedroom Apartment</option><option>Two-Bedroom Apartment</option><option>Three-Bedroom Apartment</option><option>Four-Bedroom / Larger Apartment</option><option>Executive Apartment</option><option>Luxury Serviced Apartment</option><option>Penthouse Apartment</option><option>Duplex Apartment</option><option>Other / Specify</option>
                            </OrbitzSelect>
                          </label>
                          {value.apartmentType === "Other / Specify" && (
                            <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                              SPECIFY APARTMENT TYPE
                              <input value={value.apartmentTypeCustom} onChange={e=>setValue(v=>({...v,apartmentTypeCustom:e.target.value}))} placeholder="Enter apartment type" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                            </label>
                          )}
                          {[
                            ["NUMBER OF UNITS","units"],
                            ["BEDROOMS","bedrooms"],
                            ["BATHROOMS","bathrooms"],
                            ["ADULTS","adults"],
                            ["CHILDREN","children"],
                          ].map(([label,key])=>(
                            <label key={key} style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                              {label}
                              <input type="number" min="0" value={value[key]} onChange={e=>setValue(v=>({...v,[key]:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                            </label>
                          ))}
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            CHILDREN'S AGES
                            <input value={value.childrenAges} onChange={e=>setValue(v=>({...v,childrenAges:e.target.value}))} placeholder="e.g. 5, 9" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                          </label>
                          {[
                            ["KITCHEN FACILITY","kitchen",["Fully equipped private kitchen","Kitchenette","Shared kitchen","No kitchen required"]],
                            ["HOUSEKEEPING","housekeeping",["Daily","Alternate days","Weekly","On request","Not required"]],
                            ["LAUNDRY","laundry",["In-unit washing machine","In-house laundry service","Self-service laundry","Not required"]],
                            ["MEAL ARRANGEMENT","mealArrangement",["Room Only / Self-catering","Breakfast","Breakfast & Dinner","Meals on request","No preference"]],
                            ["RECEPTION / GUEST SUPPORT","receptionSupport",["24-hour reception","Daytime reception","On-site guest support","Remote / digital support","No preference"]],
                          ].map(([label,key,options])=>(
                            <label key={key} style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                              {label}
                              <OrbitzSelect value={value[key]} onChange={e=>setValue(v=>({...v,[key]:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                                <option value="">No preference</option>{options.map(option=><option key={option}>{option}</option>)}
                              </OrbitzSelect>
                            </label>
                          ))}
                        </div>
                        <div style={{marginTop:14,padding:12,background:"#F7F8FF",border:"1px solid #DCE3F5"}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,marginBottom:10,flexWrap:"wrap"}}>
                            <div style={{color:"#303B70",fontSize:11,fontWeight:950}}>APARTMENT STAY ITINERARY</div>
                            <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:[...v.itinerary,{destination:"",nights:"",checkIn:"",checkOut:""}]}));}} style={{border:"1px solid #B8C6EF",background:"#FFFFFF",color:"#37308A",padding:"6px 9px",fontSize:10,fontWeight:900,cursor:"pointer"}}>+ ADD DESTINATION</button>
                          </div>
                          <div style={{display:"grid",gap:8}}>
                            {value.itinerary.map((row,index)=>(
                              <div key={index} style={{display:"grid",gridTemplateColumns:"minmax(180px,2fr) repeat(3,minmax(110px,1fr)) auto",gap:8,alignItems:"end",padding:9,background:"#FFFFFF",border:"1px solid #D8E0F0"}}>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>DESTINATION<input value={row.destination} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,destination:e.target.value}:item)}))} placeholder="Apartment destination / city" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>NIGHTS<input type="number" min="1" value={row.nights} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,nights:e.target.value}:item)}))} placeholder="Nights" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-IN<input type="date" value={row.checkIn} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkIn:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-OUT<input type="date" value={row.checkOut} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkOut:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:v.itinerary.filter((_,i)=>i!==index)}));}} style={{border:"1px solid #E5B9C0",background:"#FFF5F6",color:"#9F3446",padding:"8px 10px",fontSize:10,fontWeight:900,cursor:"pointer"}}>REMOVE</button>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11,marginTop:13}}>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            FACILITIES / AMENITIES
                            <textarea value={value.facilities} onChange={e=>setValue(v=>({...v,facilities:e.target.value}))} rows={2} placeholder="e.g. Wi-Fi, parking, gym, pool, work desk, accessibility..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900, textAlign: "left", justifyItems: "start"}}>
                            SPECIAL SERVICED APARTMENT REQUIREMENTS
                            <textarea value={value.specialRequirements} onChange={e=>setValue(v=>({...v,specialRequirements:e.target.value}))} rows={2} placeholder="e.g. long-stay rates, workspace, adjoining units, accessibility or other preferences..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                          </label>
                        </div>
                      </div>
                    </div>
  );
}

function GuestHouseAccommodationQueryForm({ value, onChange }) {
  const setValue = (updater) => onChange(typeof updater === "function" ? updater(value) : updater);
  return (
                    <div style={{ border: "1px solid #334155", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "#475569", borderBottom: "1px solid #334155", color: "#FFFFFF", fontSize: 13, fontWeight: 950 }}>
                        GUEST HOUSES · ACCOMMODATION REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:11}}>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            ROOM CATEGORY
                            <OrbitzSelect value={value.roomCategory} onChange={e=>setValue(v=>({...v,roomCategory:e.target.value,roomCategoryCustom:e.target.value==="Other / Specify"?v.roomCategoryCustom:""}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select room category</option><option>Standard Room</option><option>Deluxe Room</option><option>Superior Room</option><option>Family Room</option><option>Triple Room</option><option>Single Room</option><option>Double Room</option><option>Twin Room</option><option>Suite</option><option>Other / Specify</option>
                            </OrbitzSelect>
                          </label>
                          {value.roomCategory === "Other / Specify" && (
                            <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                              SPECIFY ROOM CATEGORY
                              <input value={value.roomCategoryCustom} onChange={e=>setValue(v=>({...v,roomCategoryCustom:e.target.value}))} placeholder="Enter room category" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                            </label>
                          )}
                          {[
                            ["NUMBER OF ROOMS","rooms"],
                            ["ADULTS","adults"],
                            ["CHILDREN","children"],
                          ].map(([label,key])=>(
                            <label key={key} style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                              {label}
                              <input type="number" min="0" value={value[key]} onChange={e=>setValue(v=>({...v,[key]:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                            </label>
                          ))}
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            CHILDREN'S AGES
                            <input value={value.childrenAges} onChange={e=>setValue(v=>({...v,childrenAges:e.target.value}))} placeholder="e.g. 5, 9" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            ROOM CONFIGURATION
                            <OrbitzSelect value={value.roomConfiguration} onChange={e=>setValue(v=>({...v,roomConfiguration:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select configuration</option><option>Single Bed</option><option>Double Bed</option><option>Twin Beds</option><option>King Bed</option><option>Queen Bed</option><option>Triple Sharing</option><option>Family Setup</option><option>As per availability</option><option>Other / Specify</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            BATHROOM
                            <OrbitzSelect value={value.bathroomType} onChange={e=>setValue(v=>({...v,bathroomType:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference</option><option>Attached / En-suite</option><option>Shared Bathroom</option><option>Mix of attached / shared</option><option>Accessible bathroom required</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            MEAL PLAN
                            <OrbitzSelect value={value.mealPlan} onChange={e=>setValue(v=>({...v,mealPlan:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">Select meal plan</option><option>Room Only</option><option>Bed & Breakfast</option><option>Breakfast & Dinner</option><option>Half Board</option><option>Full Board</option><option>As available at property</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            PROPERTY STYLE
                            <OrbitzSelect value={value.propertyStyle} onChange={e=>setValue(v=>({...v,propertyStyle:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference</option><option>Family-run Guest House</option><option>Traditional / Local Property</option><option>Heritage Guest House</option><option>Business Guest House</option><option>Budget Stay</option><option>Premium Guest House</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            RECEPTION / CHECK-IN
                            <OrbitzSelect value={value.receptionAvailability} onChange={e=>setValue(v=>({...v,receptionAvailability:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference</option><option>24-hour reception preferred</option><option>Daytime reception is fine</option><option>Self check-in acceptable</option><option>Confirm check-in arrangements</option>
                            </OrbitzSelect>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            HOUSEKEEPING
                            <OrbitzSelect value={value.housekeeping} onChange={e=>setValue(v=>({...v,housekeeping:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,color:"#172554",background:"#FFFFFF"}}>
                              <option value="">No preference</option><option>Daily</option><option>On request</option><option>Not required</option>
                            </OrbitzSelect>
                          </label>
                        </div>
                        <div style={{marginTop:14,padding:12,background:"#F7F8FF",border:"1px solid #DCE3F5"}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,marginBottom:10,flexWrap:"wrap"}}>
                            <div style={{color:"#303B70",fontSize:11,fontWeight:950}}>GUEST HOUSE STAY ITINERARY</div>
                            <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:[...v.itinerary,{destination:"",nights:"",checkIn:"",checkOut:""}]}));}} style={{border:"1px solid #B8C6EF",background:"#FFFFFF",color:"#37308A",padding:"6px 9px",fontSize:10,fontWeight:900,cursor:"pointer"}}>+ ADD DESTINATION</button>
                          </div>
                          <div style={{display:"grid",gap:8}}>
                            {value.itinerary.map((row,index)=>(
                              <div key={index} style={{display:"grid",gridTemplateColumns:"minmax(180px,2fr) repeat(3,minmax(110px,1fr)) auto",gap:8,alignItems:"end",padding:9,background:"#FFFFFF",border:"1px solid #D8E0F0"}}>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>DESTINATION<input value={row.destination} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,destination:e.target.value}:item)}))} placeholder="Guest house destination" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>NIGHTS<input type="number" min="1" value={row.nights} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,nights:e.target.value}:item)}))} placeholder="Nights" style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-IN<input type="date" value={row.checkIn} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkIn:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <label style={{display:"grid",gap:4,color:"#34436A",fontSize:10,fontWeight:900}}>CHECK-OUT<input type="date" value={row.checkOut} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkOut:e.target.value}:item)}))} style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:8,fontSize:12}}/></label>
                                <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:v.itinerary.filter((_,i)=>i!==index)}));}} style={{border:"1px solid #E5B9C0",background:"#FFF5F6",color:"#9F3446",padding:"8px 10px",fontSize:10,fontWeight:900,cursor:"pointer"}}>REMOVE</button>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11,marginTop:13}}>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900}}>
                            FACILITIES / AMENITIES
                            <textarea value={value.facilities} onChange={e=>setValue(v=>({...v,facilities:e.target.value}))} rows={2} placeholder="e.g. Wi-Fi, parking, common lounge, lift, accessibility..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                          </label>
                          <label style={{display:"grid",gap:5,color:"#34436A",fontSize:10,fontWeight:900, textAlign: "left", justifyItems: "start"}}>
                            SPECIAL GUEST HOUSE REQUIREMENTS
                            <textarea value={value.specialRequirements} onChange={e=>setValue(v=>({...v,specialRequirements:e.target.value}))} rows={2} placeholder="e.g. quiet room, ground-floor room, family setup, late arrival or other preferences..." style={{width:"100%",boxSizing:"border-box",border:"1px solid #CBD5E1",padding:"9px 10px",fontSize:12,resize:"vertical",color:"#172554"}}/>
                          </label>
                        </div>
                      </div>
                    </div>
  );
}



function HostelAccommodationQueryForm({ value, onChange }) {
  const setValue = (updater) => onChange(typeof updater === "function" ? updater(value) : updater);
  return (
<div style={{ border: "1px solid #78350F", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "#92400E", borderBottom: "1px solid #78350F", color: "#FFFFFF", fontSize: 13, fontWeight: 950 }}>
                        HOSTELS · ACCOMMODATION REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 11 }}>
                          {[
                            ["ACCOMMODATION TYPE","accommodationType",["Shared Dormitory","Private Room","Mix of Dormitory & Private Rooms","Family Room","No preference"]],
                            ["ROOM CATEGORY","roomCategory",["Standard Dormitory","Female Dormitory","Male Dormitory","Mixed Dormitory","Private Single Room","Private Double / Twin Room","Private Family Room","Premium / Ensuite Room","Other / Specify"]],
                            ["DORMITORY GENDER PREFERENCE","dormitoryGender",["Female-only dormitory","Male-only dormitory","Mixed dormitory","No preference"]],
                            ["BATHROOM TYPE","bathroomType",["Shared bathroom","Private attached bathroom","Mix of shared and attached","No preference"]],
                            ["LOCKER FACILITY","lockerFacility",["Individual lockable locker required","In-room safe required","Either locker or safe","Not required","No preference"]],
                            ["MEAL PLAN","mealPlan",["Room Only","Breakfast","Breakfast & Dinner","Full Board","Shared kitchen / self-catering","Meals on request","No preference"]],
                          ].map(([label,key,options])=>(
                            <label key={key} style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                              {label}
                              <OrbitzSelect value={value[key]} onChange={e=>setValue(v=>({...v,[key]:e.target.value}))} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, color: "#172554", background: "#FFFFFF" }}>
                                <option value="">No preference</option>{options.map(option=><option key={option}>{option}</option>)}
                              </OrbitzSelect>
                            </label>
                          ))}
                          {[
                            ["BEDS PER DORMITORY / ROOM","bedsPerDormitory","Optional — enter if known"],
                            ["NUMBER OF PRIVATE ROOMS","privateRooms","e.g. 1"],
                            ["ADULTS","adults",""],
                            ["CHILDREN","children",""],
                          ].map(([label,key,placeholder])=>(
                            <label key={key} style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                              {label}
                              <input type="number" min="0" value={value[key]} onChange={e=>setValue(v=>({...v,[key]:e.target.value}))} placeholder={placeholder} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, color: "#172554" }}/>
                            </label>
                          ))}
                          <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                            CHILDREN'S AGES
                            <input value={value.childrenAges} onChange={e=>setValue(v=>({...v,childrenAges:e.target.value}))} placeholder="e.g. 5, 9" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, color: "#172554" }}/>
                          </label>
                        </div>
                        <div style={{ marginTop: 14, padding: 12, background: "#F7F8FF", border: "1px solid #DCE3F5" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
                            <div style={{ color: "#303B70", fontSize: 11, fontWeight: 950 }}>HOSTEL STAY ITINERARY</div>
                            <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:[...v.itinerary,{destination:"",nights:"",checkIn:"",checkOut:""}]}));}} style={{ border: "1px solid #B8C6EF", background: "#FFFFFF", color: "#37308A", padding: "6px 9px", fontSize: 10, fontWeight: 900, cursor: "pointer" }}>+ ADD DESTINATION</button>
                          </div>
                          <div style={{ display: "grid", gap: 8 }}>
                            {value.itinerary.map((row,index)=>(
                              <div key={index} style={{ display: "grid", gridTemplateColumns: "minmax(180px,2fr) repeat(3,minmax(110px,1fr)) auto", gap: 8, alignItems: "end", padding: 9, background: "#FFFFFF", border: "1px solid #D8E0F0" }}>
                                <label style={{ display: "grid", gap: 4, color: "#34436A", fontSize: 10, fontWeight: 900 }}>DESTINATION<input value={row.destination} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,destination:e.target.value}:item)}))} placeholder="Destination / city" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: 8, fontSize: 12 }}/></label>
                                <label style={{ display: "grid", gap: 4, color: "#34436A", fontSize: 10, fontWeight: 900 }}>NIGHTS<input type="number" min="1" value={row.nights} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,nights:e.target.value}:item)}))} placeholder="Nights" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: 8, fontSize: 12 }}/></label>
                                <label style={{ display: "grid", gap: 4, color: "#34436A", fontSize: 10, fontWeight: 900 }}>CHECK-IN<input type="date" value={row.checkIn} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkIn:e.target.value}:item)}))} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: 8, fontSize: 12 }}/></label>
                                <label style={{ display: "grid", gap: 4, color: "#34436A", fontSize: 10, fontWeight: 900 }}>CHECK-OUT<input type="date" value={row.checkOut} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkOut:e.target.value}:item)}))} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: 8, fontSize: 12 }}/></label>
                                <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:v.itinerary.filter((_,i)=>i!==index)}));}} style={{ border: "1px solid #E5B9C0", background: "#FFF5F6", color: "#9F3446", padding: "8px 10px", fontSize: 10, fontWeight: 900, cursor: "pointer" }}>REMOVE</button>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 11, marginTop: 13 }}>
                          <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                            COMMON FACILITIES / AMENITIES
                            <textarea value={value.commonFacilities} onChange={e=>setValue(v=>({...v,commonFacilities:e.target.value}))} rows={2} placeholder="e.g. Wi-Fi, common lounge, shared kitchen, laundry, charging points, luggage storage..." style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, resize: "vertical", color: "#172554" }}/>
                          </label>
                          <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, textAlign: "left", justifyItems: "start"}}>
                            SPECIAL HOSTEL REQUIREMENTS
                            <textarea value={value.specialRequirements} onChange={e=>setValue(v=>({...v,specialRequirements:e.target.value}))} rows={2} placeholder="e.g. group allocation, adjacent beds, quiet dormitory, accessibility or other preferences..." style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, resize: "vertical", color: "#172554" }}/>
                          </label>
                        </div>
                      </div>
                    </div>
  );
}

function BoutiqueStayAccommodationQueryForm({ value, onChange }) {
  const setValue = (updater) => onChange(typeof updater === "function" ? updater(value) : updater);
  return (
                    <div style={{ border: "1px solid #86198F", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "#A21CAF", borderBottom: "1px solid #86198F", color: "#FFFFFF", fontSize: 13, fontWeight: 950 }}>
                        BOUTIQUE STAYS · ACCOMMODATION REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 11 }}>
                          <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                            ROOM CATEGORY
                            <OrbitzSelect value={value.roomCategory} onChange={e=>setValue(v=>({...v,roomCategory:e.target.value,roomCategoryCustom:e.target.value==="Other / Specify"?v.roomCategoryCustom:""}))} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, color: "#172554", background: "#FFFFFF" }}>
                              <option value="">Select room category</option>
                              <option>Classic Room</option><option>Deluxe Room</option><option>Premium Room</option><option>Heritage Room</option><option>Garden View Room</option><option>Terrace / Balcony Room</option><option>Luxury Suite</option><option>Heritage Suite</option><option>Private Cottage</option><option>Other / Specify</option>
                            </OrbitzSelect>
                          </label>
                          {value.roomCategory === "Other / Specify" && (
                            <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                              SPECIFY ROOM CATEGORY
                              <input value={value.roomCategoryCustom} onChange={e=>setValue(v=>({...v,roomCategoryCustom:e.target.value}))} placeholder="Enter room category" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, color: "#172554" }}/>
                            </label>
                          )}
                          {[
                            ["NUMBER OF ROOMS","rooms"],
                            ["ADULTS","adults"],
                            ["CHILDREN","children"],
                          ].map(([label,key])=>(
                            <label key={key} style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                              {label}
                              <input type="number" min="0" value={value[key]} onChange={e=>setValue(v=>({...v,[key]:e.target.value}))} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, color: "#172554" }}/>
                            </label>
                          ))}
                          <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                            CHILDREN'S AGES
                            <input value={value.childrenAges} onChange={e=>setValue(v=>({...v,childrenAges:e.target.value}))} placeholder="e.g. 5, 9" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, color: "#172554" }}/>
                          </label>
                          {[
                            ["PROPERTY STYLE","propertyStyle",["Heritage / Period Property","Design-led Boutique Hotel","Luxury Boutique Retreat","Converted Mansion / Haveli","Colonial / Plantation Style","Nature / Eco Boutique Stay","Contemporary Boutique Property","No preference"]],
                            ["MEAL PLAN","mealPlan",["Room Only","Bed & Breakfast","Half Board","Full Board","All Inclusive","Meals on request","No preference"]],
                            ["BATHROOM TYPE","bathroomType",["Attached private bathroom","Shared bathroom","Open-air / outdoor bathroom","No preference"]],
                            ["DESIGN CHARACTER","designCharacter",["Traditional / local architecture","Contemporary / minimalist","Artistic / eclectic","Rustic / natural","Vintage / antique","No preference"]],
                          ].map(([label,key,options])=>(
                            <label key={key} style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                              {label}
                              <OrbitzSelect value={value[key]} onChange={e=>setValue(v=>({...v,[key]:e.target.value}))} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, color: "#172554", background: "#FFFFFF" }}>
                                <option value="">No preference</option>{options.map(option=><option key={option}>{option}</option>)}
                              </OrbitzSelect>
                            </label>
                          ))}
                        </div>
                        <div style={{ marginTop: 14, padding: 12, background: "#F7F8FF", border: "1px solid #DCE3F5" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
                            <div style={{ color: "#303B70", fontSize: 11, fontWeight: 950 }}>BOUTIQUE STAY ITINERARY</div>
                            <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:[...v.itinerary,{destination:"",nights:"",checkIn:"",checkOut:""}]}));}} style={{ border: "1px solid #B8C6EF", background: "#FFFFFF", color: "#37308A", padding: "6px 9px", fontSize: 10, fontWeight: 900, cursor: "pointer" }}>+ ADD DESTINATION</button>
                          </div>
                          <div style={{ display: "grid", gap: 8 }}>
                            {value.itinerary.map((row,index)=>(
                              <div key={index} style={{ display: "grid", gridTemplateColumns: "minmax(180px,2fr) repeat(3,minmax(110px,1fr)) auto", gap: 8, alignItems: "end", padding: 9, background: "#FFFFFF", border: "1px solid #D8E0F0" }}>
                                <label style={{ display: "grid", gap: 4, color: "#34436A", fontSize: 10, fontWeight: 900 }}>DESTINATION<input value={row.destination} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,destination:e.target.value}:item)}))} placeholder="Destination / city" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: 8, fontSize: 12 }}/></label>
                                <label style={{ display: "grid", gap: 4, color: "#34436A", fontSize: 10, fontWeight: 900 }}>NIGHTS<input type="number" min="1" value={row.nights} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,nights:e.target.value}:item)}))} placeholder="Nights" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: 8, fontSize: 12 }}/></label>
                                <label style={{ display: "grid", gap: 4, color: "#34436A", fontSize: 10, fontWeight: 900 }}>CHECK-IN<input type="date" value={row.checkIn} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkIn:e.target.value}:item)}))} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: 8, fontSize: 12 }}/></label>
                                <label style={{ display: "grid", gap: 4, color: "#34436A", fontSize: 10, fontWeight: 900 }}>CHECK-OUT<input type="date" value={row.checkOut} onChange={e=>setValue(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkOut:e.target.value}:item)}))} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: 8, fontSize: 12 }}/></label>
                                <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setValue(v=>({...v,itinerary:v.itinerary.filter((_,i)=>i!==index)}));}} style={{ border: "1px solid #E5B9C0", background: "#FFF5F6", color: "#9F3446", padding: "8px 10px", fontSize: 10, fontWeight: 900, cursor: "pointer" }}>REMOVE</button>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 11, marginTop: 13 }}>
                          <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                            SIGNATURE FEATURES / EXPERIENCES
                            <textarea value={value.signatureFeatures} onChange={e=>setValue(v=>({...v,signatureFeatures:e.target.value}))} rows={2} placeholder="e.g. heritage architecture, curated local experiences, private dining, art collection..." style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, resize: "vertical", color: "#172554" }}/>
                          </label>
                          <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                            FACILITIES / AMENITIES
                            <textarea value={value.facilities} onChange={e=>setValue(v=>({...v,facilities:e.target.value}))} rows={2} placeholder="e.g. Wi-Fi, restaurant, spa, garden, parking, accessibility..." style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, resize: "vertical", color: "#172554" }}/>
                          </label>
                          <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, gridColumn: "1 / -1", textAlign: "left", justifyItems: "start"}}>
                            SPECIAL BOUTIQUE STAY REQUIREMENTS
                            <textarea value={value.specialRequirements} onChange={e=>setValue(v=>({...v,specialRequirements:e.target.value}))} rows={2} placeholder="Any specific ambience, privacy, room location, occasion or guest preferences..." style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, resize: "vertical", color: "#172554" }}/>
                          </label>
                        </div>
                      </div>
                    </div>
  );
}


function CommonOtherAccommodationBaseForm({ value, onChange }) {
  const update = (key, next) => onChange((current) => ({ ...current, [key]: next }));
  const updateItinerary = (index, patch) => update("itinerary", (value.itinerary || []).map((row, i) => i === index ? { ...row, ...patch } : row));
  const inputStyle = { width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", borderRadius: 6, padding: "9px 10px", fontSize: 12, color: "#172554", background: "#FFFFFF" };
  const labelStyle = { display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, minWidth: 0, textAlign: "left", justifyItems: "start" };
  const rows = Array.isArray(value.itinerary) ? value.itinerary : [{ destination: "", nights: "", checkIn: "", checkOut: "" }];
  return (
    <div style={{ display: "grid", gap: 13 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 11 }}>
        <label style={labelStyle}>ACCOMMODATION / PROPERTY TYPE
          <input value={value.accommodationTypeCustom || ""} onChange={e => update("accommodationTypeCustom", e.target.value)} placeholder="Enter accommodation type" style={inputStyle} />
        </label>
        {[
          ["NUMBER OF UNITS / ROOMS", "units"],
          ["BEDROOMS", "bedrooms"],
          ["BATHROOMS", "bathrooms"],
          ["ADULTS", "adults"],
          ["CHILDREN", "children"],
        ].map(([label, key]) => <label key={key} style={labelStyle}>{label}
          <input type="number" min="0" value={value[key] || ""} onChange={e => update(key, e.target.value)} style={inputStyle} />
        </label>)}
        <label style={labelStyle}>CHILDREN'S AGES
          <input value={value.childrenAges || ""} onChange={e => update("childrenAges", e.target.value)} placeholder="e.g. 5, 9" style={inputStyle} />
        </label>
        <label style={labelStyle}>MEAL ARRANGEMENT
          <OrbitzSelect value={value.mealArrangement || ""} onChange={e => update("mealArrangement", e.target.value)} style={inputStyle}>
            <option value="">No preference</option>
            {["Room Only", "Breakfast", "Breakfast & Dinner", "Full Board", "Self-catering / kitchen access", "Meals on request"].map(option => <option key={option}>{option}</option>)}
          </OrbitzSelect>
        </label>
        <label style={{ ...labelStyle, gridColumn: "1 / -1", textAlign: "left", justifyItems: "start"}}>SPECIAL REQUIREMENTS
          <textarea value={value.specialRequirements || ""} onChange={e => update("specialRequirements", e.target.value)} rows={2} style={{ ...inputStyle, resize: "vertical" }} />
        </label>
      </div>
      <div style={{ padding: 12, background: "#F7F8FF", border: "1px solid #DCE3F5" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
          <div style={{ color: "#303B70", fontSize: 11, fontWeight: 950 }}>STAY ITINERARY</div>
          <button type="button" onClick={() => update("itinerary", [...rows, { destination: "", nights: "", checkIn: "", checkOut: "" }])} style={{ border: "1px solid #B8C6EF", background: "#FFFFFF", color: "#37308A", padding: "6px 9px", fontSize: 10, fontWeight: 900, cursor: "pointer" }}>+ ADD DESTINATION</button>
        </div>
        <div style={{ display: "grid", gap: 8 }}>
          {rows.length === 0 && <div style={{ padding: "12px 10px", color: "#64748B", fontSize: 11, textAlign: "center", border: "1px dashed #CBD5E1", background: "#FFFFFF" }}>No itinerary destinations added. Use “+ ADD DESTINATION” to add one.</div>}
          {rows.map((row, index) => <div key={index} style={{ display: "grid", gridTemplateColumns: "minmax(180px,2fr) repeat(3,minmax(110px,1fr)) auto", gap: 8, alignItems: "end", padding: 9, background: "#FFFFFF", border: "1px solid #D8E0F0" }}>
            <label style={labelStyle}>DESTINATION / LOCATION<input value={row.destination || ""} onChange={e => updateItinerary(index, { destination: e.target.value })} placeholder="Destination / property location" style={inputStyle} /></label>
            <label style={labelStyle}>NIGHTS<input type="number" min="1" value={row.nights || ""} onChange={e => updateItinerary(index, { nights: e.target.value })} placeholder="Nights" style={inputStyle} /></label>
            <label style={labelStyle}>CHECK-IN<input type="date" value={row.checkIn || ""} onChange={e => updateItinerary(index, { checkIn: e.target.value })} style={inputStyle} /></label>
            <label style={labelStyle}>CHECK-OUT<input type="date" value={row.checkOut || ""} onChange={e => updateItinerary(index, { checkOut: e.target.value })} style={inputStyle} /></label>
            <button type="button" onClick={() => update("itinerary", rows.filter((_, i) => i !== index))} style={{ border: "1px solid #E5B9C0", background: "#FFF5F6", color: "#9F3446", padding: "8px 10px", fontSize: 10, fontWeight: 900, cursor: "pointer" }}>REMOVE</button>
          </div>)}
        </div>
      </div>
    </div>
  );
}


function CustomerDestinationChips({ value = [], onChange, inputStyle = {}, compact = false }) {
  const [pending, setPending] = useState("");
  const add = () => {
    const next = pending.trim().replace(/\s+/g, " ");
    if (!next) return;
    const current = Array.isArray(value) ? value : [];
    if (!current.some((item) => String(item).toLowerCase() === next.toLowerCase())) onChange([...current, next]);
    setPending("");
  };
  return <div style={{ display: "grid", gap: 7 }}>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {(Array.isArray(value) ? value : []).map((item, index) => <span key={`${item}-${index}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, border: "1px solid #B8D3E8", background: "#EAF4FB", color: "#174A78", borderRadius: 16, padding: compact ? "4px 8px" : "5px 9px", fontSize: 10, fontWeight: 850 }}>
        {item}<button type="button" aria-label={`Remove ${item}`} onClick={() => onChange(value.filter((_, i) => i !== index))} style={{ border: 0, background: "transparent", color: "#45647D", cursor: "pointer", padding: 0, fontWeight: 900 }}>×</button>
      </span>)}
    </div>
    <div style={{ display: "flex", gap: 7 }}>
      <input value={pending} onChange={e => setPending(e.target.value)} onKeyDown={e => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }} placeholder="Type a customer destination and press Enter" style={{ ...inputStyle, flex: 1, minWidth: 0 }} />
      <button type="button" onClick={add} style={{ border: "1px solid #B8C6D8", background: "#F8FAFC", color: "#24486A", borderRadius: 6, padding: "7px 11px", fontSize: 10, fontWeight: 900, cursor: "pointer" }}>+ ADD</button>
    </div>
  </div>;
}

export default function HotelSuppliers({
  isAdmin = false,
  accommodationTemplates = [],
  onViewLinkedProperty,
  restoreSupplierId = "",
  onSupplierDetailsRestored,
}) {
  // Shared by Common Query preview, Individual Query preview and Query History.
  // Keep this at component scope so every preview can format ISO dates safely.
  const formatGeneratedMessageDates = (message) => {
    return String(message || "").replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (_, year, month, day) => `${day}-${month}-${year}`);
  };

  const supplierTypes = useMemo(() => {
    const result = [...STANDARD_SUPPLIER_TYPES];
    const seen = new Set(result.map((name) => name.trim().toLocaleLowerCase()));
    (Array.isArray(accommodationTemplates) ? accommodationTemplates : [])
      .filter((template) => template && template.isActive !== false)
      .forEach((template) => {
        const exactName = String(template.accommodationType || "").trim();
        const key = exactName.toLocaleLowerCase();
        if (exactName && !seen.has(key)) {
          seen.add(key);
          result.push(exactName);
        }
      });
    return result;
  }, [accommodationTemplates]);
  const [suppliers, setSuppliers] = useState([]);
  const [directorySupplierMasterLinks, setDirectorySupplierMasterLinks] = useState({});
  const [expandedDirectoryServices, setExpandedDirectoryServices] = useState({});
  const [expandedDirectoryLocations, setExpandedDirectoryLocations] = useState({});
  const [supplierTypeMenuOpen, setSupplierTypeMenuOpen] = useState(false);
  const [expandedCoverageIndex, setExpandedCoverageIndex] = useState(0);
  const supplierTypeMenuRef = useRef(null);

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [view, setView] = useState("directory");
  const [supplierFormViewMode, setSupplierFormViewMode] = useState("section");
  const [activeSupplierFormSection, setActiveSupplierFormSection] = useState("identity");
  const [isSupplierDashboardStuck, setIsSupplierDashboardStuck] = useState(false);
  const [supplierDashboardHeight, setSupplierDashboardHeight] = useState(0);
  const supplierDashboardRef = useRef(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (view !== "form" || supplierFormViewMode !== "full") {
      setIsSupplierDashboardStuck(false);
      return;
    }
    const updateStickyDashboardState = () => {
      const node = supplierDashboardRef.current;
      if (!node) return;
      const stuck = node.getBoundingClientRect().top <= 1;
      if (stuck) setSupplierDashboardHeight(node.firstElementChild?.getBoundingClientRect().height || node.getBoundingClientRect().height);
      setIsSupplierDashboardStuck(stuck);
    };
    updateStickyDashboardState();
    window.addEventListener("scroll", updateStickyDashboardState, { passive: true });
    window.addEventListener("resize", updateStickyDashboardState);
    return () => {
      window.removeEventListener("scroll", updateStickyDashboardState);
      window.removeEventListener("resize", updateStickyDashboardState);
    };
  }, [view, supplierFormViewMode]);
  const [querySupplier, setQuerySupplier] = useState(null);
  const [newQueryOpen, setNewQueryOpen] = useState(false);
  const [directoryMoreOpen, setDirectoryMoreOpen] = useState(false);
  const [individualQueryEditor, setIndividualQueryEditor] = useState(null);
  const [individualQueryEditorMode, setIndividualQueryEditorMode] = useState("DETAILS");
  const [individualQueryEditorSaving, setIndividualQueryEditorSaving] = useState(false);
  const [individualQueryEditorError, setIndividualQueryEditorError] = useState("");
  const [queryHistoryOpen, setQueryHistoryOpen] = useState(false);
  const [queryHistoryLoading, setQueryHistoryLoading] = useState(false);
  const [queryHistoryRecords, setQueryHistoryRecords] = useState([]);
  const [queryHistorySearch, setQueryHistorySearch] = useState("");
  const [queryHistoryType, setQueryHistoryType] = useState("ALL");
  const [queryHistoryStatus, setQueryHistoryStatus] = useState("ALL");
  const [queryHistoryChannel, setQueryHistoryChannel] = useState("ALL");
  const [expandedHistoryRecords, setExpandedHistoryRecords] = useState({});
  const [individualQueryPreview, setIndividualQueryPreview] = useState(null);
  const [individualQuerySaving, setIndividualQuerySaving] = useState(false);
  const [individualCustomerDestinations, setIndividualCustomerDestinations] = useState([]);
  const [newQueryHistoryId, setNewQueryHistoryId] = useState("");
  const [newQueryHistorySupplierId, setNewQueryHistorySupplierId] = useState("");
  const [newQueryDraft, setNewQueryDraft] = useState({
    market: "Domestic", country: "India", stateProvince: "", city: "", destination: "", destinations: [], services: [],
  });
  const [newQueryStates, setNewQueryStates] = useState(INDIA_STATES_AND_UTS);
  const [newQueryCities, setNewQueryCities] = useState([]);
  const [newQueryLocationLoading, setNewQueryLocationLoading] = useState(false);
  const [newQuerySelectedSupplierIds, setNewQuerySelectedSupplierIds] = useState([]);
  const [newQueryRequirements, setNewQueryRequirements] = useState({
    accommodationTypes: [], checkIn: "", checkOut: "", rooms: "", adults: "", children: "", roomConfiguration: "", category: "", mealPlan: "", accommodationNotes: "",
    travelDate: "", pickup: "", drop: "", pickupTime: "", vehicle: "", vehicleCount: "", passengers: "", luggage: "", route: "", transportNotes: "",
    activityDate: "", activities: "", activityAdults: "", activityChildren: "", activityDuration: "", guide: "", tickets: "", activityTransfers: "", activityNotes: "",
    otherService: "", otherDate: "", otherTime: "", otherDuration: "", otherQuantity: "", otherUnit: "", otherSpecifications: "", otherNotes: "",
  });
  // Independent Common Query blocks: service requirements are never shared between accommodation categories.
  const [commonQueryAccommodationBlocks, setCommonQueryAccommodationBlocks] = useState([]);
  // Dynamic Other Accommodation templates have independent Common Query values.
  const [commonQueryOtherAccommodationTemplateValues, setCommonQueryOtherAccommodationTemplateValues] = useState({});
  const [commonQueryOtherAccommodationBaseDetails, setCommonQueryOtherAccommodationBaseDetails] = useState({});
  const [commonQueryStandaloneServices, setCommonQueryStandaloneServices] = useState(() => createStandaloneServiceEnquiries());
  const [queryCoverageIndex, setQueryCoverageIndex] = useState(0);
  const [querySelectedServices, setQuerySelectedServices] = useState([]);
  const [queryStage, setQueryStage] = useState("services");
  const [hotelQuery, setHotelQuery] = useState({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "", touristSpots: [], customSpots: "" }],
    rooms: "1",
    adults: "2",
    children: "0",
    childrenAges: "",
    accommodationCategory: "",
    mealPlan: "",
    roomConfiguration: "",
    specialRequirements: "",
  });
  const [commonQueryHotelDetails, setCommonQueryHotelDetails] = useState(() => ({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "", touristSpots: [], customSpots: "" }],
    rooms: "1", adults: "2", children: "0", childrenAges: "", accommodationCategory: "", mealPlan: "", roomConfiguration: "", specialRequirements: "",
  }));
  const [commonQueryHomestayDetails, setCommonQueryHomestayDetails] = useState(() => createDefaultHomestayQuery());
  const [commonQueryResortDetails, setCommonQueryResortDetails] = useState(() => ({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    rooms: "1", adults: "2", children: "0", childrenAges: "",
    roomCategory: "", customRoomCategory: "", mealPlan: "", resortSetting: "",
    preferredView: "", facilities: "", inclusions: "", specialRequirements: "",
  }));
  const [commonQueryVillaDetails, setCommonQueryVillaDetails] = useState(() => ({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    villaType: "", bedrooms: "1", bathrooms: "", adults: "2", children: "0", childrenAges: "",
    privatePool: "", kitchen: "", housekeeping: "", mealCatering: "", staffServices: "",
    facilities: "", specialRequirements: "",
  }));
  const [commonQuerySafariCampDetails, setCommonQuerySafariCampDetails] = useState(() => ({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    tentCategory: "", tentCategoryCustom: "", tents: "1", adults: "2", children: "0", childrenAges: "",
    occupancy: "", bathroomType: "", boardBasis: "", campStyle: "", gameDrivePreference: "",
    campFacilities: "", inclusions: "", specialRequirements: "",
  }));
  const [commonQuerySafariLodgeDetails, setCommonQuerySafariLodgeDetails] = useState(() => ({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    roomCategory: "", roomCategoryCustom: "", rooms: "1", adults: "2", children: "0", childrenAges: "",
    occupancy: "", bathroomType: "", boardBasis: "", lodgeSetting: "", gameDrivePreference: "",
    lodgeFacilities: "", inclusions: "", specialRequirements: "",
  }));
  const [commonQueryGuestHouseDetails, setCommonQueryGuestHouseDetails] = useState(() => ({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    roomCategory: "", roomCategoryCustom: "", rooms: "1", adults: "2", children: "0", childrenAges: "",
    roomConfiguration: "", bathroomType: "", mealPlan: "", propertyStyle: "", receptionAvailability: "",
    housekeeping: "", facilities: "", specialRequirements: "",
  }));
  const [commonQueryServicedApartmentDetails, setCommonQueryServicedApartmentDetails] = useState(() => ({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    apartmentType: "", apartmentTypeCustom: "", units: "1", bedrooms: "", bathrooms: "",
    adults: "2", children: "0", childrenAges: "", kitchen: "", housekeeping: "", laundry: "",
    mealArrangement: "", receptionSupport: "", facilities: "", specialRequirements: "",
  }));
  const [commonQueryBoutiqueStayDetails, setCommonQueryBoutiqueStayDetails] = useState(() => ({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    roomCategory: "", roomCategoryCustom: "", rooms: "1", adults: "2", children: "0", childrenAges: "",
    propertyStyle: "", mealPlan: "", bathroomType: "", designCharacter: "", signatureFeatures: "", facilities: "", specialRequirements: "",
  }));
  const [commonQueryHostelDetails, setCommonQueryHostelDetails] = useState(() => ({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    accommodationType: "", roomCategory: "", dormitoryGender: "", bedsPerDormitory: "",
    privateRooms: "0", adults: "2", children: "0", childrenAges: "", bathroomType: "",
    lockerFacility: "", mealPlan: "", commonFacilities: "", specialRequirements: "",
  }));
  const [homestayQuery, setHomestayQuery] = useState({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    rooms: "1",
    adults: "2",
    children: "0",
    childrenAges: "",
    roomConfiguration: "",
    mealArrangement: "",
    propertyStyle: "",
    hostInteraction: "",
    attachedBathroom: "",
    specialRequirements: "",
  });
  const [resortQuery, setResortQuery] = useState({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    rooms: "1",
    adults: "2",
    children: "0",
    childrenAges: "",
    roomCategory: "",
    customRoomCategory: "",
    mealPlan: "",
    resortSetting: "",
    preferredView: "",
    facilities: "",
    inclusions: "",
    specialRequirements: "",
  });
  const [villaQuery, setVillaQuery] = useState({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    villaType: "",
    bedrooms: "1",
    bathrooms: "",
    adults: "2",
    children: "0",
    childrenAges: "",
    privatePool: "",
    kitchen: "",
    housekeeping: "",
    mealCatering: "",
    staffServices: "",
    facilities: "",
    specialRequirements: "",
  });
  const [safariCampQuery, setSafariCampQuery] = useState({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    tentCategory: "",
    tentCategoryCustom: "",
    tents: "1",
    adults: "2",
    children: "0",
    childrenAges: "",
    occupancy: "",
    bathroomType: "",
    boardBasis: "",
    campStyle: "",
    gameDrivePreference: "",
    campFacilities: "",
    inclusions: "",
    specialRequirements: "",
  });
  const [safariLodgeQuery, setSafariLodgeQuery] = useState({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    roomCategory: "",
    roomCategoryCustom: "",
    rooms: "1",
    adults: "2",
    children: "0",
    childrenAges: "",
    occupancy: "",
    bathroomType: "",
    boardBasis: "",
    lodgeSetting: "",
    gameDrivePreference: "",
    lodgeFacilities: "",
    inclusions: "",
    specialRequirements: "",
  });
  const [guestHouseQuery, setGuestHouseQuery] = useState({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    roomCategory: "",
    roomCategoryCustom: "",
    rooms: "1",
    adults: "2",
    children: "0",
    childrenAges: "",
    roomConfiguration: "",
    bathroomType: "",
    mealPlan: "",
    propertyStyle: "",
    receptionAvailability: "",
    housekeeping: "",
    facilities: "",
    specialRequirements: "",
  });
  const [otherAccommodationTemplateValues, setOtherAccommodationTemplateValues] = useState({});
  const [otherAccommodationQuery, setOtherAccommodationQuery] = useState({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    accommodationType: "",
    accommodationTypeCustom: "",
    unitConfiguration: "",
    unitConfigurationCustom: "",
    units: "1",
    bedrooms: "",
    bathrooms: "",
    adults: "2",
    children: "0",
    childrenAges: "",
    occupancy: "",
    mealArrangement: "",
    bathroomType: "",
    facilities: "",
    customRequirements: "",
    specialRequirements: "",
  });
  const [hostelQuery, setHostelQuery] = useState({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    accommodationType: "",
    roomCategory: "",
    dormitoryGender: "",
    bedsPerDormitory: "",
    privateRooms: "0",
    adults: "2",
    children: "0",
    childrenAges: "",
    bathroomType: "",
    lockerFacility: "",
    mealPlan: "",
    commonFacilities: "",
    specialRequirements: "",
  });
  const [boutiqueStayQuery, setBoutiqueStayQuery] = useState({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    roomCategory: "",
    roomCategoryCustom: "",
    rooms: "1",
    adults: "2",
    children: "0",
    childrenAges: "",
    propertyStyle: "",
    mealPlan: "",
    bathroomType: "",
    designCharacter: "",
    signatureFeatures: "",
    facilities: "",
    specialRequirements: "",
  });
  const [servicedApartmentQuery, setServicedApartmentQuery] = useState({
    itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
    apartmentType: "",
    apartmentTypeCustom: "",
    units: "1",
    bedrooms: "",
    bathrooms: "",
    adults: "2",
    children: "0",
    childrenAges: "",
    kitchen: "",
    housekeeping: "",
    laundry: "",
    mealArrangement: "",
    receptionSupport: "",
    facilities: "",
    specialRequirements: "",
  });
  const [transportQuery, setTransportQuery] = useState({
    travelDate: "",
    pickupLocation: "",
    dropLocation: "",
    pickupTime: "",
    vehicleCategory: "",
    vehicleQuantity: "1",
    passengerCount: "",
    luggage: "",
    vehiclePreference: "",
    routeItinerary: "",
    specialRequirements: "",
  });
  const [activitiesQuery, setActivitiesQuery] = useState({
    destination: "",
    sightseeingDate: "",
    spots: [{ name: "", details: "" }],
    adults: "",
    children: "",
    childrenAges: "",
    guideRequired: "",
    ticketsRequired: "",
    transfersRequired: "",
    duration: "",
    specialRequirements: "",
  });
  const [otherGroundQuery, setOtherGroundQuery] = useState({
    serviceName: "",
    destination: "",
    serviceDate: "",
    reportingTime: "",
    duration: "",
    quantity: "1",
    unit: "",
    passengerCount: "",
    serviceSpecifications: "",
    specialRequirements: "",
  });
  const [restoredSupplierId, setRestoredSupplierId] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadStates = async () => {
      if (newQueryDraft.market === "Domestic") { setNewQueryStates(INDIA_STATES_AND_UTS); return; }
      if (!newQueryDraft.country.trim()) { setNewQueryStates([]); return; }
      setNewQueryLocationLoading(true);
      try { const result = await getHotelStates(newQueryDraft.country.trim()); if (!cancelled) setNewQueryStates(Array.isArray(result) ? result : []); }
      catch (error) { if (!cancelled) setNewQueryStates([]); }
      finally { if (!cancelled) setNewQueryLocationLoading(false); }
    };
    loadStates();
    return () => { cancelled = true; };
  }, [newQueryDraft.market, newQueryDraft.country]);

  useEffect(() => {
    let cancelled = false;
    const loadCities = async () => {
      if (!newQueryDraft.country.trim() || !newQueryDraft.stateProvince.trim()) { setNewQueryCities([]); return; }
      setNewQueryLocationLoading(true);
      try {
        const result = await getHotelCities(newQueryDraft.country.trim(), newQueryDraft.stateProvince.trim());
        if (!cancelled) {
          const registered = suppliers.flatMap((supplier) => getSupplierCoverageEntries(supplier)
            .filter((entry) => String(entry.country || "").toLowerCase() === newQueryDraft.country.toLowerCase() && String(entry.stateProvince || "").toLowerCase() === newQueryDraft.stateProvince.toLowerCase())
            .map((entry) => entry.city).filter(Boolean));
          setNewQueryCities([...new Set([...(Array.isArray(result) ? result : []), ...registered])].sort((a,b)=>a.localeCompare(b)));
        }
      } catch (error) { if (!cancelled) setNewQueryCities([]); }
      finally { if (!cancelled) setNewQueryLocationLoading(false); }
    };
    loadCities();
    return () => { cancelled = true; };
  }, [newQueryDraft.country, newQueryDraft.stateProvince, suppliers]);

  const [search, setSearch] = useState("");
  const [supplierTypeFilter, setSupplierTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [marketFilter, setMarketFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [links, setLinks] = useState([]);
  const [loadingLinks, setLoadingLinks] = useState(false);
  const [linkedSupplierMasterRecords, setLinkedSupplierMasterRecords] = useState([]);
  const [loadingLinkedSupplierMasterRecords, setLoadingLinkedSupplierMasterRecords] = useState(false);
  const [propertySearch, setPropertySearch] = useState("");
  const [propertyMarket, setPropertyMarket] = useState("all");
  const [propertyCategory, setPropertyCategory] = useState("all");
  const [propertyCountry, setPropertyCountry] = useState("all");
  const [propertyState, setPropertyState] = useState("all");
  const [propertyCity, setPropertyCity] = useState("all");
  const [formLinkedPropertyIds, setFormLinkedPropertyIds] = useState([]);
  const [eligibleSupplierMasterRecords, setEligibleSupplierMasterRecords] = useState([]);
  const [formLinkedSupplierMasterIds, setFormLinkedSupplierMasterIds] = useState([]);
  const [formExistingSupplierMasterLinks, setFormExistingSupplierMasterLinks] = useState([]);
  const [supplierMasterSearch, setSupplierMasterSearch] = useState("");
  const [supplierMasterCategoryFilter, setSupplierMasterCategoryFilter] = useState("all");
  const [loadingSupplierMasterOptions, setLoadingSupplierMasterOptions] = useState(false);
  const [linkedSearch, setLinkedSearch] = useState("");
  const [linkedCategory, setLinkedCategory] = useState("all");
  const [linkedMarket, setLinkedMarket] = useState("all");
  const [linkedCountry, setLinkedCountry] = useState("all");
  const [linkedState, setLinkedState] = useState("all");
  const [linkedCity, setLinkedCity] = useState("all");
  const [deleteModal, setDeleteModal] = useState(null);
  const [deleteTypedId, setDeleteTypedId] = useState("");
  const [confirmLinkedRemoval, setConfirmLinkedRemoval] = useState(false);
  const [deletingSupplier, setDeletingSupplier] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [supplierRows, propertyRows] = await Promise.all([
        getHotelSuppliers(),
        getHotelProperties(),
      ]);
      setSuppliers(supplierRows);
      setProperties(propertyRows);
      const linkResults = await Promise.allSettled(
        supplierRows.map(async (supplier) => [
          supplier.id,
          await getLinkedSupplierMasterRecords(supplier.id),
        ])
      );
      const linkMap = {};
      linkResults.forEach((result) => {
        if (result.status === "fulfilled") {
          const [supplierId, rows] = result.value;
          linkMap[supplierId] = rows || [];
        }
      });
      setDirectorySupplierMasterLinks(linkMap);
      return { supplierRows, propertyRows };
    } catch (err) {
      setError(err?.message || "Unable to load Hotel Suppliers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  // Success notices float above the page and disappear automatically after five seconds.
  useEffect(() => {
    if (!notice) return undefined;
    const timeoutId = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [notice]);

  const loadLinks = useCallback(async (supplier) => {
    if (!supplier?.id) return;
    setLoadingLinks(true);
    setLoadingLinkedSupplierMasterRecords(true);
    try {
      const [rows, supplierMasterRows] = await Promise.all([
        getHotelSupplierPropertyLinks(supplier.id),
        getLinkedSupplierMasterRecords(supplier.id),
      ]);
      setLinks(rows);
      setLinkedSupplierMasterRecords(supplierMasterRows);
    } catch (err) {
      setError(err?.message || "Unable to load linked supplier records.");
      setLinkedSupplierMasterRecords([]);
    } finally {
      setLoadingLinks(false);
      setLoadingLinkedSupplierMasterRecords(false);
    }
  }, []);

  const directoryCoverageRows = useMemo(() => suppliers.flatMap((supplier) =>
    getSupplierCoverageEntries(supplier).map((coverage) => ({ supplier, coverage }))
  ), [suppliers]);

  const uniqueCoverageValues = (rows, field) => [...new Set(
    rows.map(({ coverage }) => String(coverage?.[field] || "").trim()).filter(Boolean)
  )].sort((a, b) => a.localeCompare(b));

  const countryOptions = useMemo(() => uniqueCoverageValues(
    directoryCoverageRows.filter(({ supplier, coverage }) =>
      marketFilter === "all" || String(coverage.market || supplier.market || "Domestic") === marketFilter
    ), "country"
  ), [directoryCoverageRows, marketFilter]);

  const stateOptions = useMemo(() => uniqueCoverageValues(
    directoryCoverageRows.filter(({ supplier, coverage }) => {
      const marketOK = marketFilter === "all" || String(coverage.market || supplier.market || "Domestic") === marketFilter;
      const countryOK = countryFilter === "all" || String(coverage.country || "").trim() === countryFilter;
      return marketOK && countryOK;
    }), "stateProvince"
  ), [directoryCoverageRows, marketFilter, countryFilter]);

  const cityOptions = useMemo(() => uniqueCoverageValues(
    directoryCoverageRows.filter(({ supplier, coverage }) => {
      const marketOK = marketFilter === "all" || String(coverage.market || supplier.market || "Domestic") === marketFilter;
      const countryOK = countryFilter === "all" || String(coverage.country || "").trim() === countryFilter;
      const stateOK = stateFilter === "all" || String(coverage.stateProvince || "").trim() === stateFilter;
      return marketOK && countryOK && stateOK;
    }), "city"
  ), [directoryCoverageRows, marketFilter, countryFilter, stateFilter]);

  const filteredSuppliers = useMemo(() => suppliers.filter((item) => {
    const coverageEntries = getSupplierCoverageEntries(item);
    const text = [
      item.companyName, item.supplierId, item.contactPerson, item.mobile, item.whatsapp,
      item.email, item.website, item.officeAddress, item.supplierType,
      ...coverageEntries.flatMap((entry) => [entry.market, entry.country, entry.stateProvince, entry.city, ...(entry.supplierTypes || [])]),
    ].filter(Boolean).join(" ").toLowerCase();
    const statusOK = statusFilter === "all" || (statusFilter === "active" ? item.isActive !== false : item.isActive === false);
    const coverageOK = coverageEntries.some((entry) => {
      const marketOK = marketFilter === "all" || String(entry.market || item.market || "Domestic") === marketFilter;
      const countryOK = countryFilter === "all" || String(entry.country || "").trim() === countryFilter;
      const stateOK = stateFilter === "all" || String(entry.stateProvince || "").trim() === stateFilter;
      const cityOK = cityFilter === "all" || String(entry.city || "").trim() === cityFilter;
      const typeOK = supplierTypeFilter === "all" ||
        (Array.isArray(entry.supplierTypes) ? entry.supplierTypes : []).some((type) => String(type) === supplierTypeFilter);
      return marketOK && countryOK && stateOK && cityOK && typeOK;
    });
    return text.includes(search.trim().toLowerCase()) && statusOK && coverageOK;
  }), [suppliers, search, supplierTypeFilter, statusFilter, marketFilter, countryFilter, stateFilter, cityFilter]);

  function resetDirectoryFilters() {
    setSearch("");
    setSupplierTypeFilter("all");
    setStatusFilter("all");
    setMarketFilter("all");
    setCountryFilter("all");
    setStateFilter("all");
    setCityFilter("all");
    reload();
  }

  const activeCount = suppliers.filter((s) => s.isActive !== false).length;
  const inactiveCount = suppliers.length - activeCount;

  async function loadSupplierMasterLinkData(hotelSupplierDocId = "") {
    setLoadingSupplierMasterOptions(true);
    try {
      const [eligible, existingLinks] = await Promise.all([
        getEligibleSupplierMasterRecords(),
        hotelSupplierDocId ? getHotelSupplierSupplierMasterLinks(hotelSupplierDocId) : Promise.resolve([]),
      ]);
      setEligibleSupplierMasterRecords(eligible);
      const activeLinks = existingLinks.filter((link) => link.isActive !== false);
      setFormExistingSupplierMasterLinks(existingLinks);
      setFormLinkedSupplierMasterIds(activeLinks
        .map((link) => link.supplierMasterDocId)
        .filter((id) => eligible.some((supplier) => supplier.id === id)));
    } catch (err) {
      setEligibleSupplierMasterRecords([]);
      setFormExistingSupplierMasterLinks([]);
      setFormLinkedSupplierMasterIds([]);
      setError(err?.message || "Unable to load eligible Supplier Master records.");
    } finally {
      setLoadingSupplierMasterOptions(false);
    }
  }

  function toggleFormSupplierMaster(id) {
    setFormLinkedSupplierMasterIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  useEffect(() => {
    if (!supplierTypeMenuOpen) return undefined;
    const handlePointerDown = (event) => {
      if (supplierTypeMenuRef.current && !supplierTypeMenuRef.current.contains(event.target)) setSupplierTypeMenuOpen(false);
    };
    const handleEscape = (event) => { if (event.key === "Escape") setSupplierTypeMenuOpen(false); };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [supplierTypeMenuOpen]);

  function openNew() {
    setSupplierFormViewMode("section");
    setActiveSupplierFormSection("identity");
    setSelected(null);
    setForm({ ...EMPTY_FORM });
    setExpandedCoverageIndex(0);
    setFormLinkedPropertyIds([]);
    setFormLinkedSupplierMasterIds([]);
    setFormExistingSupplierMasterLinks([]);
    setSupplierMasterSearch("");
    setEligibleSupplierMasterRecords([]);
    setPropertySearch("");
    setPropertyMarket("all");
    setPropertyCategory("all");
    setPropertyCountry("all");
    setPropertyState("all");
    setPropertyCity("all");
    setError(""); setNotice(""); setSupplierTypeMenuOpen(false); setView("form");
    loadSupplierMasterLinkData();
  }

  async function openEdit(item) {
    setSupplierFormViewMode("section");
    setActiveSupplierFormSection("identity");
    setSelected(item);
    const existingTypes = Array.isArray(item?.supplierTypes) && item.supplierTypes.length
      ? item.supplierTypes.map((value) => String(value || "").trim()).filter(Boolean)
      : [String(item?.supplierType || "Hotels").trim()].filter(Boolean);
    const existingCoverage = Array.isArray(item?.accommodationCoverage) && item.accommodationCoverage.length
      ? item.accommodationCoverage.map((entry) => ({
          market: entry.market || item.market || "Domestic",
          country: entry.country || item.country || "India",
          stateProvince: entry.stateProvince || "",
          city: entry.city || "",
          supplierTypes: Array.isArray(entry.supplierTypes) ? entry.supplierTypes.filter(Boolean) : existingTypes,
        }))
      : [{ market: item?.market || "Domestic", country: item?.country || "India", stateProvince: item?.stateProvince || "", city: item?.city || "", supplierTypes: existingTypes }];
    setForm({ ...EMPTY_FORM, ...item, accommodationCoverage: existingCoverage, supplierTypes: existingTypes, supplierType: existingTypes[0] || "" });
    setExpandedCoverageIndex(0);
    setPropertySearch("");
    setPropertyMarket("all");
    setPropertyCategory("all");
    setPropertyCountry("all");
    setPropertyState("all");
    setPropertyCity("all");
    setSupplierMasterSearch("");
    setError(""); setNotice(""); setSupplierTypeMenuOpen(false); setView("form");
    loadSupplierMasterLinkData(item.id);
    try {
      const currentLinks = await getHotelSupplierPropertyLinks(item.id);
      setFormLinkedPropertyIds(currentLinks.map((link) => link.propertyDocId).filter(Boolean));
    } catch (err) {
      setFormLinkedPropertyIds([]);
      setError(err?.message || "Unable to load the supplier's linked properties.");
    }
  }

  async function openDetails(item) {
    setSelected(item);
    resetLinkedPropertyFilters();
    setError(""); setNotice(""); setView("details");
    await loadLinks(item);
  }

  // Restore the same supplier details page when returning from a linked property.
  useEffect(() => {
    if (!restoreSupplierId || !suppliers.length || restoredSupplierId === restoreSupplierId) return;
    const supplier = suppliers.find((item) => item.id === restoreSupplierId);
    if (!supplier) {
      setError("The previous supplier record could not be restored.");
      return;
    }
    let cancelled = false;
    (async () => {
      await openDetails(supplier);
      if (!cancelled) {
        setRestoredSupplierId(restoreSupplierId);
        onSupplierDetailsRestored?.();
      }
    })();
    return () => { cancelled = true; };
  }, [restoreSupplierId, suppliers, restoredSupplierId]);

  function updateField(name, value) {
    setForm((old) => ({ ...old, [name]: value }));
  }

  function toggleSupplierType(type, checked) {
    setForm((old) => {
      const current = Array.isArray(old.supplierTypes) && old.supplierTypes.length
        ? old.supplierTypes
        : [String(old.supplierType || "").trim()].filter(Boolean);
      const next = checked
        ? (current.some((item) => String(item).toLocaleLowerCase() === type.toLocaleLowerCase()) ? current : [...current, type])
        : current.filter((item) => String(item).toLocaleLowerCase() !== type.toLocaleLowerCase());
      return { ...old, supplierTypes: next, supplierType: next[0] || "" };
    });
  }

  function updateCoverageField(index, name, value) {
    setForm((old) => ({
      ...old,
      accommodationCoverage: (Array.isArray(old.accommodationCoverage) ? old.accommodationCoverage : []).map((entry, i) => i === index ? { ...entry, [name]: value } : entry),
    }));
  }

  function toggleCoverageType(index, type, checked) {
    setForm((old) => ({
      ...old,
      accommodationCoverage: (Array.isArray(old.accommodationCoverage) ? old.accommodationCoverage : []).map((entry, i) => {
        if (i !== index) return entry;
        const current = Array.isArray(entry.supplierTypes) ? entry.supplierTypes : [];
        const next = checked
          ? (current.some((value) => String(value).toLowerCase() === type.toLowerCase()) ? current : [...current, type])
          : current.filter((value) => String(value).toLowerCase() !== type.toLowerCase());
        return { ...entry, supplierTypes: next };
      }),
    }));
  }

  function addCoverageEntry() {
    setForm((old) => {
      const current = Array.isArray(old.accommodationCoverage) ? old.accommodationCoverage : [];
      setExpandedCoverageIndex(current.length);
      return { ...old, accommodationCoverage: [...current, { market: "Domestic", country: "India", stateProvince: "", city: "", supplierTypes: [] }] };
    });
  }

  function removeCoverageEntry(index) {
    setForm((old) => {
      const current = Array.isArray(old.accommodationCoverage) ? old.accommodationCoverage : [];
      const next = current.filter((_, i) => i !== index);
      setExpandedCoverageIndex(next.length ? Math.min(index, next.length - 1) : -1);
      return { ...old, accommodationCoverage: next };
    });
  }

  async function saveSupplier(event) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      const actor = currentActor();
      // Match the form's default arrangement in persisted data as well.
      // Older capability records without provisionMode are treated the same way.
      const accommodationCoverage = (Array.isArray(form.accommodationCoverage) ? form.accommodationCoverage : []).map((entry) => ({
        market: entry.market || "Domestic",
        country: String(entry.country || "").trim(),
        stateProvince: String(entry.stateProvince || "").trim(),
        city: String(entry.city || "").trim(),
        supplierTypes: (Array.isArray(entry.supplierTypes) ? entry.supplierTypes : []).map((value) => String(value || "").trim()).filter((value, index, all) => value && all.findIndex((item) => item.toLowerCase() === value.toLowerCase()) === index),
      }));
      if (!accommodationCoverage.length) throw new Error("Add at least one accommodation coverage location.");
      accommodationCoverage.forEach((entry, index) => {
        if (!entry.country || !entry.stateProvince) throw new Error(`Coverage ${index + 1}: enter Country and State / Province.`);
        if (!entry.supplierTypes.length) throw new Error(`Coverage ${index + 1}: select at least one accommodation category.`);
      });
      const orderedSupplierTypes = [...new Set(accommodationCoverage.flatMap((entry) => entry.supplierTypes))];
      const formToSave = {
        ...form,
        accommodationCoverage,
        supplierTypes: orderedSupplierTypes,
        // Legacy fields mirror the first coverage entry for older readers.
        supplierType: orderedSupplierTypes[0] || "",
        market: accommodationCoverage[0]?.market || "Domestic",
        country: accommodationCoverage[0]?.country || "",
        stateProvince: accommodationCoverage[0]?.stateProvince || "",
        city: accommodationCoverage[0]?.city || "",
        serviceCapabilities: (Array.isArray(form.serviceCapabilities) ? form.serviceCapabilities : []).map((capability) => ({
          ...capability,
          provisionMode: capability.provisionMode || "arranged_by_supplier",
        })),
      };
      let savedSupplier;
      if (selected?.id) {
        await updateHotelSupplier(selected.id, formToSave, actor);
        savedSupplier = { ...selected, ...formToSave };
      } else {
        savedSupplier = await createHotelSupplier(formToSave, actor);
      }

      // Apply property relationship changes only after the supplier master saves.
      const supplierDocId = savedSupplier.id;
      if (!supplierDocId) throw new Error("Supplier saved, but its document ID was not returned. Property links were not changed.");
      const currentLinks = await getHotelSupplierPropertyLinks(supplierDocId);
      const currentByProperty = new Map(currentLinks.map((link) => [link.propertyDocId, link]));
      const desiredIds = new Set(formLinkedPropertyIds);

      for (const link of currentLinks) {
        if (!desiredIds.has(link.propertyDocId)) {
          await unlinkHotelSupplierFromProperty(link.id, actor);
        }
      }
      for (const propertyDocId of desiredIds) {
        if (!currentByProperty.has(propertyDocId)) {
          await linkHotelSupplierToProperty({ supplierDocId, propertyDocId, linkedBy: actor });
        }
      }

      // Apply optional links to eligible, individual Supplier Master records.
      // DMC-category records are excluded by both the selector and storage utility.
      const currentSupplierMasterLinks = await getHotelSupplierSupplierMasterLinks(supplierDocId);
      const activeSupplierMasterLinks = currentSupplierMasterLinks.filter((link) => link.isActive !== false);
      const currentSupplierMasterById = new Map(activeSupplierMasterLinks.map((link) => [link.supplierMasterDocId, link]));
      const desiredSupplierMasterIds = new Set(formLinkedSupplierMasterIds);

      for (const link of activeSupplierMasterLinks) {
        if (!desiredSupplierMasterIds.has(link.supplierMasterDocId)) {
          await unlinkHotelSupplierFromSupplierMaster(link.id, actor);
        }
      }
      for (const supplierMasterDocId of desiredSupplierMasterIds) {
        if (!currentSupplierMasterById.has(supplierMasterDocId)) {
          await linkHotelSupplierToSupplierMaster({
            hotelSupplierDocId: supplierDocId,
            supplierMasterDocId,
            linkedBy: actor,
          });
        }
      }

      const refreshedData = await reload();
      if (selected?.id) {
        const fresh = refreshedData?.supplierRows?.find((x) => x.id === selected.id)
          || (await getHotelSuppliers()).find((x) => x.id === selected.id);
        if (fresh) {
          setSelected(fresh);
          setForm({ ...EMPTY_FORM, ...fresh });
          // Refresh both relationship types after all link/unlink writes have completed.
          await loadLinks(fresh);
        }
        setNotice("Hotel Supplier details, property links and Supplier Master links updated successfully.");
        setView("details");
      } else {
        setNotice("Hotel Supplier registered successfully.");
        setView("directory");
      }
    } catch (err) {
      setError(err?.message || "Unable to save Hotel Supplier or its linked records.");
    } finally { setSaving(false); }
  }

  async function toggleStatus(item) {
    const next = item.isActive === false;
    const promptText = next ? "Activate this supplier?" : "Deactivate this supplier? Existing property links will be retained.";
    if (!window.confirm(promptText)) return;
    setError(""); setNotice("");
    try {
      await setHotelSupplierActiveStatus(item.id, next, currentActor());
      await reload();
      const fresh = (await getHotelSuppliers()).find((x) => x.id === item.id);
      if (fresh) setSelected(fresh);
      setNotice(next ? "Supplier activated." : "Supplier deactivated. Existing property links remain intact.");
    } catch (err) { setError(err?.message || "Unable to update supplier status."); }
  }

  async function permanentlyDelete(item) {
    if (!isAdmin || !item) return;
    setError("");
    setNotice("");
    setDeleteTypedId("");
    setConfirmLinkedRemoval(false);
    try {
      const supplierLinks = await getHotelSupplierPropertyLinks(item.id);
      setDeleteModal({ supplier: item, links: supplierLinks });
    } catch (err) {
      setError(err?.message || "Unable to load supplier-property links for deletion confirmation.");
    }
  }

  async function confirmPermanentSupplierDeletion() {
    if (!isAdmin || !deleteModal?.supplier || deletingSupplier) return;
    const { supplier, links: supplierLinks } = deleteModal;
    if (deleteTypedId.trim() !== String(supplier.supplierId || "")) {
      setError("Supplier ID does not match. No records were deleted.");
      return;
    }
    if (supplierLinks.length > 0 && !confirmLinkedRemoval) {
      setError("Please confirm removal of the supplier-property links. Hotel Property records will remain.");
      return;
    }

    setDeletingSupplier(true);
    setError("");
    setNotice("");
    try {
      await deleteHotelSupplier(supplier.id, currentActor(), {
        confirmPermanentDelete: true,
        confirmationSupplierId: deleteTypedId.trim(),
        confirmLinkedPropertyRemoval: supplierLinks.length === 0 || confirmLinkedRemoval,
      });
      setDeleteModal(null);
      setDeleteTypedId("");
      setConfirmLinkedRemoval(false);
      setNotice("Supplier permanently deleted. Linked Hotel Property records were preserved.");
      setSelected(null);
      setLinks([]);
      setView("directory");
      await reload();
    } catch (err) {
      setError(err?.message || "Unable to delete Hotel Supplier.");
    } finally {
      setDeletingSupplier(false);
    }
  }

  function openSupplierQuery(item) {
    if (!item || item.isActive === false) return;
    const coverageEntries = getSupplierCoverageEntries(item);
    const initialCoverage = coverageEntries[0] || null;
    const availableServices = getDirectoryServiceLabels(item, initialCoverage);
    setQuerySupplier(item);
    setIndividualCustomerDestinations([]);
    setQueryCoverageIndex(0);
    setQuerySelectedServices(availableServices);
    setQueryStage("services");
    setHotelQuery({
      itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "", touristSpots: [], customSpots: "" }],
      rooms: "1", adults: "2", children: "0", childrenAges: "",
      accommodationCategory: "", mealPlan: "", roomConfiguration: "", specialRequirements: "",
    });
    setHomestayQuery({
      itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
      rooms: "1", adults: "2", children: "0", childrenAges: "",
      roomConfiguration: "", mealArrangement: "", propertyStyle: "",
      hostInteraction: "", attachedBathroom: "", specialRequirements: "",
    });
    setResortQuery({
      itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
      rooms: "1", adults: "2", children: "0", childrenAges: "",
      roomCategory: "", customRoomCategory: "", mealPlan: "", resortSetting: "", preferredView: "",
      facilities: "", inclusions: "", specialRequirements: "",
    });
    setVillaQuery({
      itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
      villaType: "", bedrooms: "1", bathrooms: "", adults: "2", children: "0", childrenAges: "",
      privatePool: "", kitchen: "", housekeeping: "", mealCatering: "", staffServices: "",
      facilities: "", specialRequirements: "",
    });
    setSafariCampQuery({
      itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
      tentCategory: "", tentCategoryCustom: "", tents: "1", adults: "2", children: "0", childrenAges: "",
      occupancy: "", bathroomType: "", boardBasis: "", campStyle: "", gameDrivePreference: "",
      campFacilities: "", inclusions: "", specialRequirements: "",
    });
    setSafariLodgeQuery({
      itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
      roomCategory: "", roomCategoryCustom: "", rooms: "1", adults: "2", children: "0", childrenAges: "",
      occupancy: "", bathroomType: "", boardBasis: "", lodgeSetting: "", gameDrivePreference: "",
      lodgeFacilities: "", inclusions: "", specialRequirements: "",
    });
    setGuestHouseQuery({
      itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
      roomCategory: "", roomCategoryCustom: "", rooms: "1", adults: "2", children: "0", childrenAges: "",
      roomConfiguration: "", bathroomType: "", mealPlan: "", propertyStyle: "",
      receptionAvailability: "", housekeeping: "", facilities: "", specialRequirements: "",
    });
    setServicedApartmentQuery({
      itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
      apartmentType: "", apartmentTypeCustom: "", units: "1", bedrooms: "", bathrooms: "",
      adults: "2", children: "0", childrenAges: "", kitchen: "", housekeeping: "", laundry: "",
      mealArrangement: "", receptionSupport: "", facilities: "", specialRequirements: "",
    });
    setBoutiqueStayQuery({
      itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
      roomCategory: "", roomCategoryCustom: "", rooms: "1", adults: "2", children: "0",
      childrenAges: "", propertyStyle: "", mealPlan: "", bathroomType: "",
      designCharacter: "", signatureFeatures: "", facilities: "", specialRequirements: "",
    });
    setHostelQuery({
      itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
      accommodationType: "", roomCategory: "", dormitoryGender: "", bedsPerDormitory: "",
      privateRooms: "0", adults: "2", children: "0", childrenAges: "",
      bathroomType: "", lockerFacility: "", mealPlan: "", commonFacilities: "", specialRequirements: "",
    });
    setOtherAccommodationTemplateValues({});
    setOtherAccommodationQuery({
      itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
      accommodationType: "", accommodationTypeCustom: "", unitConfiguration: "",
      unitConfigurationCustom: "", units: "1", bedrooms: "", bathrooms: "",
      adults: "2", children: "0", childrenAges: "", occupancy: "",
      mealArrangement: "", bathroomType: "", facilities: "", customRequirements: "", specialRequirements: "",
    });
    setTransportQuery({
      travelDate: "", pickupLocation: "", dropLocation: "", pickupTime: "",
      vehicleCategory: "", vehicleQuantity: "1", passengerCount: "", luggage: "",
      vehiclePreference: "", routeItinerary: "", specialRequirements: "",
    });
    setActivitiesQuery({
      destination: "", sightseeingDate: "", spots: [{ name: "", details: "" }],
      adults: "", children: "", childrenAges: "", guideRequired: "",
      ticketsRequired: "", transfersRequired: "", duration: "", specialRequirements: "",
    });
    setOtherGroundQuery({
      serviceName: "", destination: "", serviceDate: "", reportingTime: "",
      duration: "", quantity: "1", unit: "", passengerCount: "",
      serviceSpecifications: "", specialRequirements: "",
    });
    setError("");
  }

  const queryCoverageEntries = useMemo(
    () => querySupplier ? getSupplierCoverageEntries(querySupplier) : [],
    [querySupplier]
  );
  const activeQueryCoverage = queryCoverageEntries[queryCoverageIndex] || queryCoverageEntries[0] || null;
  const queryAccommodationTypes = useMemo(() => {
    const values = Array.isArray(activeQueryCoverage?.supplierTypes)
      ? activeQueryCoverage.supplierTypes
      : [];
    const seen = new Set();
    return values.map((value) => String(value || "").trim()).filter((value) => {
      const key = value.toLocaleLowerCase();
      if (!value || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [activeQueryCoverage]);

  const selectedOtherAccommodationTemplates = useMemo(() => {
    const templates = Array.isArray(accommodationTemplates) ? accommodationTemplates : [];
    return queryAccommodationTypes.map((type) => templates.find((template) =>
      template && template.isActive !== false &&
      String(template.accommodationType || "").trim().toLocaleLowerCase() === type.toLocaleLowerCase()
    )).filter(Boolean);
  }, [accommodationTemplates, queryAccommodationTypes]);
  const selectedOtherAccommodationTemplate = selectedOtherAccommodationTemplates.find((template) =>
    String(template.accommodationType || "").trim().toLocaleLowerCase() === String(queryAccommodationTypes[0] || "").trim().toLocaleLowerCase()
  ) || null;

  const propertyLocationValues = (rows, field) => [...new Set(
    rows.map((property) => String(property?.[field] || "").trim()).filter(Boolean)
  )].sort((a, b) => a.localeCompare(b));

  const propertyMarketRows = useMemo(() => properties.filter((property) => {
    const scope = String(property.propertyScope || "").toLowerCase();
    return propertyMarket === "all" || scope === propertyMarket;
  }), [properties, propertyMarket]);

  const propertyCategoryOptions = useMemo(() => [...new Map(
    properties.map((property) => {
      const value = String(property.categoryLabel || property.categoryId || "").trim();
      return [value.toLocaleLowerCase(), value];
    }).filter(([key, value]) => key && value)
  ).values()].sort((a, b) => a.localeCompare(b)), [properties]);

  const propertyCountryOptions = useMemo(
    () => propertyLocationValues(propertyMarketRows, "country"),
    [propertyMarketRows]
  );

  const propertyRowsForState = useMemo(() => propertyMarketRows.filter((property) => (
    propertyCountry === "all" || String(property.country || "").trim() === propertyCountry
  )), [propertyMarketRows, propertyCountry]);

  const propertyStateOptions = useMemo(
    () => propertyLocationValues(propertyRowsForState, "stateProvince"),
    [propertyRowsForState]
  );

  const propertyRowsForCity = useMemo(() => propertyRowsForState.filter((property) => (
    propertyState === "all" || String(property.stateProvince || "").trim() === propertyState
  )), [propertyRowsForState, propertyState]);

  const propertyCityOptions = useMemo(
    () => propertyLocationValues(propertyRowsForCity, "city"),
    [propertyRowsForCity]
  );

  const formPropertyOptions = useMemo(() => {
    const term = propertySearch.trim().toLowerCase();
    return properties.filter((property) => {
      const searchable = [property.propertyName, property.propertyId, property.city, property.stateProvince, property.country]
        .filter(Boolean).join(" ").toLowerCase();
      const scope = String(property.propertyScope || "").toLowerCase();
      const marketOK = propertyMarket === "all" || scope === propertyMarket;
      const category = String(property.categoryLabel || property.categoryId || "").trim();
      const categoryOK = propertyCategory === "all" || category === propertyCategory;
      const countryOK = propertyCountry === "all" || String(property.country || "").trim() === propertyCountry;
      const stateOK = propertyState === "all" || String(property.stateProvince || "").trim() === propertyState;
      const cityOK = propertyCity === "all" || String(property.city || "").trim() === propertyCity;
      return marketOK && categoryOK && countryOK && stateOK && cityOK && (!term || searchable.includes(term));
    });
  }, [properties, propertySearch, propertyMarket, propertyCategory, propertyCountry, propertyState, propertyCity]);

  function toggleFormProperty(propertyDocId) {
    setFormLinkedPropertyIds((current) => current.includes(propertyDocId)
      ? current.filter((id) => id !== propertyDocId)
      : [...current, propertyDocId]);
  }

  const getLinkedPropertyValue = (link, field) => {
    const property = properties.find((item) => item.id === link.propertyDocId);
    const aliases = {
      propertyScope: ["propertyScope", "market"],
      propertyCategoryLabel: ["propertyCategoryLabel", "categoryLabel", "propertyCategory"],
      propertyCountry: ["propertyCountry", "country"],
      propertyStateProvince: ["propertyStateProvince", "stateProvince"],
      propertyCity: ["propertyCity", "city"],
      propertyName: ["propertyName", "name"],
      propertyId: ["propertyId"],
    };
    for (const key of aliases[field] || [field]) {
      if (link?.[key] !== undefined && link?.[key] !== null && String(link[key]).trim() !== "") return link[key];
      if (property?.[key] !== undefined && property?.[key] !== null && String(property[key]).trim() !== "") return property[key];
    }
    return "";
  };
  const linkedRows = useMemo(() => links.map((link) => ({
    ...link,
    displayPropertyId: getLinkedPropertyValue(link, "propertyId"),
    displayPropertyName: getLinkedPropertyValue(link, "propertyName"),
    displayCategory: getLinkedPropertyValue(link, "propertyCategoryLabel"),
    displayMarket: String(getLinkedPropertyValue(link, "propertyScope") || "").toLowerCase() === "international" ? "International" : "Domestic",
    displayCountry: getLinkedPropertyValue(link, "propertyCountry"),
    displayState: getLinkedPropertyValue(link, "propertyStateProvince"),
    displayCity: getLinkedPropertyValue(link, "propertyCity"),
  })), [links, properties]);
  const uniqueLinkedValues = (rows, field) => [...new Set(rows.map((row) => String(row[field] || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const linkedCategoryOptions = useMemo(() => uniqueLinkedValues(linkedRows, "displayCategory"), [linkedRows]);
  const linkedCountryOptions = useMemo(() => uniqueLinkedValues(
    linkedRows.filter((row) => linkedMarket !== "International" || row.displayMarket === "International"),
    "displayCountry"
  ), [linkedRows, linkedMarket]);
  const linkedRowsForState = useMemo(() => linkedRows.filter((row) =>
    (linkedMarket === "all" || row.displayMarket === linkedMarket) &&
    (linkedCountry === "all" || row.displayCountry === linkedCountry)
  ), [linkedRows, linkedMarket, linkedCountry]);
  const linkedStateOptions = useMemo(() => uniqueLinkedValues(linkedRowsForState, "displayState"), [linkedRowsForState]);
  const linkedRowsForCity = useMemo(() => linkedRowsForState.filter((row) =>
    linkedState === "all" || row.displayState === linkedState
  ), [linkedRowsForState, linkedState]);
  const linkedCityOptions = useMemo(() => uniqueLinkedValues(linkedRowsForCity, "displayCity"), [linkedRowsForCity]);
  const filteredLinkedRows = useMemo(() => linkedRows.filter((row) => {
    const searchable = [
      row.displayPropertyId, row.displayPropertyName, row.displayCategory,
      row.displayCountry, row.displayState, row.displayCity,
    ].filter(Boolean).join(" ").toLowerCase();
    return (!linkedSearch.trim() || searchable.includes(linkedSearch.trim().toLowerCase())) &&
      (linkedCategory === "all" || row.displayCategory === linkedCategory) &&
      (linkedMarket === "all" || row.displayMarket === linkedMarket) &&
      (linkedCountry === "all" || row.displayCountry === linkedCountry) &&
      (linkedState === "all" || row.displayState === linkedState) &&
      (linkedCity === "all" || row.displayCity === linkedCity);
  }), [linkedRows, linkedSearch, linkedCategory, linkedMarket, linkedCountry, linkedState, linkedCity]);

  const originalSupplierCategory = String(selected?.supplierType || "").trim();
  const linkedSupplierCategories = useMemo(() => {
    const originalKey = originalSupplierCategory.toLocaleLowerCase();
    const seen = new Set(originalKey ? [originalKey] : []);
    return linkedRows
      .map((row) => String(row.displayCategory || "").trim())
      .filter((category) => {
        const key = category.toLocaleLowerCase();
        if (!category || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [linkedRows, originalSupplierCategory]);

  const supplierServiceLabels = useMemo(() => {
    const labels = [];
    const seen = new Set();
    (Array.isArray(selected?.serviceCapabilities) ? selected.serviceCapabilities : [])
      .forEach((item) => {
        const label = String(capabilityLabel(item.serviceKey) || "").trim();
        const key = label.toLocaleLowerCase();
        if (label && !seen.has(key)) { seen.add(key); labels.push(label); }
      });
    return labels;
  }, [selected]);

  // Original accommodation services come from the supplier's own coverage records,
  // not from linked Supplier Master records (those are displayed in their own section).
  const supplierCollageCategories = useMemo(() => {
    const seen = new Set();
    const values = [
      originalSupplierCategory,
      ...getSupplierCoverageEntries(selected).flatMap((entry) =>
        Array.isArray(entry?.supplierTypes) ? entry.supplierTypes : []
      ),
    ];
    return values.map((value) => String(value || "").trim()).filter((value) => {
      const key = value.toLocaleLowerCase();
      if (!value || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [selected, originalSupplierCategory]);

  function getDirectoryAccommodationTypes(item) {
    const raw = getSupplierCoverageEntries(item).flatMap((entry) =>
      Array.isArray(entry.supplierTypes) ? entry.supplierTypes : []
    );
    const seen = new Set();
    return raw.map((value) => String(value || "").trim()).filter((value) => {
      const key = value.toLocaleLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function getDirectoryAdditionalServices(item) {
    const labels = [];
    const seen = new Set();
    const add = (label) => {
      const clean = String(label || "").trim();
      const key = clean.toLocaleLowerCase();
      if (clean && !seen.has(key)) { seen.add(key); labels.push(clean); }
    };
    (Array.isArray(item?.serviceCapabilities) ? item.serviceCapabilities : [])
      .forEach((capability) => add(capabilityLabel(capability.serviceKey)));
    (directorySupplierMasterLinks[item.id] || [])
      .filter((row) => !row.ineligibleSupplierMasterRecord && !row.missingSupplierMasterRecord)
      .flatMap((row) => Array.isArray(row.categories) ? row.categories : [])
      .forEach((category) => add(supplierMasterCategoryLabel(category)));
    return labels;
  }

  function getDirectoryServiceLabels(item, coverageEntry = null) {
    const labels = [];
    const seen = new Set();
    const add = (label) => {
      const clean = String(label || "").trim();
      const key = clean.toLocaleLowerCase();
      if (clean && !seen.has(key)) { seen.add(key); labels.push(clean); }
    };
    const accommodationTypes = coverageEntry
      ? (Array.isArray(coverageEntry.supplierTypes) ? coverageEntry.supplierTypes : [])
      : getDirectoryAccommodationTypes(item);
    accommodationTypes.forEach(add);
    (Array.isArray(item.serviceCapabilities) ? item.serviceCapabilities : [])
      .forEach((capability) => add(capabilityLabel(capability.serviceKey)));
    (directorySupplierMasterLinks[item.id] || [])
      .filter((row) => !row.ineligibleSupplierMasterRecord && !row.missingSupplierMasterRecord)
      .flatMap((row) => Array.isArray(row.categories) ? row.categories : [])
      .forEach((category) => add(supplierMasterCategoryLabel(category)));
    return labels;
  }

  function resetLinkedPropertyFilters() {
    setLinkedSearch("");
    setLinkedCategory("all");
    setLinkedMarket("all");
    setLinkedCountry("all");
    setLinkedState("all");
    setLinkedCity("all");
  }

  const errorMessageStyle = { background: "#FFF1F2", color: "#B91C1C", border: "1px solid #FECDD3" };

  const filteredSupplierMasterOptions = eligibleSupplierMasterRecords.filter((supplier) => {
    const categories = (supplier.categories || []).map((category) => String(category).trim().toLocaleLowerCase());
    const categoryMatch = supplierMasterCategoryFilter === "all"
      || (supplierMasterCategoryFilter === "transport" && categories.some((category) => category.includes("transport") || category.includes("transfer")))
      || (supplierMasterCategoryFilter === "activities" && categories.some((category) => category.includes("activit")))
      || (supplierMasterCategoryFilter === "other" && categories.some((category) => category === "other" || category.includes("other ")));
    const term = supplierMasterSearch.trim().toLocaleLowerCase();
    const searchMatch = !term || [supplier.companyName, supplier.supplierId, ...(supplier.categories || [])]
      .filter(Boolean).join(" ").toLocaleLowerCase().includes(term);
    return categoryMatch && searchMatch;
  });

  const saveIndividualSupplierQuery = async () => {
    if (!querySupplier) return;
    setIndividualQuerySaving(true);
    try {
      const formData = {
        hotel: hotelQuery, homestay: homestayQuery, resort: resortQuery, villa: villaQuery,
        safariCamp: safariCampQuery, safariLodge: safariLodgeQuery, guestHouse: guestHouseQuery,
        servicedApartment: servicedApartmentQuery, boutiqueStay: boutiqueStayQuery, hostel: hostelQuery,
        otherAccommodation: otherAccommodationQuery, otherAccommodationTemplateValues,
        transport: transportQuery, activities: activitiesQuery, otherGround: otherGroundQuery,
      };
      const message = formatIndividualQueryMessage(querySupplier, { ...activeQueryCoverage, customerDestinations: individualCustomerDestinations }, querySelectedServices, formData);
      const requirements = { selectedServices: querySelectedServices, accommodationTypes: queryAccommodationTypes, ...formData };
      const queryDraft = {
        market: activeQueryCoverage?.market || "Domestic",
        country: activeQueryCoverage?.country || "India",
        stateProvince: activeQueryCoverage?.stateProvince || "",
        city: activeQueryCoverage?.city || "",
        destinations: individualCustomerDestinations,
        services: querySelectedServices,
        accommodationTypes: queryAccommodationTypes,
      };
      // Preview only: do not create a history record until the user opens a delivery channel.
      setIndividualQueryPreview({
        queryId: null,
        supplier: querySupplier,
        message,
        supplierDocId: querySupplier.id,
        queryDraft,
        requirements,
      });
      setQueryStage("requirements");
      setNotice("Message preview ready. The query will be added to Query History when you open WhatsApp or Email.");
    } catch (previewError) {
      console.error("Unable to prepare individual supplier query preview:", previewError);
      setNotice("Unable to prepare this Individual Query preview. Please review the entered details and try again.");
    } finally { setIndividualQuerySaving(false); }
  };

  const openIndividualQueryComposer = async (channel) => {
    if (!individualQueryPreview) return;
    const { queryId: existingQueryId, supplier, message, supplierDocId, queryDraft, requirements } = individualQueryPreview;
    const targetSupplierDocId = supplierDocId || supplier.id;
    let historyId = existingQueryId || null;
    let emailWindow = null;

    // Reserve the email tab synchronously to avoid popup blocking. The query is
    // still saved before navigating that tab to the actual Gmail composer.
    if (channel === "EMAIL") {
      emailWindow = window.open("about:blank", "_blank");
      if (!emailWindow) {
        setNotice("Email composer could not be opened. Please allow pop-ups for this site and try again.");
        return;
      }
    }

    try {
      // Save first: a stopped/unavailable helper must never prevent Query History
      // from receiving the query. Retries reuse this same Query ID.
      if (!historyId) {
        const record = await createHotelSupplierQueryHistory({
          queryType: "INDIVIDUAL",
          queryDraft: queryDraft || {},
          requirements: requirements || {},
          supplierSnapshots: [{
            supplierDocId: targetSupplierDocId,
            supplierId: supplier.supplierId,
            companyName: supplier.companyName,
            contactPerson: supplier.contactPerson,
            mobile: supplier.mobile,
            whatsapp: supplier.whatsapp,
            email: supplier.email,
            matchedServices: queryDraft?.services || requirements?.selectedServices || [],
            generatedMessage: message,
          }],
          createdBy: currentActor(),
        });
        historyId = record.id;
        setIndividualQueryPreview((current) => current ? { ...current, queryId: historyId } : current);
      }

      try {
        if (channel === "WHATSAPP") {
          const phone = String(supplier.whatsapp || supplier.mobile || "").replace(/\D/g, "");
          const whatsappMessage = formatWhatsAppSourcingMessage(message);
          await prepareWhatsAppWithOrbitzHelper(phone, whatsappMessage);
        } else {
          const email = String(supplier.email || "").trim();
          const emailMessage = formatEmailSourcingMessage(message);
          const subject = "Sourcing Enquiry – Orbitz Holidays";
          const url = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailMessage)}`;
          emailWindow.location.href = url;
        }

        await appendHotelSupplierQueryCommunication(historyId, targetSupplierDocId, {
          channel, status: "OPENED", message, actedBy: currentActor(),
        });
        const refreshedHistory = await getHotelSupplierQueryHistory();
        setQueryHistoryRecords(refreshedHistory);
        setNotice(`${channel === "WHATSAPP" ? "WhatsApp" : "Email"} opened. Query saved in Query History. Mark it as Sent in Query History after sending manually.`);
      } catch (deliveryError) {
        if (emailWindow && !emailWindow.closed) emailWindow.close();
        console.error(`Unable to open individual ${channel} delivery option:`, deliveryError);
        try {
          await appendHotelSupplierQueryCommunication(historyId, targetSupplierDocId, {
            channel, status: "FAILED", message, failureReason: deliveryError?.message || "Delivery helper could not open the composer.", actedBy: currentActor(),
          });
          const refreshedHistory = await getHotelSupplierQueryHistory();
          setQueryHistoryRecords(refreshedHistory);
          setNotice(`Query saved in Query History, but ${channel === "WHATSAPP" ? "WhatsApp" : "Email"} could not be opened. Status marked FAILED. You can retry using the same query.`);
        } catch (historyError) {
          console.error("Unable to record individual query delivery failure:", historyError);
          setNotice(`Query saved in Query History (ID: ${historyId}), but delivery failed and its FAILED status could not be recorded. ${deliveryError?.message || "Please retry."}`);
        }
      }
    } catch (saveError) {
      if (emailWindow && !emailWindow.closed) emailWindow.close();
      console.error("Unable to save individual supplier query before delivery:", saveError);
      setNotice(saveError?.message || "Unable to save this query to Query History. Delivery was not attempted.");
    }
  };

  const openIndividualQueryEditor = (record, mode = "DETAILS") => {
    if (!record || !["INDIVIDUAL", "COMMON"].includes(record.queryType)) return;
    const supplier = (record.supplierSnapshots || [])[0];
    if (!supplier) { setNotice("This saved query has no supplier snapshot."); return; }
    const savedDraft = JSON.parse(JSON.stringify(record.queryDraft || {}));
    const latestGeneratedMessage = mode === "MESSAGE" && record.queryType === "COMMON"
      ? buildSupplierSourcingMessage(
          savedDraft,
          record.requirements || {},
          (supplier.matchedServices || []).map((item) => typeof item === "string" ? { key: item, accommodationTypes: [] } : item),
          supplier,
          record.composition || { accommodationBlocks: [], standaloneServices: {} },
        )
      : String(supplier.generatedMessage || "");
    const savedRequirements = JSON.parse(JSON.stringify(record.requirements || {}));
    if (record.queryType === "COMMON") {
      const composition = record.composition || {};
      const accommodationDetails = composition.accommodationDetails || {};
      const accommodationFormKeyMap = {
        hotelQuery: "hotel", homestayQuery: "homestay", resortQuery: "resort", villaQuery: "villa",
        safariCampQuery: "safariCamp", safariLodgeQuery: "safariLodge", guestHouseQuery: "guestHouse",
        servicedApartmentQuery: "servicedApartment", boutiqueStayQuery: "boutiqueStay", hostelQuery: "hostel",
        otherAccommodationQuery: "otherAccommodation",
      };
      Object.entries(accommodationFormKeyMap).forEach(([savedKey, formKey]) => {
        if (accommodationDetails[savedKey] && !savedRequirements[formKey]) {
          savedRequirements[formKey] = JSON.parse(JSON.stringify(accommodationDetails[savedKey]));
        }
      });
      savedRequirements.otherAccommodationTemplateValues = JSON.parse(JSON.stringify(composition.otherAccommodationTemplateValues || {}));
      savedRequirements.otherAccommodationTemplates = JSON.parse(JSON.stringify(composition.otherAccommodationTemplates || []));
      savedRequirements.otherAccommodationBaseDetails = JSON.parse(JSON.stringify(composition.otherAccommodationBaseDetails || {}));
      savedRequirements.accommodationBlocks = JSON.parse(JSON.stringify(composition.accommodationBlocks || []));
      const firstBlock = (composition.accommodationBlocks || [])[0];
      if (firstBlock?.serviceRequirements) {
        const serviceKeyMap = {
          "Transport / Transfers": "transport",
          "Activities / Sightseeing": "activities",
          "Other Ground Services": "otherGround",
        };
        Object.entries(serviceKeyMap).forEach(([serviceKey, formKey]) => {
          const value = firstBlock.serviceRequirements[serviceKey];
          if (value && !savedRequirements[formKey]) savedRequirements[formKey] = JSON.parse(JSON.stringify(value));
        });
      }
      const standalone = composition.standaloneServices || {};
      if (standalone["Transport / Transfers"] && !savedRequirements.transport) savedRequirements.transport = JSON.parse(JSON.stringify(standalone["Transport / Transfers"]));
      if (standalone["Activities / Sightseeing"] && !savedRequirements.activities) savedRequirements.activities = JSON.parse(JSON.stringify(standalone["Activities / Sightseeing"]));
      if (standalone["Other Ground Services"] && !savedRequirements.otherGround) savedRequirements.otherGround = JSON.parse(JSON.stringify(standalone["Other Ground Services"]));
      savedRequirements.accommodationTypes = JSON.parse(JSON.stringify(savedRequirements.accommodationTypes || savedDraft.accommodationTypes || []));
      savedRequirements.selectedServices = JSON.parse(JSON.stringify(savedRequirements.selectedServices || savedDraft.services || []));
    }
    setIndividualQueryEditor({
      queryId: record.id,
      queryDraft: savedDraft,
      requirements: savedRequirements,
      structuredKeys: {
        queryDraft: Object.entries(record.queryDraft || {}).filter(([, value]) => value !== null && typeof value === "object").map(([key]) => key),
        requirements: Object.entries(record.requirements || {}).filter(([, value]) => value !== null && typeof value === "object").map(([key]) => key),
      },
      generatedMessage: String(latestGeneratedMessage || supplier.generatedMessage || ""),
      supplierDocId: supplier.supplierDocId,
      supplierSnapshots: record.supplierSnapshots || [],
      editHistory: Array.isArray(record.editHistory) ? record.editHistory : [],
      createdAt: record.createdAt,
    });
    setIndividualQueryEditorMode(mode);
    setIndividualQueryEditorError("");
  };

  const updateIndividualEditorField = (section, key, rawValue, isStructured = false) => {
    setIndividualQueryEditor((current) => ({
      ...current,
      [section]: {
        ...(current?.[section] || {}),
        [key]: isStructured ? rawValue : rawValue,
      },
    }));
  };

  const saveIndividualQueryEditor = async () => {
    if (!individualQueryEditor) return;
    setIndividualQueryEditorSaving(true);
    setIndividualQueryEditorError("");
    try {
      const record = queryHistoryRecords.find((item) => item.id === individualQueryEditor.queryId);
      if (!record || !["INDIVIDUAL", "COMMON"].includes(record.queryType)) throw new Error("The saved supplier query could not be found.");
      const actor = currentActor();
      const now = new Date().toISOString();
      const targetSupplierIndex = Math.max(0, (record.supplierSnapshots || []).findIndex((supplier) =>
        individualQueryEditor.supplierDocId && supplier.supplierDocId === individualQueryEditor.supplierDocId
      ));
      const before = {
        queryDraft: record.queryDraft || {},
        requirements: record.requirements || {},
        ...(record.queryType === "COMMON" ? { composition: record.composition || {} } : {}),
        generatedMessage: String((record.supplierSnapshots || [])[targetSupplierIndex]?.generatedMessage || (record.supplierSnapshots || [])[0]?.generatedMessage || record.generatedMessage || ""),
        supplierMessage: String((record.supplierSnapshots || [])[targetSupplierIndex]?.generatedMessage || (record.supplierSnapshots || [])[0]?.generatedMessage || record.generatedMessage || ""),
      };
      const restoreStructuredValues = (edited, original) => Object.fromEntries(Object.entries(edited || {}).map(([key, value]) => {
        const originalValue = original?.[key];
        if (originalValue !== null && typeof originalValue === "object" && typeof value === "string") {
          try { return [key, JSON.parse(value)]; }
          catch { throw new Error(`Please correct the JSON format in “${key}” before saving.`); }
        }
        return [key, value];
      }));
      const nextQueryDraft = restoreStructuredValues(individualQueryEditor.queryDraft, record.queryDraft || {});
      const nextRequirements = restoreStructuredValues(individualQueryEditor.requirements, record.requirements || {});
      const selectedServices = Array.isArray(nextRequirements.selectedServices)
        ? nextRequirements.selectedServices
        : (Array.isArray(nextQueryDraft.services) ? nextQueryDraft.services : []);
      const firstSupplier = (record.supplierSnapshots || [])[targetSupplierIndex] || (record.supplierSnapshots || [])[0] || {};
      const editedFormData = {
        hotel: nextRequirements.hotel || {},
        homestay: nextRequirements.homestay || {},
        resort: nextRequirements.resort || {},
        villa: nextRequirements.villa || {},
        safariCamp: nextRequirements.safariCamp || {},
        safariLodge: nextRequirements.safariLodge || {},
        guestHouse: nextRequirements.guestHouse || {},
        servicedApartment: nextRequirements.servicedApartment || {},
        boutiqueStay: nextRequirements.boutiqueStay || {},
        hostel: nextRequirements.hostel || {},
        otherAccommodation: nextRequirements.otherAccommodation || {},
        otherAccommodationTemplateValues: nextRequirements.otherAccommodationTemplateValues || {},
        otherAccommodationTemplates: nextRequirements.otherAccommodationTemplates || [],
        transport: nextRequirements.transport || {},
        activities: nextRequirements.activities || {},
        otherGround: nextRequirements.otherGround || {},
      };
      const nextComposition = record.queryType === "COMMON" && individualQueryEditorMode === "DETAILS"
        ? {
            ...(record.composition || {}),
            accommodationDetails: {
              ...(record.composition?.accommodationDetails || {}),
              hotelQuery: nextRequirements.hotel || record.composition?.accommodationDetails?.hotelQuery || {},
              homestayQuery: nextRequirements.homestay || record.composition?.accommodationDetails?.homestayQuery || {},
              resortQuery: nextRequirements.resort || record.composition?.accommodationDetails?.resortQuery || {},
              villaQuery: nextRequirements.villa || record.composition?.accommodationDetails?.villaQuery || {},
              safariCampQuery: nextRequirements.safariCamp || record.composition?.accommodationDetails?.safariCampQuery || {},
              safariLodgeQuery: nextRequirements.safariLodge || record.composition?.accommodationDetails?.safariLodgeQuery || {},
              guestHouseQuery: nextRequirements.guestHouse || record.composition?.accommodationDetails?.guestHouseQuery || {},
              servicedApartmentQuery: nextRequirements.servicedApartment || record.composition?.accommodationDetails?.servicedApartmentQuery || {},
              boutiqueStayQuery: nextRequirements.boutiqueStay || record.composition?.accommodationDetails?.boutiqueStayQuery || {},
              hostelQuery: nextRequirements.hostel || record.composition?.accommodationDetails?.hostelQuery || {},
              otherAccommodationQuery: nextRequirements.otherAccommodation || record.composition?.accommodationDetails?.otherAccommodationQuery || {},
            },
            otherAccommodationTemplateValues: nextRequirements.otherAccommodationTemplateValues || record.composition?.otherAccommodationTemplateValues || {},
            standaloneServices: {
              ...(record.composition?.standaloneServices || {}),
              ...(nextRequirements.transport ? { "Transport / Transfers": nextRequirements.transport } : {}),
              ...(nextRequirements.activities ? { "Activities / Sightseeing": nextRequirements.activities } : {}),
              ...(nextRequirements.otherGround ? { "Other Ground Services": nextRequirements.otherGround } : {}),
            },
            accommodationBlocks: (Array.isArray(nextRequirements.accommodationBlocks) ? nextRequirements.accommodationBlocks : (record.composition?.accommodationBlocks || [])).map((block) => ({ ...block })),
          }
        : record.composition;
      const regeneratedMessage = individualQueryEditorMode === "DETAILS"
        ? (record.queryType === "COMMON"
            ? buildSupplierSourcingMessage(
                { ...nextQueryDraft, services: selectedServices },
                { ...nextRequirements, accommodationTypes: nextRequirements.accommodationTypes || nextQueryDraft.accommodationTypes || [] },
                (firstSupplier.matchedServices || []).map((item) => typeof item === "string" ? { key: item, accommodationTypes: [] } : item),
                firstSupplier,
                nextComposition || record.composition || { accommodationBlocks: [], standaloneServices: {} },
              )
            : formatIndividualQueryMessage(firstSupplier, { ...nextQueryDraft, customerDestinations: Array.isArray(nextQueryDraft.destinations) ? nextQueryDraft.destinations : (nextQueryDraft.city ? [nextQueryDraft.city] : []) }, selectedServices, editedFormData))
        : individualQueryEditor.generatedMessage;
      const revisedMessage = String(individualQueryEditorMode === "MESSAGE"
        ? individualQueryEditor.generatedMessage
        : regeneratedMessage || "");
      const nextSuppliers = (record.supplierSnapshots || []).map((supplier, index) => index === targetSupplierIndex
        ? { ...supplier, ...(individualQueryEditorMode === "DETAILS" && record.queryType !== "COMMON" ? { matchedServices: selectedServices } : {}), generatedMessage: revisedMessage }
        : supplier);
      const after = {
        queryDraft: nextQueryDraft,
        requirements: nextRequirements,
        ...(record.queryType === "COMMON" ? { composition: nextComposition || record.composition || {} } : {}),
        generatedMessage: revisedMessage,
        supplierMessage: revisedMessage,
        revisedMessage,
        originalMessage: String((record.supplierSnapshots || [])[targetSupplierIndex]?.generatedMessage || (record.supplierSnapshots || [])[0]?.generatedMessage || record.generatedMessage || ""),
      };
      const editEntry = {
        editedAt: now,
        editedBy: actor,
        editType: individualQueryEditorMode,
        before,
        after,
      };
      const editHistory = [...(Array.isArray(record.editHistory) ? record.editHistory : []), editEntry];
      const updates = {
        ...(individualQueryEditorMode === "DETAILS" ? { queryDraft: nextQueryDraft, requirements: nextRequirements, supplierSnapshots: nextSuppliers, ...(nextComposition ? { composition: nextComposition } : {}) } : {}),
        ...(individualQueryEditorMode === "MESSAGE" ? {
          supplierSnapshots: nextSuppliers,
          generatedMessage: revisedMessage,
        } : {}),
        editHistory,
        updatedBy: actor,
      };
      await updateHotelSupplierQueryHistory(record.id, updates);
      const refreshed = await getHotelSupplierQueryHistory();
      setQueryHistoryRecords(Array.isArray(refreshed) ? refreshed : []);
      setIndividualQueryEditor(null);
      setNotice(individualQueryEditorMode === "DETAILS" ? `${record.queryType === "COMMON" ? "Common" : "Individual"} Query details updated. Supplier identity and communication history were preserved.` : `${record.queryType === "COMMON" ? "Common" : "Individual"} Query message updated. Existing communication history was preserved.`);
    } catch (saveError) {
      console.error("Unable to update Individual Query:", saveError);
      setIndividualQueryEditorError(saveError?.message || "Unable to save changes. Please review the fields and try again.");
    } finally {
      setIndividualQueryEditorSaving(false);
    }
  };

  const openQueryHistory = async () => {
    setDirectoryMoreOpen(false);
    setQueryHistoryOpen(true);
    setQueryHistoryLoading(true);
    try {
      const records = await getHotelSupplierQueryHistory();
      setQueryHistoryRecords(Array.isArray(records) ? records : []);
    } catch (historyError) {
      console.error("Unable to load supplier query history:", historyError);
      setNotice("Unable to load Query History. Please check Firestore access and try again.");
    } finally {
      setQueryHistoryLoading(false);
    }
  };

  const SupplierActionIcon = ({ name, size = 16 }) => {
    const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" };
    const paths = {
      plus: <><path {...common} d="M12 5v14M5 12h14" /></>,
      generalQuery: <><path {...common} d="M10.8 18.2a7.2 7.2 0 1 1 5.1-2.1"/><path {...common} d="m16.2 16.2 4.3 4.3M9 9h6M9 12h4"/></>,
      layers: <><path {...common} d="m12 3 9 5-9 5-9-5 9-5Z"/><path {...common} d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>,
      edit: <><path {...common} d="m4 16.5-.8 4.3 4.3-.8L19 8.5 15.5 5 4 16.5Z"/><path {...common} d="m13.8 6.7 3.5 3.5"/></>,
      power: <><path {...common} d="M12 2v10"/><path {...common} d="M6.2 5.8a8 8 0 1 0 11.6 0"/></>,
      trash: <><path {...common} d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3"/></>,
      back: <><path {...common} d="M19 12H5m7-7-7 7 7 7"/></>,
      pin: <><path {...common} d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle {...common} cx="12" cy="10" r="2.5"/></>,
      user: <><circle {...common} cx="12" cy="8" r="4"/><path {...common} d="M4 21a8 8 0 0 1 16 0"/></>,
      phone: <><path {...common} d="M7 3h3l2 5-2 2a15 15 0 0 0 4 4l2-2 5 2v3c0 1.1-.9 2-2 2C10 19 5 14 5 5c0-1.1.9-2 2-2Z"/></>,
      whatsapp: <><path {...common} d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.5Z"/><path {...common} d="M9 8.5c.5 2.5 2 4 4.5 5l1.2-1.2 2 1c-.3 1.5-1.4 2.2-2.8 2-3.5-.7-6.5-3.7-7.2-7.2-.2-1.4.5-2.5 2-2.8l1 2L9 8.5Z"/></>,
      mail: <><rect {...common} x="3" y="5" width="18" height="14" rx="2"/><path {...common} d="m4 7 8 6 8-6"/></>,
      globe: <><circle {...common} cx="12" cy="12" r="9"/><path {...common} d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></>,
      building: <><path {...common} d="M4 21V4h16v17M8 8h2m4 0h2M8 12h2m4 0h2M8 16h2m4 0h2M2 21h20"/></>,
      layers: <><path {...common} d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/></>,
      market: <><path {...common} d="M4 7h16M6 7l1-4h10l1 4M5 7v14h14V7M9 11h6"/></>,
      status: <><circle {...common} cx="12" cy="12" r="9"/><path {...common} d="m8 12 2.5 2.5L16 9"/></>,
      eye: <><path {...common} d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"/><circle {...common} cx="12" cy="12" r="2.6"/></>
    };
    return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{display:"block",flex:"0 0 auto"}}>{paths[name] || paths.plus}</svg>;
  };

  return (
    <div className="orbitz-supplier-page" style={{ ...styles.page, width:"100%", maxWidth:"none", minWidth:0, boxSizing:"border-box" }}>
      <style>{`
        .orbitz-supplier-page { width:100%; max-width:none; min-width:0; box-sizing:border-box; }
        .orbitz-supplier-page > .orbitz-glass-surface { display:block; width:100%; }

        .orbitz-supplier-editorial-action {
          appearance:none; display:inline-flex; align-items:center; justify-content:center; gap:7px;
          padding:7px 3px; border:0; border-radius:0; background:transparent;
          box-shadow:none; font:inherit; font-size:12px; font-weight:850; letter-spacing:.01em;
          text-decoration:none; text-underline-offset:5px; text-decoration-thickness:1.5px;
          cursor:pointer; transition:color .16s ease, text-decoration-color .16s ease;
          white-space:nowrap;
        }
        .orbitz-supplier-editorial-action:hover,
        .orbitz-supplier-editorial-action:focus-visible { text-decoration:underline; }
        .orbitz-supplier-editorial-action:focus-visible { outline:2px solid currentColor; outline-offset:4px; }
        .orbitz-supplier-editorial-action:disabled { opacity:.48; cursor:not-allowed; text-decoration:none; }
        .orbitz-supplier-nav { color:#2455A4; }
        .orbitz-supplier-primary-action { color:#087F8C; }
        .orbitz-supplier-edit-action { color:#7652B5; }
        .orbitz-supplier-danger-action { color:#B93848; }
        .orbitz-supplier-secondary-action { color:#526579; }
        .orbitz-supplier-action-divider { width:1px; height:22px; flex:0 0 1px; background:rgba(71,91,112,.34); }
        .orbitz-supplier-action-group { display:inline-flex; align-items:center; gap:13px; flex-wrap:wrap; }
        /* Orbitz glass surface baseline: use for grouped actions, never as individual action capsules. */
        /* Generic glass overlay: block-level and width-preserving; never overrides host panel borders. */
        .orbitz-glass-surface {
          display:block; width:100%; max-width:none; min-width:0; box-sizing:border-box;
          background:linear-gradient(135deg,rgba(255,255,255,.12),rgba(219,239,250,.055));
          -webkit-backdrop-filter:blur(20px) saturate(160%); backdrop-filter:blur(20px) saturate(160%);
          box-shadow:inset 0 1px 0 rgba(255,255,255,.22);
        }
        /* Action-group glass has its own compact container and does not affect panel sizing. */
        .orbitz-glass-action-surface {
          display:inline-flex; align-items:center; gap:13px; flex-wrap:wrap;
          padding:7px 13px; border:1px solid rgba(255,255,255,.46); border-radius:12px;
          background:linear-gradient(135deg,rgba(255,255,255,.18),rgba(219,239,250,.075));
          -webkit-backdrop-filter:blur(20px) saturate(160%); backdrop-filter:blur(20px) saturate(160%);
          box-shadow:0 5px 18px rgba(20,55,85,.055), inset 0 1px 0 rgba(255,255,255,.34);
        }
        .orbitz-supplier-more-action { color:#C2186A; font-weight:950; letter-spacing:.045em; text-shadow:0 1px 0 rgba(255,255,255,.72); }
        .orbitz-supplier-directory-actions {
          margin:0 24px 0 12px; flex:0 1 auto; max-width:calc(100% - 42px);
          padding:7px 15px; border:1px solid rgba(255,255,255,.24);
          background:linear-gradient(115deg,rgba(255,255,255,.085),rgba(216,237,250,.025));
          box-shadow:0 3px 12px rgba(20,55,85,.025),inset 0 1px 0 rgba(255,255,255,.18);
        }
        .orbitz-supplier-directory-actions .orbitz-supplier-action-divider {
          background:rgba(30,67,101,.34); box-shadow:1px 0 rgba(255,255,255,.42);
        }
        .orbitz-supplier-directory-actions .orbitz-supplier-primary-action {
          color:#5636B5; font-size:12px; font-weight:950; letter-spacing:.035em;
          text-shadow:0 1px 0 rgba(255,255,255,.92),0 0 7px rgba(255,255,255,.36);
        }
        .orbitz-supplier-directory-actions .orbitz-supplier-add-action {
          color:#C62828; font-size:12px; font-weight:1000; letter-spacing:.045em;
          text-shadow:0 1px 0 rgba(255,255,255,.96),0 0 8px rgba(255,255,255,.48);
        }
        .orbitz-supplier-directory-actions .orbitz-supplier-more-action {
          color:#C2186A; font-size:12px; font-weight:1000; letter-spacing:.055em;
          text-shadow:0 1px 0 rgba(255,255,255,.96),0 0 8px rgba(255,255,255,.48);
        }
        .orbitz-supplier-directory-actions button { transition:color .16s ease,text-shadow .16s ease,transform .16s ease; }
        .orbitz-supplier-directory-actions button:hover {
          filter:brightness(.82); transform:translateY(-1px);
        }
        .orbitz-supplier-details-action-row {
          position:relative; z-index:2; display:flex; align-items:center; justify-content:center;
          width:100%; min-width:0; max-width:100%; box-sizing:border-box;
          margin:2px 0 0; padding:18px 14px;
          border-top:1px solid rgba(148,163,184,.30);
          border-radius:0 0 9px 9px;
          background:linear-gradient(110deg,rgba(211,227,250,.58),rgba(231,240,253,.46));
        }
        .orbitz-supplier-details-action-surface {
          display:inline-flex; align-items:center; justify-content:center; gap:22px; flex-wrap:nowrap;
          flex:0 1 auto; width:max-content; min-width:0; max-width:100%; box-sizing:border-box;
          padding:12px 22px; margin:0; border-radius:18px;
          border:1px solid rgba(255,255,255,.88);
          background:linear-gradient(115deg,rgba(255,255,255,.62),rgba(232,241,255,.48));
          -webkit-backdrop-filter:blur(18px) saturate(155%); backdrop-filter:blur(18px) saturate(155%);
          box-shadow:0 5px 15px rgba(37,67,105,.13),inset 0 1px 0 rgba(255,255,255,.92);
          position:relative; align-self:center;
        }
        .orbitz-supplier-identity-meta-actions > div:first-child { min-width:0; width:100%; }
        .orbitz-supplier-details-action-surface .orbitz-supplier-action-divider { background:rgba(35,67,99,.32); }
        .orbitz-supplier-details-action-surface .orbitz-supplier-edit-action { color:#6940B5; }
        .orbitz-supplier-details-action-surface .orbitz-supplier-secondary-action { color:#34536F; }
        .orbitz-supplier-details-action-surface .orbitz-supplier-danger-action { color:#B42332; }
        .orbitz-supplier-detail-header-actions { flex-wrap:wrap; }
        .orbitz-supplier-detail-header-actions .orbitz-supplier-edit-action { color:#6940B5; }
        .orbitz-supplier-detail-header-actions .orbitz-supplier-nav { color:#174A91; }
        @media (max-width:760px) {
          .orbitz-supplier-detail-header-actions { width:100%; justify-content:flex-end !important; gap:7px !important; }
          .orbitz-supplier-detail-header-actions .orbitz-glass-action-surface { padding:7px 9px !important; font-size:10px !important; }
        }
        @media (max-width:430px) {
          .orbitz-supplier-detail-header-actions { justify-content:flex-start !important; }
        }
        .orbitz-supplier-more-menu {
          position:relative;z-index:9999;
          min-width:190px; padding:6px; border:1px solid rgba(166,194,213,.8); border-radius:12px;
          background:rgba(250,253,255,.90); -webkit-backdrop-filter:blur(18px) saturate(155%); backdrop-filter:blur(18px) saturate(155%);
          box-shadow:0 14px 34px rgba(20,45,70,.20);
        }
        .orbitz-supplier-action-icon { width:15px; height:15px; display:block; flex:0 0 15px; }
        @media (prefers-reduced-motion: reduce) { .orbitz-supplier-editorial-action { transition:none; } }

                        .orbitz-supplier-management-network {
          position:absolute;z-index:0;right:0;top:0;bottom:0;width:63%;
          display:block;box-sizing:border-box;overflow:hidden;border-radius:0 12px 12px 0;pointer-events:none;
          background-image:url("/supplier-management-network-banner.png");
          background-repeat:no-repeat;background-position:center center;background-size:100% 100%;
          -webkit-mask-image:linear-gradient(to right,transparent 0%,rgba(0,0,0,.10) 12%,#000 30%);
          mask-image:linear-gradient(to right,transparent 0%,rgba(0,0,0,.10) 12%,#000 30%);
        }
        @media (max-width:900px) {
          .orbitz-supplier-management-network {width:58%;background-position:center center;}
        }
        @media (max-width:680px) {.orbitz-supplier-management-network {display:none;}}
        @media (max-width:680px) {
          .orbitz-supplier-management-header-copy {max-width:100%!important;flex-basis:100%!important;}
        }

      `}</style>
      <div style={{ ...styles.panel, position:"relative", overflow:"visible", zIndex:0, background:"#FFFFFF", borderLeft: "4px solid #7656C9", padding: "14px 18px", marginBottom: 9 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
          <div className="orbitz-supplier-management-header-copy" style={{ display: "flex", alignItems: "center", gap: 18, minWidth: 0, flex: "0 1 56%", maxWidth:"56%", position:"relative", zIndex:2 }}>
            <div style={{ width: 66, height: 66, minWidth: 66, borderRadius: 17, overflow: "hidden", border: "1px solid #d8d0ff", boxShadow: "0 5px 12px rgba(58,43,132,.18)", background: "#eeeaff" }}>
              <img
                src="https://images.unsplash.com/photo-1566073771259-6a8506099945?w=240&h=240&fit=crop&crop=center&auto=format&q=85"
                alt=""
                aria-hidden="true"
                loading="eager"
                style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
            <div style={{ width: 2, height: 58, background: "#B8B2D8", flex: "0 0 2px" }} />
            <div style={{ minWidth: 0 }}>
              <h2 style={{ ...styles.heading, margin: 0, textAlign: "left", color: "#173B70", fontSize: 20, fontWeight: 950, letterSpacing: ".35px" }}>HOTEL SUPPLIER MANAGEMENT</h2>
              <p style={{ ...styles.muted, margin: "6px 0 0", textAlign: "left", fontSize: 13 }}>Register suppliers, maintain supplier details and connect them with properties in Hotel Master.</p>
            </div>
          </div>
          {view === "details" && selected ? (
            <div className="orbitz-supplier-detail-header-actions" style={{display:"flex",alignItems:"center",justifyContent:"flex-end",gap:10,flex:"0 0 auto",position:"relative",zIndex:120,marginLeft:"auto"}}>
              <button type="button" className="orbitz-supplier-editorial-action orbitz-supplier-edit-action orbitz-glass-action-surface" style={{padding:"9px 13px",background:"rgba(255,255,255,.22)"}} onClick={() => openEdit(selected)}>
                <SupplierActionIcon name="edit" size={16}/> EDIT SUPPLIER
              </button>
              <span className="orbitz-supplier-action-divider" aria-hidden="true" style={{height:25,background:"rgba(35,67,99,.30)"}}/>
              <button type="button" className="orbitz-supplier-editorial-action orbitz-supplier-nav orbitz-glass-action-surface" style={{padding:"9px 13px",background:"rgba(255,255,255,.22)"}} onClick={() => { setDirectoryMoreOpen(false); setView("directory"); setError(""); }}>
                <svg className="orbitz-supplier-action-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5M8.5 12H21" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/></svg>
                BACK TO DIRECTORY
              </button>
              <div style={{position:"relative",flex:"0 0 auto"}}>
                <button type="button" className="orbitz-supplier-editorial-action orbitz-supplier-more-action orbitz-glass-action-surface" style={{width:42,height:42,padding:0,justifyContent:"center",borderRadius:12,background:"rgba(255,255,255,.28)"}} aria-label="More supplier actions" aria-haspopup="menu" aria-expanded={directoryMoreOpen} onClick={() => setDirectoryMoreOpen((value)=>!value)}>
                  <span aria-hidden="true" style={{fontSize:23,lineHeight:1,fontWeight:900}}>⋮</span>
                </button>
                {directoryMoreOpen && <div className="orbitz-supplier-more-menu" role="menu" style={{position:"absolute",right:0,top:"calc(100% + 8px)",zIndex:9999,minWidth:205}}>
                  <button type="button" role="menuitem" className="orbitz-supplier-editorial-action orbitz-supplier-secondary-action" style={{display:"flex",alignItems:"center",gap:9,width:"100%",justifyContent:"flex-start",padding:"10px 11px"}} onClick={()=>{setDirectoryMoreOpen(false);toggleStatus(selected);}}>
                    <SupplierActionIcon name="power" size={16}/>{selected.isActive===false?"ACTIVATE":"DEACTIVATE"}
                  </button>
                  {isAdmin && <button type="button" role="menuitem" className="orbitz-supplier-editorial-action orbitz-supplier-danger-action" style={{display:"flex",alignItems:"center",gap:9,width:"100%",justifyContent:"flex-start",padding:"10px 11px"}} onClick={()=>{setDirectoryMoreOpen(false);permanentlyDelete(selected);}}>
                    <SupplierActionIcon name="trash" size={16}/>PERMANENT DELETE
                  </button>}
                </div>}
              </div>
            </div>
          ) : view !== "directory" && view !== "form" ? <button type="button" className="orbitz-supplier-editorial-action orbitz-supplier-nav orbitz-glass-action-surface" style={{alignSelf:"flex-end", marginBottom:9, marginTop:"auto", padding:"8px 13px", background:"rgba(255,255,255,.16)"}} onClick={() => { setView("directory"); setError(""); }}>
            <svg className="orbitz-supplier-action-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5M8.5 12H21" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/></svg>
            BACK TO DIRECTORY
          </button> : null}

          {(view === "directory" || view === "form") && <div className="orbitz-supplier-management-network" aria-hidden="true" />}
        </div>
      </div>

      {error && <div role="alert" style={{ ...styles.panel, ...errorMessageStyle, padding: "11px 14px", marginBottom: 12 }}>{error}</div>}
      {notice && <div role="status" aria-live="polite" style={{
        position: "fixed", top: 18, left: "50%", transform: "translateX(-50%)",
        zIndex: 9999, maxWidth: "min(560px, calc(100vw - 32px))", boxSizing: "border-box",
        padding: "12px 20px", borderRadius: 10, background: "#ECFDF5", color: "#047857",
        border: "1px solid #86EFAC", boxShadow: "0 12px 32px rgba(15,45,75,.18)",
        fontSize: 13, fontWeight: 800, textAlign: "center",
      }}>{notice}</div>}

      {view === "directory" && <>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 10, marginBottom: 9 }}>
          {[
            { label: "TOTAL SUPPLIERS", value: suppliers.length, color: "#174A91", icon: "▦", background: "linear-gradient(180deg,#DCEBFF 0%,#F5F9FF 58%,#FFFFFF 100%)", border: "#D8E6F8" },
            { label: "ACTIVE", value: activeCount, color: "#16804A", icon: "✓", background: "linear-gradient(180deg,#DDF7EA 0%,#F3FCF7 58%,#FFFFFF 100%)", border: "#D8EFE2" },
            { label: "INACTIVE", value: inactiveCount, color: "#C26713", icon: "Ⅱ", background: "linear-gradient(180deg,#FFEBD6 0%,#FFF8F0 58%,#FFFFFF 100%)", border: "#F4E2CF" },
          ].map((card) => <div key={card.label} style={{ minHeight: 76, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 16, padding: "9px 18px", border: `1px solid ${card.border}`, borderRadius: 13, background: card.background, boxShadow: "0 1px 2px rgba(15,45,75,.05)" }}>
            <div style={{ width: 48, minWidth: 48, height: 42, display: "grid", placeItems: "center", borderRight: `1px solid ${card.color}33`, paddingRight: 12, color: card.color, fontSize: 29, fontWeight: 800 }}>{card.icon}</div>
            <div><div style={{ color: "#536783", fontSize: 11, fontWeight: 900, letterSpacing: ".3px" }}>{card.label}</div><div style={{ color: card.color, fontSize: 27, lineHeight: 1.05, fontWeight: 900, marginTop: 3 }}>{card.value}</div></div>
          </div>)}
        </div>
        <div style={{ ...styles.panel, padding: "9px 11px", marginBottom: 9 }}>
          <style>{`
            @media (max-width: 900px) {
              .orbitz-supplier-filter-row-one { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
              .orbitz-supplier-filter-row-one input { grid-column: 1 / -1; }
              .orbitz-supplier-filter-row-two { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
            }
            @media (max-width: 520px) {
              .orbitz-supplier-filter-row-one,
              .orbitz-supplier-filter-row-two { grid-template-columns: minmax(0, 1fr) !important; }
              .orbitz-supplier-filter-row-one input { grid-column: auto; }
            }
          `}</style>
          <div className="orbitz-supplier-filter-row-one" style={{ display: "grid", gridTemplateColumns: "minmax(280px,2fr) minmax(180px,1fr) minmax(150px,1fr)", gap: 9, alignItems: "center", marginBottom: 8 }}>
            <input
              style={{ ...styles.input, height: 40 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="⌕  Search company, Supplier ID, contact, mobile, email or location..."
            />
            <OrbitzSelect style={{ ...styles.input, height: 40 }} value={supplierTypeFilter} onChange={(e) => setSupplierTypeFilter(e.target.value)}>
              <option value="all">Supplier Type (All)</option>
              {supplierTypes.map((type) => <option key={type} value={type}>{type}</option>)}
            </OrbitzSelect>
            <OrbitzSelect style={{ ...styles.input, height: 40 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </OrbitzSelect>
          </div>

          <div className="orbitz-supplier-filter-row-two" style={{ display: "grid", gridTemplateColumns: marketFilter === "Domestic" ? "repeat(3,minmax(130px,1fr)) minmax(104px,auto)" : "repeat(4,minmax(130px,1fr)) minmax(104px,auto)", gap: 9, alignItems: "center" }}>
            <OrbitzSelect style={{ ...styles.input, height: 40 }} value={marketFilter} onChange={(e) => {
              const next = e.target.value;
              setMarketFilter(next);
              setCountryFilter("all");
              setStateFilter("all");
              setCityFilter("all");
            }}>
              <option value="all">All Markets</option>
              <option value="Domestic">Domestic</option>
              <option value="International">International</option>
            </OrbitzSelect>

            {marketFilter !== "Domestic" ? (
              <OrbitzSelect style={{ ...styles.input, height: 40 }} value={countryFilter} onChange={(e) => {
                setCountryFilter(e.target.value);
                setStateFilter("all");
                setCityFilter("all");
              }}>
                <option value="all">All Countries</option>
                {countryOptions.map((country) => <option key={country} value={country}>{country}</option>)}
              </OrbitzSelect>
            ) : null}

            <OrbitzSelect style={{ ...styles.input, height: 40 }} value={stateFilter} onChange={(e) => {
              setStateFilter(e.target.value);
              setCityFilter("all");
            }}>
              <option value="all">All States</option>
              {stateOptions.map((state) => <option key={state} value={state}>{state}</option>)}
            </OrbitzSelect>

            <OrbitzSelect style={{ ...styles.input, height: 40 }} value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
              <option value="all">All Cities</option>
              {cityOptions.map((city) => <option key={city} value={city}>{city}</option>)}
            </OrbitzSelect>

            <button
              style={{ ...styles.secondary, height: 40, whiteSpace: "nowrap", color: "#174A91", borderColor: "#9DB8DC", fontWeight: 800 }}
              onClick={resetDirectoryFilters}
            >
              ↻ Refresh
            </button>
          </div>
        </div>
        <div className="orbitz-supplier-directory-card" style={{ ...styles.panel, padding: 16, marginBottom: 0, border: "1px solid #DCEAF0", borderLeft: "4px solid #0799AD", borderRadius: 16, boxShadow: "0 4px 14px rgba(28, 75, 101, .055)" }}>
          <style>{`
            .orbitz-supplier-directory-card {
              position:relative;overflow:visible;isolation:isolate;
              background:linear-gradient(145deg,#FFFFFF 0%,#F8FCFE 58%,#F2F9FC 100%);
              border:1px solid #DCEAF0;border-left:4px solid #0799AD;
              border-radius:16px;
              box-shadow:0 4px 14px rgba(28,75,101,.055);
            }
            .orbitz-supplier-directory-top {
              position:relative;isolation:isolate;z-index:20;display:flex;justify-content:space-between;align-items:center;
              gap:16px;margin-bottom:16px;min-height:88px;overflow:visible;box-sizing:border-box;
              padding:10px 16px;border:0;border-radius:13px;
              background:
                radial-gradient(ellipse at 79% 18%,rgba(125,235,242,.34) 0%,rgba(125,235,242,0) 37%),
                linear-gradient(100deg,#FFFFFF 0%,#FFFFFF 39%,#F2FCFD 56%,#D9F8FA 78%,#C5F4F4 100%);
              box-shadow:inset 0 1px 0 rgba(255,255,255,.96),inset 0 -1px 0 rgba(12,153,170,.10);
            }
             .orbitz-supplier-directory-top:before {
              content:"";position:absolute;z-index:-1;left:38%;right:-2%;bottom:-2px;height:45%;
              background:
                radial-gradient(ellipse at 80% 100%,rgba(27,203,207,.22),transparent 58%),
                linear-gradient(174deg,transparent 0 32%,rgba(70,218,220,.13) 33% 47%,transparent 48%),
                linear-gradient(168deg,transparent 0 54%,rgba(35,195,205,.18) 55% 72%,transparent 73%);
              pointer-events:none;
            }
            .orbitz-supplier-directory-top:after {
              content:"";position:absolute;z-index:-1;left:42%;right:0;bottom:0;height:15px;
              background:linear-gradient(90deg,rgba(255,255,255,0),rgba(62,218,221,.26) 42%,rgba(7,174,193,.52) 100%);
              clip-path:polygon(0 65%,22% 38%,45% 60%,67% 25%,83% 46%,100% 0,100% 100%,0 100%);
              pointer-events:none;
            }
            .orbitz-supplier-directory-title { margin:0; color:#102F55; font-size:15px; font-weight:950; letter-spacing:.55px; }
            .orbitz-supplier-directory-top > :not(style) { position:relative; z-index:1; }
            .orbitz-supplier-count { display:inline-flex; align-items:center; gap:7px; border:1px solid #B9E2EE; border-radius:999px; padding:7px 12px; color:#087C8C; background:#E8F8FC; font-size:11px; font-weight:800; white-space:nowrap; }
            .orbitz-supplier-directory-actions {
              display:flex;align-items:center;justify-content:flex-end;gap:12px;
              flex:0 0 auto;max-width:none;margin:0;padding:0;border:0;border-radius:0;
              background:transparent;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;
            }
            .orbitz-supplier-directory-actions .orbitz-supplier-action-divider {
              width:1px;height:22px;flex:0 0 1px;background:rgba(35,76,112,.34);
              box-shadow:1px 0 rgba(255,255,255,.7);
            }
            .orbitz-supplier-directory-actions .orbitz-supplier-editorial-action {
              display:inline-flex;align-items:center;gap:6px;padding:7px 2px;
              border:0;background:transparent;border-radius:0;box-shadow:none;
              text-decoration:none;text-underline-offset:5px;text-decoration-thickness:2px;
              transition:color .16s ease,transform .16s ease;
            }
            .orbitz-supplier-directory-actions .orbitz-supplier-add-action {color:#C62828!important;text-shadow:0 1px 0 rgba(255,255,255,.92)!important;}
            .orbitz-supplier-directory-actions .orbitz-supplier-general-action {color:#5636B5!important;text-shadow:0 1px 0 rgba(255,255,255,.92)!important;}
            .orbitz-supplier-directory-actions .orbitz-supplier-more-action {color:#C2186A!important;text-shadow:0 1px 0 rgba(255,255,255,.92)!important;}
            .orbitz-supplier-directory-actions .orbitz-supplier-add-action:hover,
            .orbitz-supplier-directory-actions .orbitz-supplier-add-action:focus-visible {text-decoration:underline;text-decoration-color:#C62828;transform:translateY(-1px);}
            .orbitz-supplier-directory-actions .orbitz-supplier-general-action:hover,
            .orbitz-supplier-directory-actions .orbitz-supplier-general-action:focus-visible {text-decoration:underline;text-decoration-color:#5636B5;transform:translateY(-1px);}
            .orbitz-supplier-directory-actions .orbitz-supplier-more-action:hover,
            .orbitz-supplier-directory-actions .orbitz-supplier-more-action:focus-visible {text-decoration:underline;text-decoration-color:#C2186A;transform:translateY(-1px);}
            @media (max-width:1100px) {
              .orbitz-supplier-directory-top {min-height:82px;}
            }
            @media (max-width:760px) {
              .orbitz-supplier-directory-top {align-items:flex-start;flex-direction:column;min-height:0;padding:12px 0;}
              .orbitz-supplier-directory-actions {width:100%;justify-content:flex-start;flex-wrap:wrap;padding-left:84px;}
            }
            .orbitz-supplier-table-wrap { overflow-x:auto; border:1px solid #C5E1EF; border-radius:13px; background:#F7FCFF; padding:0; box-shadow:0 5px 18px rgba(24,100,137,.07); }
            .orbitz-supplier-table { width:100%; min-width:980px; border-collapse:separate; border-spacing:0; table-layout:fixed; }
            .orbitz-supplier-table thead th { padding:13px 10px; height:44px; box-sizing:border-box; color:#123B60; background:linear-gradient(180deg,#DDF2FC 0%,#CBE9F8 100%); text-align:center; font-size:9px; font-weight:950; letter-spacing:.6px; white-space:nowrap; border-right:1px solid #A9D3E7; border-bottom:2px solid #8CC9E3; }
            .orbitz-supplier-table thead th:first-child { border-radius:0; }
            .orbitz-supplier-table thead th:last-child { border-right:0; }
            .orbitz-supplier-table tbody tr { background:#FFFFFF; transition:background .15s ease; }
            .orbitz-supplier-table tbody tr:nth-child(even) { background:#F1F8FC; }
            .orbitz-supplier-table tbody tr:hover { background:#E7F5FB; }
            .orbitz-supplier-table tbody td { padding:12px 10px; min-height:66px; box-sizing:border-box; vertical-align:middle; text-align:center; background:transparent; border-bottom:1px solid #D8EAF3; border-right:1px solid #C7E0EC; color:#173653; font-size:11px; }
            .orbitz-supplier-table tbody tr:last-child td { border-bottom:0; }
            .orbitz-supplier-table tbody td:first-child { border-left:0; }
            .orbitz-supplier-table tbody td:last-child { border-right:0; }
            .orbitz-supplier-id { display:inline-flex; padding:8px 10px; border:1px solid #B9DFEF; border-radius:9px; background:linear-gradient(135deg,#E8F6FC,#D9F1F8); color:#14506F; font-size:10.5px; font-weight:900; white-space:nowrap; }
            .orbitz-supplier-company { color:#102F55; font-size:14px; font-weight:950; line-height:1.35; text-align:left; letter-spacing:.05px; }
            .orbitz-supplier-partner { margin-top:4px; color:#52718A; font-size:11px; font-weight:750; text-align:left; }
            .orbitz-supplier-type { display:inline-flex; align-items:center; justify-content:center; padding:8px 11px; min-height:34px; border:1px solid #B8DCEB; border-radius:10px; background:linear-gradient(135deg,#EAF7FC,#D8EFF8); color:#12617A; font-size:11px; font-weight:900; }
            .orbitz-supplier-location { color:#173F60; font-size:12px; font-weight:850; line-height:1.45; }
            .orbitz-supplier-contact { color:#173F60; font-size:12px; font-weight:900; line-height:1.4; }
            .orbitz-supplier-mobile { margin-top:3px; color:#52718A; font-size:11px; font-weight:700; }
            .orbitz-supplier-status { display:inline-flex; align-items:center; justify-content:center; min-width:76px; padding:8px 10px; border:1px solid #B9EBD8; border-radius:999px; background:#E2F8EF; color:#087A58; font-size:10px; font-weight:950; letter-spacing:.3px; }
            .orbitz-supplier-status.inactive { border-color:#F2D6A5; background:#FFF3DC; color:#9A5A08; }
            .orbitz-supplier-view { min-width:82px; padding:8px 12px; border:1px solid #42A9C0; border-radius:9px; background:#FFFFFF; color:#08758A; font-size:11px; font-weight:950; cursor:pointer; transition:background .15s ease, transform .15s ease; }
            .orbitz-supplier-view:hover { background:#E6F7FB; transform:translateY(-1px); }
            .orbitz-supplier-card-grid {
              position:relative;z-index:1;
              display:grid; grid-template-columns:repeat(auto-fit,minmax(255px,1fr));
              gap:16px; align-items:stretch; width:100%; min-width:0;
            }
            .orbitz-supplier-image-card {
              min-width:0; overflow:hidden; display:flex; flex-direction:column;
              border:1px solid #D4E2F0; border-radius:15px; background:#FFFFFF;
              box-shadow:0 3px 10px rgba(28,67,103,.08);
              transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease;
            }
            .orbitz-supplier-image-card:hover {
              transform:translateY(-2px); border-color:#AFC9E5;
              box-shadow:0 9px 22px rgba(28,67,103,.13);
            }
            .orbitz-supplier-card-media {
              position:relative; height:158px; min-height:158px; overflow:hidden;
              background:linear-gradient(135deg,#DCEAF6,#EEF4FA);
            }
            .orbitz-supplier-card-media img {
              display:block;width:100%;height:100%;object-fit:cover;transition:transform .28s ease;
            }
            .orbitz-supplier-image-card:hover .orbitz-supplier-card-media img { transform:scale(1.045); }
            .orbitz-supplier-card-status {
              display:flex;justify-content:flex-end;align-items:center;
              padding:0;min-height:0;box-sizing:border-box;
            }
            .orbitz-supplier-card-status .orbitz-supplier-status {
              min-height:25px !important;padding:4px 10px !important;
              font-size:9px !important;line-height:1 !important;
              border-radius:999px;letter-spacing:.1px;
            }
            .orbitz-supplier-card-content {
              display:flex;flex-direction:column;gap:9px;padding:9px 14px 14px;flex:1;min-width:0;
            }
            .orbitz-supplier-card-title {
              color:#173B60;font-size:15px;font-weight:950;line-height:1.3;
              overflow-wrap:anywhere;text-align:left;align-self:flex-start;min-width:0;
            }
            .orbitz-supplier-card-id {
              margin-top:4px;color:#627D99;font-size:10px;font-weight:850;letter-spacing:.15px;
            }
            .orbitz-supplier-card-type-row {display:flex;flex-wrap:wrap;gap:6px;align-items:center;}
            .orbitz-supplier-card-type {
              display:inline-flex;align-items:center;gap:5px;padding:6px 9px;border-radius:8px;
              background:#EAF3FF;color:#245B9C;font-size:10px;font-weight:900;
            }
            .orbitz-supplier-card-type:nth-child(even) {background:#E7F7F0;color:#087B58;}
            .orbitz-supplier-card-fact {
              display:flex;align-items:flex-start;gap:8px;color:#294B6C;font-size:11px;
              font-weight:800;line-height:1.4;min-width:0;
            }
            .orbitz-supplier-card-fact-icon {
              display:inline-flex;align-items:center;justify-content:center;flex:0 0 23px;
              width:23px;height:23px;border-radius:7px;background:#EEF5FC;color:#2672A8;
            }
            .orbitz-supplier-card-service-toggle {
              border:0;background:transparent;padding:0;color:#245B9C;font-size:10px;
              font-weight:950;text-align:left;cursor:pointer;text-decoration:underline;
              text-decoration-color:transparent;text-underline-offset:3px;
            }
            .orbitz-supplier-card-service-toggle:hover {text-decoration-color:currentColor;}
            .orbitz-supplier-card-service-list {display:flex;flex-wrap:wrap;gap:5px;align-items:center;}
            .orbitz-supplier-card-service-item {
              color:#315675;font-size:10px;font-weight:800;line-height:1.35;
              padding:3px 0;overflow-wrap:anywhere;
            }
            .orbitz-supplier-card-actions {
              display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:auto;padding-top:5px;
            }
            .orbitz-supplier-card-action {
              display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;
              padding:9px 8px;border-radius:9px;border:1px solid #C7D9EF;
              background:linear-gradient(180deg,#F7FAFF,#EAF2FC);color:#194C86;
              font-size:10px;font-weight:950;cursor:pointer;transition:all .16s ease;
            }
            .orbitz-supplier-card-action.query {
              border-color:#B9DDE0;background:linear-gradient(180deg,#F2FBFB,#E3F4F3);color:#08727A;
            }
            .orbitz-supplier-card-action:hover {transform:translateY(-1px);filter:brightness(.97);box-shadow:0 3px 9px rgba(25,76,134,.10);}
            .orbitz-supplier-card-action:disabled {opacity:.45;cursor:not-allowed;transform:none;box-shadow:none;}
            @media (min-width:1180px) { .orbitz-supplier-card-grid {grid-template-columns:repeat(4,minmax(0,1fr));} }
            @media (min-width:760px) and (max-width:1179px) { .orbitz-supplier-card-grid {grid-template-columns:repeat(3,minmax(0,1fr));} }
            @media (min-width:520px) and (max-width:759px) { .orbitz-supplier-card-grid {grid-template-columns:repeat(2,minmax(0,1fr));} }
            @media (max-width:519px) { .orbitz-supplier-card-grid {grid-template-columns:minmax(0,1fr);} .orbitz-supplier-card-media {height:190px;} }
            @media (max-width:700px) { .orbitz-supplier-directory-top { align-items:flex-start; flex-direction:column; } }
          `}</style>
          <div className="orbitz-supplier-directory-top" style={{ justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18, minWidth: 0, flex: "1 1 auto", position: "relative", zIndex: 1 }}>
              <div style={{ width: 66, height: 66, minWidth: 66, borderRadius: 17, overflow: "hidden", border: "1px solid #B9DFEF", boxShadow: "0 5px 14px rgba(20,112,145,.14)", background: "#E7F6FC" }}>
                <img
                  src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=240&h=240&fit=crop&crop=center&auto=format&q=85"
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }}
                />
              </div>
              <div style={{ width: 2, height: 58, background: "#64B6CC", flex: "0 0 2px" }} />
              <div style={{ minWidth: 0 }}>
                <h3 className="orbitz-supplier-directory-title" style={{ textAlign: "left", fontSize: 20, color: "#123B60", letterSpacing: ".35px" }}>SUPPLIER DIRECTORY</h3>
                <div style={{ marginTop: 5, color: "#52758D", fontSize: 13, fontWeight: 650, textAlign: "left" }}>Registered hotel and accommodation partners</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, flexWrap: "wrap", position: "relative", zIndex: 2 }}>
              <div className="orbitz-supplier-directory-actions">
                <button type="button" className="orbitz-supplier-editorial-action orbitz-supplier-primary-action orbitz-supplier-add-action" style={{color:"#C62828",fontWeight:1000,fontSize:12,letterSpacing:".055em",textShadow:"0 1px 0 #FFFFFF,0 0 9px rgba(255,255,255,.8)"}} onClick={openNew}><SupplierActionIcon name="plus" size={17} /> ADD SUPPLIER</button>
                <span className="orbitz-supplier-action-divider" aria-hidden="true" />
                <button type="button" className="orbitz-supplier-editorial-action orbitz-supplier-primary-action orbitz-supplier-general-action" style={{color:"#5636B5",fontWeight:1000,fontSize:12,letterSpacing:".05em",textShadow:"0 1px 0 #FFFFFF,0 0 9px rgba(255,255,255,.82)"}} onClick={() => { setNewQueryHistoryId(""); setNewQueryHistorySupplierId(""); setNewQueryDraft({ market: "Domestic", country: "India", stateProvince: "", city: "", destination: "", destinations: [], services: [], accommodationTypes: [] }); setNewQuerySelectedSupplierIds([]); setNewQueryOpen(true); }}><SupplierActionIcon name="generalQuery" size={17} /> GENERAL QUERY</button>
                <span className="orbitz-supplier-action-divider" aria-hidden="true" />
                <div style={{ position: "relative" }}>
                  <button type="button" className="orbitz-supplier-editorial-action orbitz-supplier-more-action" style={{color:"#C2186A",fontWeight:1000,fontSize:12,letterSpacing:".065em",textShadow:"0 1px 0 #FFFFFF,0 0 9px rgba(255,255,255,.84)"}} onClick={() => setDirectoryMoreOpen((value) => !value)} aria-expanded={directoryMoreOpen}><SupplierActionIcon name="layers" size={17} /> MORE <span aria-hidden="true" style={{fontSize:14,lineHeight:1}}>▾</span></button>
                  {directoryMoreOpen && <div className="orbitz-supplier-more-menu" style={{ position: "absolute", right: 0, top: "calc(100% + 9px)", zIndex: 30 }}><button type="button" onClick={openQueryHistory} className="orbitz-supplier-editorial-action orbitz-supplier-secondary-action" style={{display:"flex",width:"100%",justifyContent:"flex-start",padding:"10px 11px"}}>◷ QUERY HISTORY</button></div>}
                </div>
              </div>

            </div>
          </div>
          {loading ? (
            <p style={styles.muted}>Loading suppliers...</p>
          ) : filteredSuppliers.length === 0 ? (
            <div style={{ padding: 30, textAlign: "center", color: "#77729c", background: "#EFF8FC", borderRadius: 12 }}>No Hotel Suppliers found. Use “Add Supplier” to register one.</div>
          ) : (
            <div className="orbitz-supplier-card-grid">
              {filteredSuppliers.map((item) => {
                const accommodationTypes = getDirectoryAccommodationTypes(item);
                const imageCategories = accommodationTypes.length ? accommodationTypes : [item.supplierType || "Hotel"];
                const collageCategories = imageCategories.slice(0, 3);
                const coverageEntries = getSupplierCoverageEntries(item);
                const primaryCoverage = coverageEntries[0] || null;
                const services = getDirectoryAdditionalServices(item);
                const expanded = !!expandedDirectoryServices[`${item.id}:services`];
                const locationsExpanded = !!expandedDirectoryLocations[`${item.id}:locations`];
                const supplierLocationLabel = [item.city, item.stateProvince, item.country].map(value => String(value || "").trim()).filter(Boolean).join(", ") || "Not specified";
                const marketLabel = String(primaryCoverage?.market || item.market || "Domestic");
                return (
                  <article key={item.id} className="orbitz-supplier-image-card">
                    <div className="orbitz-supplier-card-media" aria-label={`${item.companyName || "Supplier"} service images`}>
                      {collageCategories.length === 1 ? (
                        <img src={getSupplierCategoryImage(collageCategories[0])} alt={`${collageCategories[0]} service`} loading="lazy"/>
                      ) : (
                        <div style={{display:"grid",gridTemplateColumns:"minmax(0,1.35fr) minmax(0,1fr)",gridTemplateRows:"repeat(2,minmax(0,1fr))",gap:3,width:"100%",height:"100%"}}>
                          <div style={{gridColumn:"1",gridRow:"1 / span 2",minWidth:0,minHeight:0,overflow:"hidden"}}>
                            <img src={getSupplierCategoryImage(collageCategories[0])} alt={`${collageCategories[0]} service`} loading="lazy"/>
                          </div>
                          {collageCategories.slice(1,3).map((category,index)=>(
                            <div key={`${item.id}-service-image-${category}`} style={{gridColumn:"2",gridRow:collageCategories.length===2?"1 / span 2":String(index+1),minWidth:0,minHeight:0,overflow:"hidden"}}>
                              <img src={getSupplierCategoryImage(category)} alt={`${category} service`} loading="lazy"/>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="orbitz-supplier-card-content">
                      <div style={{width:"100%",minWidth:0,display:"flex",flexDirection:"column",alignItems:"stretch",gap:3,textAlign:"left",alignSelf:"flex-start"}}>
                        <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:5,width:"100%",minWidth:0}}>
                          <div className="orbitz-supplier-card-title" style={{flex:"1 1 auto",width:"auto",minWidth:0,textAlign:"left",alignSelf:"flex-start",paddingTop:1}}>{item.companyName || "Unnamed Supplier"}</div>
                          <span className={`orbitz-supplier-status${item.isActive === false ? " inactive" : ""}`} style={{flex:"0 0 auto",minHeight:21,padding:"3px 7px",fontSize:8,lineHeight:1,borderRadius:999,whiteSpace:"nowrap"}}>{item.isActive === false ? "Inactive" : "Active"}</span>
                        </div>
                        <div className="orbitz-supplier-card-id">◉ {item.supplierId || "Supplier ID unavailable"}</div>
                      </div>
                      {accommodationTypes.length > 0 && (
                        <div className="orbitz-supplier-card-type-row">
                          {accommodationTypes.map((type,index)=>(
                            <span key={`${item.id}-type-${type}`} className="orbitz-supplier-card-type">
                              <SupplierActionIcon name={index===0?"building":"layers"} size={12}/>{type}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="orbitz-supplier-card-fact">
                        <span className="orbitz-supplier-card-fact-icon"><SupplierActionIcon name="building" size={14}/></span>
                        <span style={{display:"flex",flexDirection:"column",alignItems:"flex-start",textAlign:"left",minWidth:0,flex:1}}>
                          <strong style={{display:"inline-flex",alignItems:"center",width:"fit-content",fontSize:9,fontWeight:950,letterSpacing:".35px",color:"#344F6B",background:"#EDF1F6",border:"1px solid #DCE4ED",padding:"3px 6px",borderRadius:4,marginBottom:3,textAlign:"left",lineHeight:1.25}}>SUPPLIER LOCATION</strong>
                          <span style={{textAlign:"left"}}>{supplierLocationLabel}</span>
                        </span>
                      </div>
                      <div className="orbitz-supplier-card-fact">
                        <span className="orbitz-supplier-card-fact-icon"><SupplierActionIcon name="pin" size={14}/></span>
                        <span style={{display:"flex",flexDirection:"column",alignItems:"flex-start",textAlign:"left",minWidth:0,flex:1}}>
                          <strong style={{display:"inline-flex",alignItems:"center",width:"fit-content",fontSize:9,fontWeight:950,letterSpacing:".35px",color:"#344F6B",background:"#EDF1F6",border:"1px solid #DCE4ED",padding:"3px 6px",borderRadius:4,marginBottom:3,textAlign:"left",alignSelf:"flex-start",lineHeight:1.25}}>OPERATING LOCATION{coverageEntries.length===1?"":"S"}</strong>
                          {coverageEntries.length ? (
                            <span style={{display:"flex",flexDirection:"column",gap:5,alignItems:"flex-start",textAlign:"left",width:"100%"}}>
                              <span style={{textAlign:"left",alignSelf:"flex-start"}}>{getCoverageLocationLabel(coverageEntries[0])} · {String(coverageEntries[0].market || item.market || "Domestic")} · {(coverageEntries[0].supplierTypes || []).join(" / ") || "Categories not specified"}</span>
                              {coverageEntries.length>1 && (
                                <button type="button" className="orbitz-supplier-card-service-toggle" onClick={()=>setExpandedDirectoryLocations((current)=>({...current,[`${item.id}:locations`]:!locationsExpanded}))}>
                                  {locationsExpanded ? "Show less" : `+${coverageEntries.length-1} more location${coverageEntries.length-1===1?"":"s"}`}
                                </button>
                              )}
                              {locationsExpanded && coverageEntries.slice(1).map((entry,index)=>(
                                <span key={`${item.id}-operating-location-${index+1}`} style={{display:"block",paddingLeft:7,borderLeft:"2px solid #58A6A6"}}>
                                  {getCoverageLocationLabel(entry)} · {String(entry.market || item.market || "Domestic")} · {(entry.supplierTypes || []).join(" / ") || "Categories not specified"}
                                </span>
                              ))}
                            </span>
                          ) : <span>Not specified</span>}
                        </span>
                      </div>
                      <div className="orbitz-supplier-card-fact">
                        <span className="orbitz-supplier-card-fact-icon"><SupplierActionIcon name="market" size={14}/></span>
                        <span style={{display:"flex",flexDirection:"column",alignItems:"flex-start",minWidth:0}}><strong style={{display:"inline-flex",alignItems:"center",width:"fit-content",fontSize:9,fontWeight:950,letterSpacing:".35px",color:"#344F6B",background:"#EDF1F6",border:"1px solid #DCE4ED",padding:"3px 6px",borderRadius:4,marginBottom:3,lineHeight:1.25}}>MARKET</strong><span>{marketLabel}</span></span>
                      </div>
                      <div style={{borderTop:"1px solid #E2EAF3",paddingTop:8,display:"flex",flexDirection:"column",gap:6,minWidth:0}}>
                        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
                          <span style={{fontSize:10,fontWeight:950,letterSpacing:".35px",color:"#315B80"}}>ADDITIONAL SERVICES</span>
                          <button type="button" className="orbitz-supplier-card-service-toggle" onClick={()=>setExpandedDirectoryServices((current)=>({...current,[`${item.id}:services`]:!expanded}))}>
                            {services.length} {services.length===1?"SERVICE":"SERVICES"} {expanded?"▴":"▾"}
                          </button>
                        </div>
                        {expanded && (
                          <div className="orbitz-supplier-card-service-list">
                            {services.length ? services.map((service)=>(
                              <span key={`${item.id}-service-${service}`} className="orbitz-supplier-card-service-item">{service}</span>
                            )) : <span style={{color:"#8797A8",fontSize:10}}>No additional services</span>}
                          </div>
                        )}
                      </div>
                      <div className="orbitz-supplier-card-actions">
                        <button type="button" className="orbitz-supplier-card-action" onClick={()=>openDetails(item)}>
                          <SupplierActionIcon name="eye" size={14}/> VIEW DETAILS
                        </button>
                        <button type="button" className="orbitz-supplier-card-action query" disabled={item.isActive===false} onClick={()=>openSupplierQuery(item)}>
                          <SupplierActionIcon name="generalQuery" size={14}/> QUERY
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </>}

      {view === "form" && <div className="orbitz-supplier-form-shell" style={{ ...styles.panel, padding: 18 }}>
        <div className="orbitz-supplier-form-header">
          <div className="orbitz-supplier-form-heading">
            <span className="orbitz-supplier-form-heading-icon"><SupplierActionIcon name="building" size={25}/></span>
            <div>
              <h3>{selected ? "EDIT HOTEL SUPPLIER" : "ADD HOTEL SUPPLIER"}</h3>
              <p>{selected ? "Update supplier identity, coverage, capabilities and linked records." : "Register a supplier and configure its coverage, capabilities and master relationships."}</p>
            </div>
          </div>
          <div className="orbitz-supplier-form-header-actions">
            <button type="button" className="orbitz-supplier-form-nav-action" onClick={() => { setView("directory"); setError(""); }}>
              <SupplierActionIcon name="back" size={15}/> Back to Directory
            </button>
            <span className="orbitz-supplier-action-divider" />
            <div className="orbitz-supplier-form-mode">
              {[
                ["section","layers","Section"],
                ["full","building","Full Form"],
              ].map(([mode,icon,label]) => <button key={mode} type="button" aria-pressed={supplierFormViewMode===mode}
                className={`orbitz-supplier-form-mode-button ${supplierFormViewMode===mode?"active":""}`}
                onClick={() => setSupplierFormViewMode(mode)}>
                <SupplierActionIcon name={icon} size={14}/>{label}
              </button>)}
            </div>
          </div>
        </div>
        <form onSubmit={saveSupplier}>
          <style>{`
            .orbitz-supplier-form-shell {background:linear-gradient(145deg,#FFFFFF 0%,#F8FBFF 100%);border:1px solid #D7E3F0;border-top:4px solid #193D70;border-radius:15px;box-shadow:0 6px 20px rgba(24,55,91,.07);}
            .orbitz-supplier-form-header {display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:14px 16px;margin:0 0 16px;border-radius:10px;background:linear-gradient(105deg,#EEF4FB 0%,#F4F7FC 65%,#EAF2FA 100%);border-left:5px solid #193D70;}
            .orbitz-supplier-form-heading {display:flex;align-items:center;gap:13px;min-width:240px;flex:1 1 360px;}
            .orbitz-supplier-form-heading-icon {display:grid;place-items:center;width:43px;height:43px;flex:0 0 43px;border-radius:11px;background:linear-gradient(145deg,#DCEAF8,#FFFFFF);color:#193D70;box-shadow:0 2px 8px rgba(25,61,112,.12);}
            .orbitz-supplier-form-heading h3 {margin:0;color:#193D70;font-size:18px;font-weight:950;letter-spacing:.25px;}
            .orbitz-supplier-form-heading p {margin:5px 0 0;color:#61758D;font-size:12px;line-height:1.45;}
            .orbitz-supplier-form-header-actions {display:flex;align-items:center;justify-content:flex-end;gap:13px;flex-wrap:wrap;}
            .orbitz-supplier-form-nav-action,.orbitz-supplier-form-mode-button {display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 2px;border:0;border-bottom:2px solid transparent;border-radius:0;background:transparent;color:#087F8C;font-size:11px;font-weight:850;cursor:pointer;white-space:nowrap;}
            .orbitz-supplier-form-mode {display:inline-flex;align-items:center;gap:12px;}
            .orbitz-supplier-form-mode-button {color:#526579;}
            .orbitz-supplier-form-mode-button.active {color:#087F8C;border-bottom-color:#087F8C;}
            .orbitz-supplier-form-nav-action:hover,.orbitz-supplier-form-mode-button:hover {text-decoration:underline;text-underline-offset:4px;}
            .orbitz-supplier-form-section-dashboard {position:sticky;top:0;left:auto;z-index:80;margin:0 0 17px;padding:10px 12px 12px;border:1px solid #344D5A;border-radius:13px;background:#243945;box-shadow:0 5px 16px rgba(20,42,54,.13);transition:width 180ms ease,border-radius 180ms ease;}
            .orbitz-supplier-form-section-dashboard.is-stuck-full-width {border-left:0;border-right:0;border-radius:0 0 13px 13px;box-shadow:0 7px 20px rgba(20,42,54,.20);}
            .orbitz-supplier-form-section-dashboard-title {display:flex;justify-content:space-between;align-items:center;gap:10px;padding:2px 5px 10px;color:#E7F0F3;font-size:11px;font-weight:900;letter-spacing:1px;}
            .orbitz-supplier-form-section-grid {display:grid;grid-template-columns:repeat(6,minmax(112px,1fr));overflow-x:auto;scrollbar-width:thin;}
            .orbitz-supplier-form-section-button {position:relative;min-width:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;padding:11px 7px 13px;border:0;border-right:1px solid #526773;border-radius:0;background:transparent;color:#B9C8D0;font-size:10px;font-weight:750;cursor:pointer;white-space:nowrap;}
            .orbitz-supplier-form-section-button:last-child {border-right:0;}
            .orbitz-supplier-form-section-button.active {color:#83E2D1;background:rgba(131,226,209,.075);font-weight:900;}
            .orbitz-supplier-form-section-button .section-icon {display:grid;place-items:center;width:29px;height:29px;border-radius:9px;background:rgba(255,255,255,.07);color:#B9C8D0;}
            .orbitz-supplier-form-section-button.active .section-icon {background:#DDF5F0;color:#138A75;}
            .orbitz-supplier-form-section-button:after {content:"";position:absolute;bottom:0;left:12%;right:12%;height:3px;border-radius:4px 4px 0 0;background:transparent;}
            .orbitz-supplier-form-section-button.active:after {background:#F2B75E;}
            .orbitz-supplier-form-section {scroll-margin-top:165px;margin:0 0 22px;padding:18px;border:2px solid #C7D6E6;border-left:2px solid #C7D6E6;border-radius:14px;box-shadow:0 5px 16px rgba(25,61,112,.075);}
            .orbitz-supplier-form-section--identity {background:linear-gradient(135deg,#EAF3FC 0%,#F7FAFE 100%);border-color:#9DBBDA;}
            .orbitz-supplier-form-section--coverage {background:linear-gradient(135deg,#E8F7F4 0%,#F7FCFB 100%);border-color:#91CFC3;}
            .orbitz-supplier-form-section--contact {background:linear-gradient(135deg,#EEF4FC 0%,#F9FBFE 100%);border-color:#AFC3DD;}
            .orbitz-supplier-form-section--capabilities {background:linear-gradient(135deg,#F1EFFF 0%,#FAF9FF 100%);border-color:#B9B2F4;}
            .orbitz-supplier-form-section--properties {background:linear-gradient(135deg,#EAF6F8 0%,#F8FCFD 100%);border-color:#9CCBD4;}
            .orbitz-supplier-form-section--records {background:linear-gradient(135deg,#EEF0FF 0%,#FAFAFF 100%);border-color:#AEB8F2;}
            .orbitz-supplier-form-section--identity > h4,.orbitz-supplier-form-section--contact > h4 {text-align:left!important;}
            .orbitz-supplier-form-section--coverage > div:first-child {border-left:0!important;background:rgba(255,255,255,.62)!important;}
            .orbitz-supplier-form-section--capabilities > div:first-child,.orbitz-supplier-form-section--properties > div:first-child,.orbitz-supplier-form-section--records > div:first-child {background:rgba(255,255,255,.66)!important;}
            .orbitz-supplier-form-section[hidden] {display:none!important;}
            @media(max-width:760px){.orbitz-supplier-form-header{align-items:flex-start}.orbitz-supplier-form-header-actions{width:100%;justify-content:flex-start}.orbitz-supplier-form-section-grid{grid-template-columns:repeat(6,minmax(105px,1fr));}}
          `}</style>
          <div
            ref={supplierDashboardRef}
            style={{
              position: "relative",
              height: supplierFormViewMode === "full" && isSupplierDashboardStuck ? `${supplierDashboardHeight}px` : "auto",
              marginTop: "18px",
              marginBottom: "18px",
            }}
          >
          <div
            className={`orbitz-supplier-form-section-dashboard${isSupplierDashboardStuck && supplierFormViewMode === "full" ? " is-stuck-full-width" : ""}`}
            style={{
              position: supplierFormViewMode === "full" && isSupplierDashboardStuck ? "fixed" : (supplierFormViewMode === "full" ? "sticky" : "relative"),
              top: supplierFormViewMode === "full" ? 0 : "auto",
              left: supplierFormViewMode === "full" && isSupplierDashboardStuck ? 0 : "auto",
              right: supplierFormViewMode === "full" && isSupplierDashboardStuck ? 0 : "auto",
              transform: "none",
              width: supplierFormViewMode === "full" && isSupplierDashboardStuck ? "100vw" : "100%",
              maxWidth: "none",
              boxSizing: "border-box",
              zIndex: supplierFormViewMode === "full" ? 1000 : 1,
              marginTop: 0,
              marginBottom: 0,
            }}
          >
            <div className="orbitz-supplier-form-section-dashboard-title"><span>SUPPLIER SECTIONS</span><span style={{color:"#83E2D1",letterSpacing:0,fontSize:10}}>Select a section to navigate</span></div>
            <div className="orbitz-supplier-form-section-grid">
              {[
                ["identity","Supplier Identity","building"],
                ["coverage","Operating Coverage","pin"],
                ["contact","Contact Details","user"],
                ["capabilities","Service Capabilities","layers"],
                ["properties","Linked Properties","building"],
                ["records","Supplier Records","globe"],
              ].map(([key,label,icon]) => <button key={key} type="button" className={`orbitz-supplier-form-section-button ${activeSupplierFormSection===key?"active":""}`}
                onClick={() => {
                  setActiveSupplierFormSection(key);
                  if (supplierFormViewMode === "full") {
                    window.requestAnimationFrame(() => {
                      document.getElementById(`supplier-form-section-${key}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
                    });
                  }
                }}>
                <span className="section-icon"><SupplierActionIcon name={icon} size={16}/></span>
                <span style={{display:"inline-flex",alignItems:"center",gap:5}}>
                  {label}
                  {(
                    (key==="identity" && !!String(form.companyName||"").trim()) ||
                    (key==="coverage" && Array.isArray(form.accommodationCoverage) && form.accommodationCoverage.some(entry =>
                      (Array.isArray(entry?.supplierTypes) && entry.supplierTypes.length>0) ||
                      !!String(entry?.stateProvince||"").trim() ||
                      !!String(entry?.city||"").trim()
                    )) ||
                    (key==="contact" && !![form.contactPerson,form.mobile,form.whatsapp,form.email,form.website,form.officeAddress].some(value=>String(value||"").trim())) ||
                    (key==="capabilities" && Array.isArray(form.serviceCapabilities) && form.serviceCapabilities.length>0) ||
                    (key==="properties" && Array.isArray(formLinkedPropertyIds) && formLinkedPropertyIds.length>0) ||
                    (key==="records" && Array.isArray(formLinkedSupplierMasterIds) && formLinkedSupplierMasterIds.length>0)
                  ) && <span aria-label="Information entered" title="Information entered" style={{display:"inline-grid",placeItems:"center",width:14,height:14,borderRadius:"50%",background:"#83E2D1",color:"#173B45",fontSize:10,fontWeight:1000}}>✓</span>}
                </span>
              </button>)}
            </div>
          </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 }}>
            <div id="supplier-form-section-identity" className="orbitz-supplier-form-section orbitz-supplier-form-section--identity" hidden={supplierFormViewMode==="section" && activeSupplierFormSection!=="identity"} style={{gridColumn:"1 / -1"}}>
            <h4 style={{margin:"0 0 12px",color:"#193D70",fontSize:13,fontWeight:950,letterSpacing:".45px",textAlign:"left"}}>SUPPLIER IDENTITY</h4>
            <div style={{ gridColumn: "1 / -1", margin: 0 }}>
              <label style={{ ...styles.label, color: "#0F4C5C", fontWeight: 900, letterSpacing: ".035em", textAlign: "left", marginBottom: 8 }}>COMPANY NAME *</label>
              <input required style={{ ...styles.input, border: "1px solid #94BDB8", background: "#FFFFFF", fontWeight: 700, color: "#0F172A" }} value={form.companyName || ""} onChange={(e) => updateField("companyName", e.target.value)} />
            </div>
            </div>
            <div id="supplier-form-section-coverage" className="orbitz-supplier-form-section orbitz-supplier-form-section--coverage" hidden={supplierFormViewMode==="section" && activeSupplierFormSection!=="coverage"} style={{gridColumn:"1 / -1"}}>
            <div style={{ gridColumn: "1 / -1", border: "1px solid #CBD5E1", borderRadius: 12, padding: 14, background: "linear-gradient(135deg,#F0FDFA 0%,#FFFFFF 72%)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 10, textAlign: "left" }}>
                  <span aria-hidden="true" style={{ width: 30, height: 30, flex: "0 0 30px", display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 9, background: "linear-gradient(135deg,#CCFBF1,#DCEAFE)", color: "#0F766E", fontSize: 17 }}>⌖</span>
                  <div style={{ textAlign: "left" }}>
                  <h4 style={{ margin: 0, color: "#0F4C5C", fontSize: 13, fontWeight: 900, textAlign: "left" }}>LOCATION-WISE ACCOMMODATION COVERAGE</h4>
                  <p style={{ ...styles.muted, margin: "4px 0 0", textAlign: "left" }}>Add a separate entry for each operating location and select only the accommodation categories available there.</p>
                  </div>
                </div>
                <button type="button" onClick={addCoverageEntry} style={{ border: "1px solid #0F766E", borderRadius: 8, background: "#FFFFFF", color: "#0F766E", padding: "8px 12px", fontWeight: 800, fontSize: 11, cursor: "pointer" }}>＋ ADD LOCATION</button>
              </div>
              {(Array.isArray(form.accommodationCoverage) ? form.accommodationCoverage : []).map((entry, index) => {
                const isExpanded = expandedCoverageIndex === index;
                const stateName = String(entry.stateProvince || "").trim();
                const cityName = String(entry.city || "").trim();
                const countryName = String(entry.country || (entry.market === "Domestic" ? "India" : "")).trim();
                const locationTitle = cityName
                  ? `${cityName}, ${stateName || countryName || "New Location"}`
                  : stateName || countryName || "New Location";
                const selectedTypes = Array.isArray(entry.supplierTypes) ? entry.supplierTypes : [];
                return (
                  <div key={`coverage-${index}`} style={{ border: `1px solid ${isExpanded ? "#99C9C7" : "#D7E5E8"}`, borderLeft: "3px solid #0F8B7A", borderRadius: 10, background: "#FFFFFF", padding: isExpanded ? 12 : "9px 12px", marginTop: 8, boxShadow: isExpanded ? "0 2px 8px rgba(15,118,110,.06)" : "none" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <button type="button" onClick={() => setExpandedCoverageIndex(isExpanded ? -1 : index)} style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 9, border: 0, background: "transparent", padding: 0, textAlign: "left", cursor: "pointer" }}>
                        <span style={{ color: "#0F766E", fontSize: 11, fontWeight: 900, whiteSpace: "nowrap" }}>{String(index + 1).padStart(2, "0")} ·</span>
                        <strong style={{ color: "#164E63", fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{locationTitle}</strong>
                        <span style={{ display: "inline-flex", alignItems: "center", padding: "4px 8px", borderRadius: 6, background: entry.market === "International" ? "#E0E7FF" : "#CCFBF1", border: `1px solid ${entry.market === "International" ? "#A5B4FC" : "#5EEAD4"}`, color: entry.market === "International" ? "#3730A3" : "#115E59", fontSize: 10, fontWeight: 850, whiteSpace: "nowrap" }}>{entry.market === "International" ? "INTERNATIONAL" : "DOMESTIC"}</span>
                        <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
                          <span style={{ padding: "3px 7px", borderRadius: 12, background: "#F0FDFA", color: "#0F766E", fontSize: 9, fontWeight: 800 }}>{selectedTypes.length} {selectedTypes.length === 1 ? "CATEGORY" : "CATEGORIES"}</span>
                          <span style={{ color: "#64748B", fontSize: 12 }}>{isExpanded ? "⌃" : "⌄"}</span>
                        </span>
                      </button>
                      <button type="button" onClick={() => removeCoverageEntry(index)} style={{ border: "none", background: "#FEF2F2", color: "#B91C1C", borderRadius: 7, padding: "5px 9px", fontSize: 10, fontWeight: 800, cursor: "pointer", flexShrink: 0 }}>REMOVE</button>
                    </div>
                    {!isExpanded && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 7, paddingLeft: 28 }}>
                        {selectedTypes.length ? selectedTypes.map((type) => <span key={type} style={{ border: "1px solid #DCE5F0", borderRadius: 5, padding: "3px 6px", color: "#475569", background: "#F8FAFC", fontSize: 9 }}>{type}</span>) : <span style={{ color: "#B45309", fontSize: 9 }}>No accommodation categories selected</span>}
                        <span style={{ color: "#64748B", fontSize: 9, alignSelf: "center" }}>{cityName ? "" : stateName ? "· Entire state / province" : "· Location details pending"}</span>
                      </div>
                    )}
                    {isExpanded && <div style={{ marginTop: 11 }}>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(175px,1fr))", gap: 10 }}>
                        <Field label="MARKET"><OrbitzSelect style={styles.input} value={entry.market || "Domestic"} onChange={(e) => { const market = e.target.value; updateCoverageField(index, "market", market); updateCoverageField(index, "country", market === "Domestic" ? "India" : ""); updateCoverageField(index, "stateProvince", ""); updateCoverageField(index, "city", ""); }}><option>Domestic</option><option>International</option></OrbitzSelect></Field>
                        <Field label="COUNTRY *"><input required readOnly={entry.market !== "International"} style={{ ...styles.input, ...(entry.market !== "International" ? { background: "#F1F5F9", color: "#475569", cursor: "not-allowed" } : {}) }} value={entry.market === "Domestic" ? "India" : (entry.country || "")} onChange={(e) => updateCoverageField(index, "country", e.target.value)} placeholder="Enter country" /></Field>
                        <SupplierCoverageLocationFields entry={entry} index={index} suppliers={suppliers} updateCoverageField={updateCoverageField} />
                      </div>
                      <div style={{ marginTop: 10 }}>
                        <div style={{ color: "#1E293B", fontSize: 11, fontWeight: 900, textAlign: "left", marginBottom: 8, letterSpacing: ".02em" }}>ACCOMMODATION CATEGORIES IN THIS LOCATION *</div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                          {supplierTypes.map((type) => {
                            const checked = selectedTypes.some((value) => String(value).toLowerCase() === type.toLowerCase());
                            return <label key={`${index}-${type}`} style={{ display: "inline-flex", alignItems: "center", gap: 5, border: `1px solid ${checked ? "#A5B4FC" : "#CBD5E1"}`, background: checked ? "#EEF2FF" : "#FFFFFF", borderRadius: 7, padding: "6px 8px", color: checked ? "#312E81" : "#1F2937", fontSize: 11, fontWeight: checked ? 850 : 700, cursor: "pointer" }}><input type="checkbox" checked={checked} onChange={(e) => toggleCoverageType(index, type, e.target.checked)} style={{ width: 13, height: 13, accentColor: "#4F46E5", margin: 0 }} />{type}</label>;
                          })}
                        </div>
                      </div>
                    </div>}
                  </div>
                );
              })}
              <p style={{ margin: "8px 0 0", color: "#64748B", fontSize: 10, lineHeight: 1.5 }}>For Domestic coverage, Country is fixed to India and State / UT is selected from the complete official list. State / UT and City / Destination suggestions use the same online location service as Hotel Master property registration. City suggestions load for the selected state. Custom city entry remains available. Leave City / Destination as Entire state / province to register state-wide coverage. International locations allow custom country and state / province entry. Add another location when categories differ by city, state, or country.</p>
            </div>
            </div>
            <div id="supplier-form-section-contact" className="orbitz-supplier-form-section orbitz-supplier-form-section--contact" hidden={supplierFormViewMode==="section" && activeSupplierFormSection!=="contact"} style={{gridColumn:"1 / -1",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:14}}>
            <h4 style={{gridColumn:"1 / -1",margin:"0 0 2px",color:"#193D70",fontSize:13,fontWeight:950,letterSpacing:".45px",textAlign:"left"}}>CONTACT & OFFICE DETAILS</h4>
            <Field label="CONTACT PERSON" labelColor="#0F4C5C"><input style={styles.input} value={form.contactPerson || ""} onChange={(e) => updateField("contactPerson", e.target.value)} /></Field>
            <Field label="MOBILE" labelColor="#0F4C5C"><input style={styles.input} value={form.mobile || ""} onChange={(e) => updateField("mobile", e.target.value)} /></Field>
            <Field label="WHATSAPP" labelColor="#0F4C5C"><input style={styles.input} value={form.whatsapp || ""} onChange={(e) => updateField("whatsapp", e.target.value)} /></Field>
            <Field label="EMAIL" labelColor="#0F4C5C"><input type="email" style={styles.input} value={form.email || ""} onChange={(e) => updateField("email", e.target.value)} /></Field>
            <Field label="WEBSITE" labelColor="#0F4C5C"><input style={styles.input} value={form.website || ""} onChange={(e) => updateField("website", e.target.value)} /></Field>
            <Field label="GSTIN / TAX REGISTRATION" labelColor="#0F4C5C"><input style={styles.input} value={form.taxRegistration || ""} onChange={(e) => updateField("taxRegistration", e.target.value)} /></Field>
            <Field label="OFFICE ADDRESS" span labelColor="#0F4C5C"><textarea rows={2} style={styles.input} value={form.officeAddress || ""} onChange={(e) => updateField("officeAddress", e.target.value)} /></Field>
            <Field label="NOTES" span labelColor="#0F4C5C"><textarea rows={3} style={styles.input} value={form.notes || ""} onChange={(e) => updateField("notes", e.target.value)} /></Field>
            </div>
          </div>
          <div id="supplier-form-section-capabilities" className="orbitz-supplier-form-section orbitz-supplier-form-section--capabilities" hidden={supplierFormViewMode==="section" && activeSupplierFormSection!=="capabilities"}>
          <div style={{ marginTop: 16, padding: 14, border: "1px solid #D9D6FE", borderRadius: 11, background: "linear-gradient(135deg,#F5F3FF 0%,#FFFFFF 72%)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
              <div style={{ flex: "1 1 auto", minWidth: 0, textAlign: "left", width: "100%" }}>
                <h4 style={{ margin: 0, color: "#3730A3", fontSize: 13, fontWeight: 900, textAlign: "left", width: "100%" }}>＋ ADDITIONAL SERVICE CAPABILITIES</h4>
                <p style={{ ...styles.muted, margin: "4px 0 0" }}>Record other services this supplier can provide, even when no DMC Supplier record exists.</p>
              </div>
              <span style={{ padding: "5px 9px", borderRadius: 20, background: "#EDE9FE", color: "#5B21B6", fontSize: 10, fontWeight: 900, letterSpacing: ".35px" }}>OPTIONAL</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 9 }}>
              {[
                { key: "TRANSPORT", label: "Transport / Transfers", description: "Airport, railway, intercity and local transfers" },
                { key: "ACTIVITIES", label: "Activities / Sightseeing", description: "Tours, activities and local experiences" },
                { key: "OTHER_GROUND_SERVICES", label: "Other Ground Services", description: "Other destination services arranged by the supplier" },
              ].map((capability) => {
                const currentCapabilities = Array.isArray(form.serviceCapabilities) ? form.serviceCapabilities : [];
                const current = currentCapabilities.find((item) => item.serviceKey === capability.key);
                const checked = Boolean(current);
                return (
                  <div key={capability.key} style={{ padding: 10, border: `1px solid ${checked ? "#A5B4FC" : "#E2E8F0"}`, borderRadius: 9, background: checked ? "#EEF2FF" : "#FFFFFF" }}>
                    <label style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) => {
                          const next = event.target.checked
                            ? [...currentCapabilities, { serviceKey: capability.key, serviceLabel: capability.label, verificationStatus: "not_verified", provisionMode: "arranged_by_supplier" }]
                            : currentCapabilities.filter((item) => item.serviceKey !== capability.key);
                          updateField("serviceCapabilities", next);
                        }}
                        style={{ marginTop: 2 }}
                      />
                      <span>
                        <strong style={{ display: "block", color: "#312E81", fontSize: 12 }}>{capability.label}</strong>
                        <span style={{ display: "block", color: "#64748B", fontSize: 10, marginTop: 3 }}>{capability.description}</span>
                      </span>
                    </label>
                    {checked && <div style={{ marginTop: 9, paddingLeft: 22, display: "grid", gap: 9 }}>
                      <div>
                        <label style={{ ...styles.label, marginBottom: 4 }}>VERIFICATION STATUS</label>
                        <OrbitzSelect
                          style={{ ...styles.input, height: 34, padding: "6px 8px", fontSize: 11 }}
                          value={current.verificationStatus || "not_verified"}
                          onChange={(event) => updateField("serviceCapabilities", currentCapabilities.map((item) => item.serviceKey === capability.key ? { ...item, verificationStatus: event.target.value } : item))}
                        >
                          <option value="not_verified">Not yet verified</option>
                          <option value="supplier_confirmed">Supplier-confirmed</option>
                        </OrbitzSelect>
                      </div>
                      <div>
                        <label style={{ ...styles.label, marginBottom: 4 }}>SERVICE ARRANGEMENT</label>
                        <OrbitzSelect
                          style={{ ...styles.input, height: 34, padding: "6px 8px", fontSize: 11 }}
                          value={current.provisionMode || "arranged_by_supplier"}
                          onChange={(event) => updateField("serviceCapabilities", currentCapabilities.map((item) => item.serviceKey === capability.key ? { ...item, provisionMode: event.target.value } : item))}
                        >
                          <option value="direct_provider">Direct provider / operates service</option>
                          <option value="arranged_by_supplier">Arranged by this supplier</option>
                          <option value="known_third_party">Known third-party provider</option>
                        </OrbitzSelect>
                      </div>
                      {current.provisionMode === "known_third_party" && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 8, padding: 10, border: "1px solid #DDD6FE", borderRadius: 8, background: "#FAF9FF" }}>
                        <div style={{ gridColumn: "1 / -1", color: "#4338CA", fontSize: 10, fontWeight: 900 }}>KNOWN THIRD-PARTY PROVIDER DETAILS (OPTIONAL)</div>
                        <div>
                          <label style={{ ...styles.label, marginBottom: 4 }}>PROVIDER / COMPANY NAME</label>
                          <input style={{ ...styles.input, padding: "8px 9px", fontSize: 11 }} value={current.providerName || ""} onChange={(event) => updateField("serviceCapabilities", currentCapabilities.map((item) => item.serviceKey === capability.key ? { ...item, providerName: event.target.value } : item))} placeholder="Enter provider name" />
                        </div>
                        <div>
                          <label style={{ ...styles.label, marginBottom: 4 }}>CONTACT PERSON</label>
                          <input style={{ ...styles.input, padding: "8px 9px", fontSize: 11 }} value={current.providerContactPerson || ""} onChange={(event) => updateField("serviceCapabilities", currentCapabilities.map((item) => item.serviceKey === capability.key ? { ...item, providerContactPerson: event.target.value } : item))} placeholder="Optional" />
                        </div>
                        <div>
                          <label style={{ ...styles.label, marginBottom: 4 }}>MOBILE / WHATSAPP</label>
                          <input style={{ ...styles.input, padding: "8px 9px", fontSize: 11 }} value={current.providerMobile || ""} onChange={(event) => updateField("serviceCapabilities", currentCapabilities.map((item) => item.serviceKey === capability.key ? { ...item, providerMobile: event.target.value } : item))} placeholder="Optional" />
                        </div>
                        <div>
                          <label style={{ ...styles.label, marginBottom: 4 }}>EMAIL</label>
                          <input type="email" style={{ ...styles.input, padding: "8px 9px", fontSize: 11 }} value={current.providerEmail || ""} onChange={(event) => updateField("serviceCapabilities", currentCapabilities.map((item) => item.serviceKey === capability.key ? { ...item, providerEmail: event.target.value } : item))} placeholder="Optional" />
                        </div>
                      </div>}
                      {current.provisionMode === "arranged_by_supplier" && <p style={{ ...styles.muted, margin: 0 }}>The supplier arranges this service. The actual operator may be unknown or undisclosed; no separate DMC record is required.</p>}
                      {current.provisionMode === "direct_provider" && <p style={{ ...styles.muted, margin: 0 }}>The supplier directly provides or operates this service.</p>}
                    </div>}
                  </div>
                );
              })}
            </div>
            <p style={{ ...styles.muted, margin: "9px 0 0" }}>DMC registration and linking will be handled separately. An unlinked capability can still be selected in a sourcing query.</p>
          </div>

          </div>
          <div id="supplier-form-section-properties" className="orbitz-supplier-form-section orbitz-supplier-form-section--properties" hidden={supplierFormViewMode==="section" && activeSupplierFormSection!=="properties"}>
          <div style={{ marginTop: 16, padding: 12, border: "1px solid #DCE5F0", borderRadius: 10, background: "linear-gradient(180deg,#F1F5FF 0%,#FFFFFF 100%)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div>
                <h4 style={{ margin: 0, color: "#173B70", fontSize: 13, textAlign: "left" }}>＋ LINK EXISTING HOTEL PROPERTIES</h4>
                <p style={{ ...styles.muted, margin: "4px 0 0" }}>Select one or more properties already registered in Hotel Property Master. Changes are saved with this supplier form.</p>
              </div>
              <strong style={{ color: "#173B70", fontSize: 12 }}>{formLinkedPropertyIds.length} SELECTED</strong>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 7, margin: "9px 0 8px" }}>
              <OrbitzSelect style={{ ...styles.input, height: 36, padding: "6px 9px", fontSize: 12 }} value={propertyCategory} onChange={(e) => setPropertyCategory(e.target.value)}>
                <option value="all">All Categories</option>
                {propertyCategoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}
              </OrbitzSelect>
              <OrbitzSelect style={{ ...styles.input, height: 36, padding: "6px 9px", fontSize: 12 }} value={propertyMarket} onChange={(e) => {
                setPropertyMarket(e.target.value);
                setPropertyCountry("all"); setPropertyState("all"); setPropertyCity("all");
              }}>
                <option value="all">All Markets</option>
                <option value="domestic">Domestic</option>
                <option value="international">International</option>
              </OrbitzSelect>
              {propertyMarket !== "domestic" ? (
                <OrbitzSelect style={{ ...styles.input, height: 36, padding: "6px 9px", fontSize: 12 }} value={propertyCountry} onChange={(e) => {
                  setPropertyCountry(e.target.value); setPropertyState("all"); setPropertyCity("all");
                }}>
                  <option value="all">All Countries</option>
                  {propertyCountryOptions.map((country) => <option key={country} value={country}>{country}</option>)}
                </OrbitzSelect>
              ) : null}
              <OrbitzSelect style={{ ...styles.input, height: 36, padding: "6px 9px", fontSize: 12 }} value={propertyState} onChange={(e) => {
                setPropertyState(e.target.value); setPropertyCity("all");
              }}>
                <option value="all">All States / Provinces</option>
                {propertyStateOptions.map((state) => <option key={state} value={state}>{state}</option>)}
              </OrbitzSelect>
              <OrbitzSelect style={{ ...styles.input, height: 36, padding: "6px 9px", fontSize: 12 }} value={propertyCity} onChange={(e) => setPropertyCity(e.target.value)}>
                <option value="all">All Cities</option>
                {propertyCityOptions.map((city) => <option key={city} value={city}>{city}</option>)}
              </OrbitzSelect>
              <input style={{ ...styles.input, height: 36, padding: "6px 9px", fontSize: 12 }} placeholder="Search Property ID or name..." value={propertySearch} onChange={(e) => setPropertySearch(e.target.value)} />
              <button type="button" style={{ ...styles.secondary, height: 36, padding: "6px 10px", fontSize: 12, whiteSpace: "nowrap" }} onClick={() => {
                setPropertyCategory("all");
                setPropertyMarket("all");
                setPropertyCountry("all");
                setPropertyState("all");
                setPropertyCity("all");
                setPropertySearch("");
              }}>↻ Refresh / Reset</button>
            </div>
            {formPropertyOptions.length === 0 ? <p style={styles.muted}>No registered properties match this search.</p> :
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 8, maxHeight: 240, overflowY: "auto", padding: 2 }}>
                {formPropertyOptions.map((property) => {
                  const checked = formLinkedPropertyIds.includes(property.id);
                  return <label key={property.id} style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: 10, border: `1px solid ${checked ? "#8BB7E8" : "#E2E8F0"}`, borderRadius: 8, background: checked ? "#EFF6FF" : "#FFFFFF", cursor: "pointer" }}>
                    <input type="checkbox" checked={checked} onChange={() => toggleFormProperty(property.id)} style={{ marginTop: 2 }} />
                    <span><strong style={{ display: "block", color: "#173B70", fontSize: 12 }}>{property.propertyId || "No Property ID"} — {property.propertyName || "Unnamed Property"}</strong><span style={{ display: "block", color: "#64748B", fontSize: 11, marginTop: 3 }}>{[property.categoryLabel, property.city, property.stateProvince, property.country].filter(Boolean).join(" · ")}</span></span>
                  </label>;
                })}
              </div>}
            <p style={{ ...styles.muted, margin: "9px 0 0" }}>Unchecking a previously linked property removes only the supplier-property link. Neither master record is deleted.</p>
          </div>
          </div>
          <div id="supplier-form-section-records" className="orbitz-supplier-form-section orbitz-supplier-form-section--records" hidden={supplierFormViewMode==="section" && activeSupplierFormSection!=="records"}>
          <div style={{ marginTop: 16, padding: 14, border: "1px solid #C7D2FE", borderRadius: 10, background: "linear-gradient(135deg,#EEF2FF 0%,#FFFFFF 75%)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
              <div style={{ minWidth: 220, textAlign: "left" }}>
                <h4 style={{ margin: 0, color: "#3730A3", fontSize: 13, fontWeight: 900, textAlign: "left" }}>＋ LINK EXISTING SUPPLIER MASTER RECORDS</h4>
                <p style={{ ...styles.muted, margin: "4px 0 0" }}>Optionally connect this Hotel Supplier to one or more individual records from the DMC / Supplier Master.</p>
              </div>
              <span style={{ padding: "5px 9px", borderRadius: 20, background: "#E0E7FF", color: "#3730A3", fontSize: 10, fontWeight: 900 }}>{formLinkedSupplierMasterIds.length} SELECTED</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginTop: 12 }}>
              {[
                { value: "all", label: "ALL ELIGIBLE" },
                { value: "transport", label: "TRANSPORT / TRANSFER" },
                { value: "activities", label: "ACTIVITIES" },
                { value: "other", label: "OTHER" },
              ].map((option) => {
                const active = supplierMasterCategoryFilter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setSupplierMasterCategoryFilter(option.value)}
                    style={{
                      border: `1px solid ${active ? "#4F46E5" : "#CBD5E1"}`,
                      background: active ? "linear-gradient(135deg,#4338CA,#6366F1)" : "#FFFFFF",
                      color: active ? "#FFFFFF" : "#475569",
                      borderRadius: 20,
                      padding: "7px 12px",
                      fontSize: 10,
                      fontWeight: 900,
                      letterSpacing: ".25px",
                      cursor: "pointer",
                    }}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <div style={{ marginTop: 10 }}>
              <input
                style={{ ...styles.input, background: "#FFFFFF" }}
                value={supplierMasterSearch}
                onChange={(event) => setSupplierMasterSearch(event.target.value)}
                placeholder="Search within selected category by company name or Supplier ID..."
              />
            </div>
            {loadingSupplierMasterOptions ? (
              <p style={{ ...styles.muted, margin: "10px 0 0" }}>Loading eligible Supplier Master records...</p>
            ) : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 8, marginTop: 10, maxHeight: 250, overflowY: "auto", paddingRight: 3 }}>
                  {filteredSupplierMasterOptions
                    .map((supplier) => {
                      const checked = formLinkedSupplierMasterIds.includes(supplier.id);
                      return (
                        <div key={supplier.id} style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: 10, border: `1px solid ${checked ? "#818CF8" : "#E2E8F0"}`, borderRadius: 8, background: checked ? "#E0E7FF" : "#FFFFFF" }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleFormSupplierMaster(supplier.id)}
                            aria-label={`Link ${supplier.companyName || "supplier"}`}
                            style={{ marginTop: 2, cursor: "pointer", flex: "0 0 auto" }}
                          />
                          <span style={{ minWidth: 0 }}>
                            <strong style={{ display: "block", color: "#312E81", fontSize: 12 }}>{supplier.companyName || "Unnamed Supplier"}</strong>
                            <span style={{ display: "block", color: "#64748B", fontSize: 11, marginTop: 3 }}>{supplier.supplierId || "No Supplier ID"} · {(supplier.categories || []).join(", ")}</span>
                          </span>
                        </div>
                      );
                    })}
                  {filteredSupplierMasterOptions.length === 0 && <div style={{ gridColumn: "1 / -1", padding: 12, textAlign: "center", color: "#64748B", background: "#FFFFFF", border: "1px dashed #CBD5E1", borderRadius: 8 }}>No eligible Supplier Master records found in this category.</div>}
                </div>
                {formExistingSupplierMasterLinks.some((link) => link.isActive !== false && !eligibleSupplierMasterRecords.some((supplier) => supplier.id === link.supplierMasterDocId)) && (
                  <p style={{ color: "#B45309", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 7, padding: 9, fontSize: 11, margin: "9px 0 0" }}>
                    One or more previously linked records are no longer eligible (for example, their category now includes DMC). They will be unlinked when you save this form.
                  </p>
                )}
              </>
            )}
            <p style={{ ...styles.muted, margin: "9px 0 0" }}>DMC-category records are never shown here, including records that also have Transport, Activities or Other. Unlinking removes only this relationship; neither supplier master record is deleted.</p>
          </div>
          </div>
          <div className="orbitz-supplier-action-group orbitz-glass-action-surface" style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 16, marginTop: 20, padding: supplierFormViewMode === "full" ? "12px 14px" : "13px 0 0", borderTop: "1px solid #DCE5EC", position: supplierFormViewMode === "full" ? "sticky" : "relative", bottom: supplierFormViewMode === "full" ? 0 : "auto", zIndex: supplierFormViewMode === "full" ? 30 : 1, background: supplierFormViewMode === "full" ? "rgba(255,255,255,.97)" : "transparent", border: supplierFormViewMode === "full" ? "1px solid #DCE5EC" : "none", borderRadius: supplierFormViewMode === "full" ? 10 : 0, boxShadow: supplierFormViewMode === "full" ? "0 -5px 18px rgba(25,48,62,.09)" : "none", backdropFilter: supplierFormViewMode === "full" ? "blur(8px)" : "none" }}>
            <button type="button" className="orbitz-supplier-editorial-action orbitz-supplier-secondary-action" onClick={() => setView(selected ? "details" : "directory")}>CANCEL</button>
            <span className="orbitz-supplier-action-divider" aria-hidden="true" />
            <button disabled={saving} type="submit" className="orbitz-supplier-editorial-action orbitz-supplier-primary-action">{saving ? "SAVING..." : selected ? "SAVE CHANGES" : "SAVE SUPPLIER"}</button>
          </div>
        </form>
      </div>}

      {view === "details" && selected && <>
        <div className="orbitz-supplier-details-fullscreen" style={{
          position:"relative",isolation:"isolate",overflow:"hidden",width:"100%",maxWidth:"100%",
          minHeight:"calc(100vh - 172px)",boxSizing:"border-box",padding:12,borderRadius:16,
          display:"flex",flexDirection:"column",gap:12,
          background:"linear-gradient(135deg,rgba(225,241,255,.82),rgba(240,247,255,.72) 48%,rgba(224,241,255,.82))",
          border:"1px solid rgba(255,255,255,.72)",
        }}>
          <div aria-hidden="true" className="orbitz-supplier-fullscreen-collage" style={{
            position:"absolute",inset:0,zIndex:0,display:"grid",overflow:"hidden",
            gridTemplateColumns:supplierCollageCategories.length<=1?"1fr":"minmax(0,1.5fr) minmax(0,1fr)",
            gridTemplateRows:supplierCollageCategories.length<=2?"1fr":"repeat(2,minmax(0,1fr))",
            gap:4,opacity:.34,filter:"saturate(1.08)",
          }}>
            {supplierCollageCategories.map((category,index)=>(
              <div key={`page-${category}-${index}`} style={{
                gridColumn:supplierCollageCategories.length<=1?"1 / -1":(index===0?"1":"2"),
                gridRow:supplierCollageCategories.length<=1?"1":(index===0?`1 / span ${Math.min(2,supplierCollageCategories.length-1)}`:`${index}`),
                minWidth:0,minHeight:0,backgroundImage:`url("${getSupplierCategoryImage(category)}")`,
                backgroundSize:"cover",backgroundPosition:"center",
              }}/>
            ))}
          </div>
          <div aria-hidden="true" style={{position:"absolute",inset:0,zIndex:0,pointerEvents:"none",background:"linear-gradient(115deg,rgba(239,247,255,.82),rgba(236,246,255,.58) 48%,rgba(235,245,255,.72))"}}/>
          <style>{`
            .orbitz-supplier-details-fullscreen > *:not(.orbitz-supplier-fullscreen-collage) { position:relative; z-index:1; }
            .orbitz-supplier-details-fullscreen > div[style*="styles.panel"] { background:transparent !important; }
            .orbitz-supplier-details-lower-grid { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.12fr); gap:14px; align-items:stretch; }
            .orbitz-supplier-details-lower-grid > section { min-width:0; }
            @media(max-width:900px) {
              .orbitz-supplier-details-fullscreen { min-height:calc(100vh - 145px) !important; padding:8px !important; }
              .orbitz-supplier-details-lower-grid { grid-template-columns:minmax(0,1fr) !important; }
            }
          `}</style>
        <div style={{ ...styles.panel, padding: 0, background:"transparent",border:"none",boxShadow:"none",margin:0 }}>
          <div className="orbitz-supplier-identity-card" style={{
            position:"relative", isolation:"isolate", overflow:"hidden",
            display:"flex", flexDirection:"column", width:"100%", maxWidth:"100%",
            minWidth:0, boxSizing:"border-box", borderRadius:16,
            padding:"22px 24px 16px", gap:14,
            background:"rgba(224,238,255,.30)", border:"1px solid rgba(255,255,255,.72)",
          }}>
            <div aria-hidden="true" style={{
              position:"absolute",left:0,top:12,bottom:12,width:2,zIndex:5,
              borderRadius:"0 3px 3px 0",
              background:"linear-gradient(180deg,#39C6C8 0%,#3989D8 52%,#8A6BE8 100%)",
              boxShadow:"0 0 7px rgba(63,153,205,.28)",
              pointerEvents:"none"
            }}/>
            <div aria-hidden="true" className="orbitz-supplier-category-mosaic" style={{
              position:"absolute", zIndex:0, inset:0,
              display:"grid",
              gridTemplateColumns:supplierCollageCategories.length<=1 ? "1fr" : "minmax(0,1.7fr) minmax(0,1fr)",
              gridTemplateRows:supplierCollageCategories.length<=2 ? "1fr" : "repeat(2,minmax(0,1fr))",
              gridAutoFlow:"row", gap:5, overflow:"hidden",
              WebkitMaskImage:"linear-gradient(90deg,transparent 0%,rgba(0,0,0,.12) 15%,rgba(0,0,0,.78) 42%,#000 64%)",
              maskImage:"linear-gradient(90deg,transparent 0%,rgba(0,0,0,.12) 15%,rgba(0,0,0,.78) 42%,#000 64%)",
            }}>
              {supplierCollageCategories.map((category,index)=>(
                <div key={`${category}-${index}`} title={category} style={{
                  gridColumn:supplierCollageCategories.length<=1 ? "1 / -1" : (index===0 ? "1" : "2"),
                  gridRow:supplierCollageCategories.length<=1 ? "1" : (index===0 ? `1 / span ${Math.min(2,supplierCollageCategories.length-1)}` : `${index}`),
                  minWidth:0,minHeight:0,overflow:"hidden",backgroundImage:`url("${getSupplierCategoryImage(category)}")`,
                  backgroundSize:"cover",backgroundPosition:"center",borderRadius:index===0?0:8,
                }}/>
              ))}
            </div>
            <div aria-hidden="true" style={{
              position:"absolute",inset:0,zIndex:1,pointerEvents:"none",
              background:"linear-gradient(90deg,rgba(239,246,255,.91) 0%,rgba(239,246,255,.84) 26%,rgba(239,246,255,.62) 43%,rgba(239,246,255,.27) 59%,rgba(239,246,255,.04) 76%,rgba(239,246,255,0) 100%)"
            }}/>
            <div className="orbitz-supplier-hero-status" style={{position:"absolute",top:14,right:14,zIndex:4,display:"inline-flex",alignItems:"center",gap:6,padding:"7px 12px",borderRadius:22,background:selected.isActive===false?"rgba(255,240,217,.96)":"rgba(220,252,231,.96)",color:selected.isActive===false?"#A65308":"#166534",fontSize:11,fontWeight:950,border:"1px solid rgba(255,255,255,.9)",boxShadow:"0 3px 12px rgba(20,45,75,.12)"}}>
              <SupplierActionIcon name="status" size={15}/>{selected.isActive===false?"INACTIVE":"ACTIVE"}
            </div>
            <div className="orbitz-supplier-hero-content" style={{position:"relative",zIndex:2,width:"min(100%,68%)",minWidth:0,display:"flex",flexDirection:"column",gap:13}}>
              <div style={{display:"flex",alignItems:"center",gap:9,flexWrap:"wrap"}}>
                <span style={{fontSize:10,fontWeight:950,letterSpacing:".55px",color:"#526783"}}>SUPPLIER ID</span>
                <span style={{fontSize:16,fontWeight:950,color:"#173B70",padding:"5px 10px",borderRadius:8,background:"rgba(255,255,255,.48)",border:"1px solid rgba(137,166,205,.35)"}}>{selected.supplierId}</span>

              </div>
              <div style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:10}}>
                <div style={{minWidth:0,flex:"0 1 auto"}}>
                  <h2 style={{margin:0,color:"#102D4B",fontSize:27,lineHeight:1.15,fontWeight:950,overflowWrap:"anywhere"}}>{selected.companyName}</h2>
                  <div style={{marginTop:4,color:"#496887",fontSize:12,fontWeight:750}}>Registered {originalSupplierCategory || selected.supplierType || "Supplier"} Partner</div>
                </div>
                {originalSupplierCategory && <span style={{display:"inline-flex",alignItems:"center",gap:6,padding:"7px 11px",borderRadius:22,background:"rgba(31,111,219,.92)",color:"#FFFFFF",fontSize:11,fontWeight:900,border:"1px solid rgba(255,255,255,.75)"}}><SupplierActionIcon name="building" size={15}/>{originalSupplierCategory}</span>}
                {supplierCollageCategories.filter((c)=>c!==originalSupplierCategory).slice(0,2).map((category)=>(
                  <span key={category} style={{display:"inline-flex",alignItems:"center",gap:6,padding:"7px 11px",borderRadius:22,background:"rgba(13,148,92,.92)",color:"#FFFFFF",fontSize:11,fontWeight:900,border:"1px solid rgba(255,255,255,.75)"}}><SupplierActionIcon name="layers" size={15}/>{category}</span>
                ))}
              </div>
              <div className="orbitz-supplier-hero-facts" style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:"10px 16px",paddingTop:12,borderTop:"1px solid rgba(91,126,169,.28)"}}>
                {[
                  ["market","MARKET",selected.market],
                  ["layers","ADDITIONAL SERVICES",supplierServiceLabels.length?supplierServiceLabels.join(", "):""],
                  ["pin","LOCATION",[selected.city,selected.stateProvince,selected.country].filter(Boolean).join(", ")],
                  ["user","CONTACT PERSON",selected.contactPerson],
                  ["phone","MOBILE",selected.mobile],
                  ["whatsapp","WHATSAPP",selected.whatsapp],
                  ["mail","EMAIL",selected.email],
                  ["globe","WEBSITE",selected.website],
                  ["building","OFFICE ADDRESS",selected.officeAddress],
                  ["status","TAX REGISTRATION",selected.taxRegistration],
                ].filter(([,label,value])=>Boolean(value)).map(([icon,label,value])=>(
                  <div key={label} style={{display:"flex",alignItems:"flex-start",gap:8,minWidth:0}}>
                    <span style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:30,height:30,flex:"0 0 30px",borderRadius:50,background:"rgba(255,255,255,.62)",color:label==="WHATSAPP"?"#0A9B57":"#0876C9",border:"1px solid rgba(255,255,255,.72)"}}><SupplierActionIcon name={icon} size={17}/></span>
                    <span style={{display:"flex",flexDirection:"column",alignItems:"flex-start",textAlign:"left",alignSelf:"flex-start",minWidth:0,width:"100%",gap:2}}>
                      <span style={{fontSize:10,fontWeight:1000,letterSpacing:".55px",color:"#173B60",textShadow:"0 1px 1px rgba(255,255,255,.88)",display:"inline-block",width:"fit-content",padding:"2px 5px",marginLeft:-5,borderRadius:4,background:"rgba(245,249,255,.48)",textAlign:"left"}}>{label}</span>
                      <span style={{fontSize:12,fontWeight:850,lineHeight:1.35,color:"#102D4B",overflowWrap:"anywhere",textAlign:"left",alignSelf:"flex-start",width:"100%"}}>{value}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="orbitz-supplier-hero-inline-sections" style={{position:"relative",zIndex:2,width:"min(100%,68%)",minWidth:0,display:"grid",gridTemplateColumns:"minmax(0,.9fr) minmax(0,1.1fr)",gap:8}}>
              {Array.isArray(selected.serviceCapabilities) && selected.serviceCapabilities.length > 0 && (
                <div style={{minWidth:0,padding:"5px 2px 4px 0",background:"transparent",border:"none",boxShadow:"none"}}>
                  <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:9}}>
                    <span style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:30,height:30,flex:"0 0 30px",borderRadius:9,background:"rgba(18,91,151,.13)",color:"#075B9B",boxShadow:"inset 0 0 0 1px rgba(255,255,255,.65)"}}><SupplierActionIcon name="layers" size={18}/></span>
                    <strong style={{fontSize:11,letterSpacing:".45px",fontWeight:1000,color:"#173B60",textShadow:"0 1px 2px rgba(255,255,255,.95)"}}>ADDITIONAL SERVICE CAPABILITIES</strong>
                  </div>
                  <div style={{display:"flex",flexDirection:"column",gap:7}}>
                    {selected.serviceCapabilities.map((capability)=>(
                      <div key={capability.serviceKey} style={{display:"flex",alignItems:"flex-start",gap:8,color:"#153F32",fontSize:11,fontWeight:900,lineHeight:1.4,textShadow:"0 1px 2px rgba(255,255,255,.95)"}}>
                        <span style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:22,height:22,flex:"0 0 22px",borderRadius:50,background:"rgba(22,163,74,.16)",color:"#08763D"}}><SupplierActionIcon name="status" size={14}/></span>
                        <span>{capabilityLabel(capability.serviceKey)} <span style={{color:"#166534",fontWeight:850}}>· {capability.verificationStatus==="supplier_confirmed"?"Supplier confirmed":"Not verified"}</span></span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div style={{minWidth:0,padding:"5px 0 4px 2px",background:"transparent",border:"none",boxShadow:"none"}}>
                <div className="orbitz-supplier-coverage-heading" style={{display:"flex",alignItems:"center",justifyContent:"flex-start",gap:3,marginBottom:9,minWidth:0,width:"100%",textAlign:"left"}}>
                  <span style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:22,height:22,flex:"0 0 22px",borderRadius:7,background:"rgba(9,111,116,.16)",color:"#087579",boxShadow:"inset 0 0 0 1px rgba(255,255,255,.72)"}}><SupplierActionIcon name="pin" size={16}/></span>
                  <strong style={{display:"block",flex:"0 1 auto",minWidth:0,maxWidth:"100%",margin:0,padding:0,textAlign:"left",alignSelf:"center",fontSize:10,letterSpacing:".2px",lineHeight:1.22,fontWeight:1000,color:"#102B49",textShadow:"0 1px 2px rgba(255,255,255,1),0 0 1px rgba(255,255,255,.9)",overflowWrap:"anywhere"}}>OPERATING LOCATIONS & ACCOMMODATION COVERAGE</strong>
                </div>
                <div style={{display:"flex",flexDirection:"column",gap:8}}>
                  {getSupplierCoverageEntries(selected).map((entry,index)=>{
                    const cats=Array.isArray(entry?.supplierTypes)?entry.supplierTypes.filter(Boolean):[];
                    const loc=getCoverageLocationLabel(entry);
                    const market=entry?.market||selected.market||"Domestic";
                    return <div key={`${loc}-${index}`} style={{
                      display:"flex",alignItems:"flex-start",gap:8,minWidth:0,
                      color:"#102B49",fontSize:11,fontWeight:950,lineHeight:1.45,
                      padding:"4px 8px",borderLeft:"3px solid #087579",borderRadius:"0 6px 6px 0",
                      background:"linear-gradient(90deg,rgba(239,248,255,.78),rgba(239,248,255,.42) 72%,rgba(239,248,255,.12))",
                      textShadow:"0 1px 2px rgba(255,255,255,.98),0 0 1px rgba(255,255,255,.8)",
                      overflowWrap:"anywhere",wordBreak:"normal",minWidth:0
                    }}>
                      <span>{[loc,market,cats.join(" / ")].filter(Boolean).join(" · ")}</span>
                    </div>;
                  })}
                </div>
              </div>
            </div>
            <style>{`
              @media (max-width: 760px) {
                .orbitz-supplier-identity-card { padding:16px 14px 13px !important; }
                .orbitz-supplier-category-mosaic { opacity:.62 !important; }
                .orbitz-supplier-hero-content { width:100% !important; padding-top:34px !important; }
                .orbitz-supplier-hero-status { top:9px !important; right:9px !important; }
                .orbitz-supplier-hero-facts { grid-template-columns:repeat(2,minmax(0,1fr)) !important; gap:10px 12px !important; }
                .orbitz-supplier-hero-inline-sections { width:100% !important; grid-template-columns:minmax(0,1fr) !important; }
                .orbitz-supplier-coverage-heading strong { max-width:100% !important; }
                .orbitz-supplier-details-action-row { justify-content:stretch !important; }
                .orbitz-supplier-details-action-surface { width:100% !important; max-width:100% !important; justify-content:flex-start !important; flex-wrap:wrap !important; gap:10px !important; padding:11px 13px !important; border-radius:14px !important; }
              }
              @media (max-width: 430px) {
                .orbitz-supplier-hero-facts { grid-template-columns:minmax(0,1fr) !important; }
              }
            `}</style>
          </div>
          {selected.notes && <div style={{ marginTop: 13, padding: 12, background: "#F5F8FC", border: "1px solid #E2EAF4", borderRadius: 9 }}><div style={{ display: "inline-block", padding: "4px 8px", borderRadius: 5, background: "#E8EFF9", color: "#365779", fontSize: 10, fontWeight: 900 }}>NOTES</div><div style={{ marginTop: 7, whiteSpace: "pre-wrap", color: "#17324D", fontWeight: 650 }}>{selected.notes}</div></div>}
        </div>

        <div className="orbitz-supplier-details-lower-grid">
        <section style={{
          position:"relative",overflow:"hidden",padding:"16px 16px 16px 18px",margin:0,border:"1px solid rgba(255,255,255,.86)",borderLeft:"none",
          borderRadius:16,background:"linear-gradient(135deg,rgba(232,245,255,.78),rgba(255,255,255,.62))",
          boxShadow:"0 8px 24px rgba(32,83,133,.10),inset 0 1px 0 rgba(255,255,255,.92)",
          backdropFilter:"blur(16px) saturate(145%)",WebkitBackdropFilter:"blur(16px) saturate(145%)",
        }}>
          <span aria-hidden="true" style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:"linear-gradient(180deg,#25A6C8 0%,#4778D8 52%,#8B65D8 100%)",opacity:.9}}/>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15, color: "#173B70", fontWeight: 900 }}>ADDITIONAL SERVICES (LINKED SUPPLIER MASTER RECORDS)</h3>
              <p style={{ ...styles.muted, margin: "5px 0 0" }}>Individual non-DMC records connected to this Hotel Supplier.</p>
            </div>
            <span style={{ color: "#173B70", fontWeight: 950, fontSize: 13 }}>{linkedSupplierMasterRecords.filter((row) => !row.ineligibleSupplierMasterRecord && !row.missingSupplierMasterRecord).length} LINKED</span>
          </div>
          {loadingLinkedSupplierMasterRecords ? (
            <p style={styles.muted}>Loading linked Supplier Master records...</p>
          ) : linkedSupplierMasterRecords.length === 0 ? (
            <p style={{ ...styles.muted, padding: 12, textAlign: "center" }}>No Supplier Master records are currently linked to this supplier.</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 9 }}>
              {linkedSupplierMasterRecords.map((row) => {
                const warning = row.ineligibleSupplierMasterRecord || row.missingSupplierMasterRecord;
                return (
                  <div key={row.linkId || row.id} style={{ padding: "11px 12px", border: `1px solid ${warning ? "#F2C7A5" : "#D8E4F3"}`, borderRadius: 9, background: warning ? "#FFF8F1" : "#FFFFFF", minWidth: 0, textAlign: "left" }}>
                    <div style={{ color: "#173B70", fontSize: 12, fontWeight: 900, overflowWrap: "anywhere", textAlign: "left" }}>{row.companyName || row.supplierMasterName || "Supplier record unavailable"}</div>
                    <div style={{ marginTop: 5, color: "#526783", fontSize: 11, fontWeight: 750, textAlign: "left" }}>{row.supplierId || row.supplierMasterId || "No Supplier ID"}</div>
                    {!warning && <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 8 }}>
                      {(row.categories || []).map((category) => <span key={category} style={{ padding: "3px 7px", borderRadius: 20, background: "#EAF2FF", color: "#24518B", fontSize: 10, fontWeight: 850 }}>{category}</span>)}
                    </div>}
                    {warning && <div style={{ marginTop: 7, color: "#A34B12", fontSize: 10, fontWeight: 800 }}>{row.missingSupplierMasterRecord ? "Linked Supplier Master record no longer exists." : "This record now has a DMC category and is not eligible for linking."}</div>}
                  </div>
                );
              })}
            </div>
          )}
          <p style={{ ...styles.muted, margin: "10px 0 0" }}>Manage these relationships through Edit Supplier. Unlinking does not delete either supplier record. DMC-category records are excluded.</p>
        </section>
        <section style={{
          position:"relative",overflow:"hidden",padding:"16px 16px 16px 18px",margin:0,border:"1px solid rgba(255,255,255,.86)",borderLeft:"none",
          borderRadius:16,background:"linear-gradient(135deg,rgba(242,239,255,.76),rgba(255,255,255,.62))",
          boxShadow:"0 8px 24px rgba(65,56,125,.10),inset 0 1px 0 rgba(255,255,255,.92)",
          backdropFilter:"blur(16px) saturate(145%)",WebkitBackdropFilter:"blur(16px) saturate(145%)",
        }}>
          <span aria-hidden="true" style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:"linear-gradient(180deg,#8B65D8 0%,#4778D8 55%,#25A6C8 100%)",opacity:.9}}/>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
            <div style={{ flex: "1 1 auto", minWidth: 220, textAlign: "left" }}>
              <h3 style={{ margin: 0, fontSize: 15, color: "#173B70", fontWeight: 900, textAlign: "left" }}>LINKED PROPERTIES</h3>
              <p style={{ ...styles.muted, margin: "5px 0 0" }}>Properties associated with this supplier. Manage these relationships through Add Supplier or Edit Supplier.</p>
            </div>
            <span style={{ color: "#173B70", fontWeight: 950, fontSize: 13 }}>{links.length} LINKED</span>
          </div>

          <style>{`
            @media (max-width: 850px) {
              .orbitz-linked-property-filters { grid-template-columns: repeat(2,minmax(0,1fr)) !important; }
              .orbitz-linked-property-search { grid-column: 1 / -1 !important; }
            }
            .orbitz-linked-property-table th,
            .orbitz-linked-property-table td { min-width:0 !important; }
            .orbitz-linked-property-value { display:block !important; width:100% !important; max-width:100% !important; white-space:normal !important; overflow-wrap:anywhere !important; }
            @media (max-width: 520px) {
              .orbitz-linked-property-filters { grid-template-columns: minmax(0,1fr) !important; }
              .orbitz-linked-property-search { grid-column: auto !important; }
              .orbitz-linked-property-table th { font-size:8px !important; padding:7px 2px !important; }
              .orbitz-linked-property-value { font-size:9px !important; padding:4px 3px !important; }
            }
          `}</style>
          <div className="orbitz-linked-property-filters" style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 7, marginBottom: 10 }}>
            <input className="orbitz-linked-property-search" style={{ ...styles.input, height: 36, padding: "6px 9px", fontSize: 12, gridColumn: "span 2" }} placeholder="Search Property ID, name or location..." value={linkedSearch} onChange={(e) => setLinkedSearch(e.target.value)} />
            <OrbitzSelect style={{ ...styles.input, height: 36, padding: "6px 9px", fontSize: 12 }} value={linkedCategory} onChange={(e) => setLinkedCategory(e.target.value)}>
              <option value="all">All Categories</option>
              {linkedCategoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}
            </OrbitzSelect>
            <OrbitzSelect style={{ ...styles.input, height: 36, padding: "6px 9px", fontSize: 12 }} value={linkedMarket} onChange={(e) => { setLinkedMarket(e.target.value); setLinkedCountry("all"); setLinkedState("all"); setLinkedCity("all"); }}>
              <option value="all">All Markets</option><option value="Domestic">Domestic</option><option value="International">International</option>
            </OrbitzSelect>
            {linkedMarket !== "Domestic" && <OrbitzSelect style={{ ...styles.input, height: 36, padding: "6px 9px", fontSize: 12 }} value={linkedCountry} onChange={(e) => { setLinkedCountry(e.target.value); setLinkedState("all"); setLinkedCity("all"); }}>
              <option value="all">All Countries</option>{linkedCountryOptions.map((country) => <option key={country} value={country}>{country}</option>)}
            </OrbitzSelect>}
            <OrbitzSelect style={{ ...styles.input, height: 36, padding: "6px 9px", fontSize: 12 }} value={linkedState} onChange={(e) => { setLinkedState(e.target.value); setLinkedCity("all"); }}>
              <option value="all">All States / Provinces</option>{linkedStateOptions.map((state) => <option key={state} value={state}>{state}</option>)}
            </OrbitzSelect>
            <OrbitzSelect style={{ ...styles.input, height: 36, padding: "6px 9px", fontSize: 12 }} value={linkedCity} onChange={(e) => setLinkedCity(e.target.value)}>
              <option value="all">All Cities</option>{linkedCityOptions.map((city) => <option key={city} value={city}>{city}</option>)}
            </OrbitzSelect>
            <button type="button" style={{ ...styles.secondary, height: 36, padding: "6px 10px", fontSize: 12, color: "#174A91", borderColor: "#B7CBE6", fontWeight: 850 }} onClick={resetLinkedPropertyFilters}>↻ Refresh / Reset</button>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "0 0 8px", color: "#64748B", fontSize: 11 }}>
            <span>Showing {filteredLinkedRows.length} of {links.length} linked properties</span>
          </div>
          {loadingLinks ? <p style={styles.muted}>Loading linked properties...</p> : links.length === 0 ? <p style={{ ...styles.muted, padding: 12, textAlign: "center" }}>No properties are currently linked to this supplier.</p> : filteredLinkedRows.length === 0 ? <p style={{ ...styles.muted, padding: 18, textAlign: "center" }}>No linked properties match these filters.</p> :
            <div className="orbitz-linked-property-table-wrap" style={{width:"100%",maxWidth:"100%",minWidth:0,overflowX:"hidden"}}>
              <table className="orbitz-linked-property-table" style={{ width: "100%", maxWidth:"100%", borderCollapse: "separate", borderSpacing: "0 5px", minWidth: 0, tableLayout: "fixed" }}>
                <colgroup><col style={{width:"19%"}}/><col style={{width:"21%"}}/><col style={{width:"19%"}}/><col style={{width:"25%"}}/><col style={{width:"16%"}}/></colgroup>
                <thead><tr style={{ background: "#EAF0F8" }}>{["PROPERTY ID", "PROPERTY", "CATEGORY", "LOCATION", "ACTION"].map((label) => <th key={label} style={{ padding: "9px 4px", fontSize: 9, fontWeight: 950, color: "#244667", textAlign: "center", verticalAlign: "middle", borderRight: "1px solid #D6E0EC",overflowWrap:"anywhere" }}>{label}</th>)}</tr></thead>
                <tbody>{filteredLinkedRows.map((row) => {
                  const location = [row.displayCity, row.displayState, row.displayCountry].filter(Boolean).join(", ") || "—";
                  const capsule = { display: "inline-block", maxWidth: "100%", padding: "7px 11px", borderRadius: 6, background: "#F1F5FA", border: "1px solid #E1E9F2", color: "#17324D", fontWeight: 750, lineHeight: 1.35, whiteSpace: "normal", overflowWrap: "anywhere", boxSizing: "border-box" };
                  return <tr key={row.id} style={{ background: "#FFFFFF" }}>
                    <td style={{ padding: "4px 3px", textAlign: "center", verticalAlign: "middle",overflowWrap:"anywhere" }}><span className="orbitz-linked-property-value" style={{ ...capsule, color: "#174A91", fontWeight: 900,padding:"5px 6px",fontSize:10 }}>{row.displayPropertyId || "—"}</span></td>
                    <td style={{ padding: "4px 3px", textAlign: "center", verticalAlign: "middle",overflowWrap:"anywhere" }}><span className="orbitz-linked-property-value" style={{...capsule,padding:"5px 6px",fontSize:10}}>{row.displayPropertyName || "—"}</span></td>
                    <td style={{ padding: "4px 3px", textAlign: "center", verticalAlign: "middle",overflowWrap:"anywhere" }}><span className="orbitz-linked-property-value" style={{...capsule,padding:"5px 6px",fontSize:10}}>{row.displayCategory || "—"}</span></td>
                    <td style={{ padding: "4px 3px", textAlign: "center", verticalAlign: "middle",overflowWrap:"anywhere" }}><span className="orbitz-linked-property-value" style={{...capsule,padding:"5px 6px",fontSize:10}}>{location}</span></td>
                    <td style={{ padding: "4px 3px", textAlign: "center", verticalAlign: "middle" }}>
                      <button
                        type="button"
                        onClick={() => {
                          const property = properties.find((item) => item.id === row.propertyDocId);
                          if (!property) {
                            setError("The linked Hotel Property record could not be found in Hotel Master.");
                            return;
                          }
                          if (typeof onViewLinkedProperty !== "function") {
                            setError("Property details navigation is not available.");
                            return;
                          }
                          onViewLinkedProperty(property, selected?.id);
                        }}
                        style={{
                          border: "1px solid #B7CBE6", borderRadius: 6,
                          background: "#EAF2FF", color: "#174A91",
                          padding: "5px 8px", fontSize: 9, fontWeight: 900,
                          cursor: "pointer", whiteSpace: "nowrap",
                        }}
                      >
                        VIEW
                      </button>
                    </td>
                  </tr>;
                })}</tbody>
              </table>
            </div>}
        </section>
        </div>
        </div>

      </>}
      {queryHistoryOpen && <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setQueryHistoryOpen(false); }} style={{ position: "fixed", inset: 0, zIndex: 1250, display: "flex", alignItems: "center", justifyContent: "center", padding: "2vh 2vw", background: "rgba(15,23,42,.66)", backdropFilter: "blur(3px)" }}>
        <section style={{ width: "min(1240px, 97vw)", height: "92vh", maxHeight: "92vh", overflow: "hidden", display: "flex", flexDirection: "column", borderRadius: 14, background: "#F7F9FC", boxShadow: "0 24px 75px rgba(0,0,0,.30)" }}>
          <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "17px 21px", color: "#FFFFFF", background: "linear-gradient(105deg,#172F59,#263E78 55%,#4B4695)" }}>
            <div><div style={{ fontSize: 15, fontWeight: 950, letterSpacing: ".5px" }}>SUPPLIER QUERY HISTORY</div><div style={{ marginTop: 4, fontSize: 10, opacity: .88 }}>Individual and Common sourcing enquiries · Communication tracking</div></div>
            <button type="button" onClick={() => setQueryHistoryOpen(false)} aria-label="Close Query History" style={{ border: "1px solid rgba(255,255,255,.4)", borderRadius: 7, padding: "7px 10px", color: "#FFFFFF", background: "transparent", cursor: "pointer" }}>✕</button>
          </header>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 9, padding: "12px 14px", background: "#FFFFFF", borderBottom: "1px solid #E4E8F2" }}>
            {(() => {
              const total = queryHistoryRecords.length;
              const opened = queryHistoryRecords.reduce((count, record) => count + (record.supplierSnapshots || []).reduce((n, supplier) => n + (supplier.communications || []).filter((item) => String(item.status || "").toUpperCase() !== "SENT").length, 0), 0);
              const sent = queryHistoryRecords.reduce((count, record) => count + (record.supplierSnapshots || []).reduce((n, supplier) => n + (supplier.communications || []).filter((item) => String(item.status || "").toUpperCase() === "SENT").length, 0), 0);
              const suppliers = queryHistoryRecords.reduce((count, record) => count + (record.supplierSnapshots || []).length, 0);
              return [
                ["TOTAL QUERIES", total, "#EAF1FF", "#214A87"],
                ["SUPPLIERS CONTACTED", suppliers, "#EFF6FF", "#245A78"],
                ["OPENED / PENDING", opened, "#FFF7E8", "#98621A"],
                ["MARKED SENT", sent, "#EAF8F0", "#23734A"],
              ].map(([label, value, background, color]) => <div key={label} style={{ minWidth: 0, padding: "10px 12px", borderRadius: 8, background, border: "1px solid #E5EAF2" }}><div style={{ color: "#64748B", fontSize: 9, fontWeight: 900, letterSpacing: ".35px" }}>{label}</div><div style={{ color, fontSize: 21, fontWeight: 950, lineHeight: 1.25, marginTop: 3 }}>{value}</div></div>);
            })()}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(220px,1.6fr) repeat(3,minmax(135px,1fr)) auto", gap: 8, padding: 12, background: "#FFFFFF", borderBottom: "1px solid #E4E8F2" }}>
            <input value={queryHistorySearch} onChange={(e) => setQueryHistorySearch(e.target.value)} placeholder="Search ID, destination, supplier, email or mobile" style={{ ...styles.input, minWidth: 0 }} />
            <OrbitzSelect value={queryHistoryType} onChange={(e) => setQueryHistoryType(e.target.value)} style={{ ...styles.input, minWidth: 0 }}><option value="ALL">All query types</option><option value="INDIVIDUAL">Individual Query</option><option value="COMMON">Common Query</option></OrbitzSelect>
            <OrbitzSelect value={queryHistoryChannel} onChange={(e) => setQueryHistoryChannel(e.target.value)} style={{ ...styles.input, minWidth: 0 }}><option value="ALL">All channels</option><option value="WHATSAPP">WhatsApp</option><option value="EMAIL">Email</option></OrbitzSelect>
            <OrbitzSelect value={queryHistoryStatus} onChange={(e) => setQueryHistoryStatus(e.target.value)} style={{ ...styles.input, minWidth: 0 }}><option value="ALL">All statuses</option><option value="OPENED">Opened / Pending</option><option value="SENT">Sent</option></OrbitzSelect>
            <button type="button" onClick={() => {
              setQueryHistorySearch("");
              setQueryHistoryType("ALL");
              setQueryHistoryChannel("ALL");
              setQueryHistoryStatus("ALL");
              setExpandedHistoryRecords({});
              openQueryHistory();
            }} style={{ ...styles.secondary, whiteSpace: "nowrap" }}>↻ REFRESH</button>
          </div>
          <style>{`
            @media (max-width: 760px) {
              .orbitz-supplier-query-card-header {
                grid-template-columns: minmax(0, 1fr) !important;
                row-gap: 12px !important;
              }
              .orbitz-supplier-query-card-header > div:nth-child(3) {
                grid-column: 1 !important;
                grid-row: 3 !important;
                margin-left: 0 !important;
                padding-left: 0 !important;
                padding-top: 12px !important;
                border-left: 0 !important;
                border-top: 1px solid #CBD5DF !important;
              }
            }
          `}</style>
          <div style={{ overflow: "auto", padding: 14, flex: 1 }}>
            {queryHistoryLoading ? <div style={{ padding: 28, textAlign: "center", color: "#64748B" }}>Loading query history…</div> : (() => {
              const term = queryHistorySearch.trim().toLowerCase();
              const records = queryHistoryRecords.filter((record) => {
                const suppliers = record.supplierSnapshots || [];
                const communications = suppliers.flatMap((supplier) => supplier.communications || []);
                const searchText = [
                  record.id, record.queryDraft?.city, record.queryDraft?.stateProvince, record.queryDraft?.country,
                  ...suppliers.flatMap((supplier) => [supplier.companyName, supplier.supplierId, supplier.mobile, supplier.whatsapp, supplier.email])
                ].join(" ").toLowerCase();
                const statusMatch = queryHistoryStatus === "ALL" || communications.some((item) => queryHistoryStatus === "SENT" ? String(item.status || "").toUpperCase() === "SENT" : String(item.status || "").toUpperCase() !== "SENT");
                const channelMatch = queryHistoryChannel === "ALL" || communications.some((item) => String(item.channel || "").toUpperCase() === queryHistoryChannel);
                return (queryHistoryType === "ALL" || record.queryType === queryHistoryType) && (!term || searchText.includes(term)) && statusMatch && channelMatch;
              });
              const readableLabel = (key) => String(key).replace(/([A-Z])/g, " $1").replace(/[_-]/g, " ").replace(/\s+/g, " ").trim().replace(/^./, (letter) => letter.toUpperCase());
              const displayValue = (value) => {
                if (value === null || value === undefined || value === "") return "—";
                if (typeof value === "boolean") return value ? "Yes" : "No";
                if (Array.isArray(value)) return value.length ? value.map((item) => typeof item === "object" ? Object.entries(item || {}).map(([key, val]) => `${readableLabel(key)}: ${displayValue(val)}`).join(" · ") : String(item)).join(", ") : "—";
                if (typeof value === "object") return Object.entries(value).filter(([, item]) => item !== "" && item !== null && item !== undefined).map(([key, item]) => `${readableLabel(key)}: ${displayValue(item)}`).join(" · ") || "—";
                return String(value);
              };
              // Shared by query-card headers and communication history rows.
              // Keep this at the Query History render scope so JSX outside detailGrid can access it.
              const formatHistoryDateTime = (value) => {
                if (!value) return "Date unavailable";
                const date = new Date(value);
                if (Number.isNaN(date.getTime())) return "Date unavailable";
                const datePart = `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
                const timePart = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });
                return `${datePart}, ${timePart}`;
              };
              const detailGrid = (data, generatedMessage = "", queryType = "COMMON", selectedServices = []) => {
                const message = String(generatedMessage || "").toLowerCase();
                const normalize = (value) => String(value || "").replace(/([A-Z])/g, " $1").replace(/[_-]/g, " ").replace(/[^a-z0-9 ]/gi, " ").replace(/\s+/g, " ").trim().toLowerCase();
                const isEmpty = (value) => value === "" || value === null || value === undefined
                  || (Array.isArray(value) && value.length === 0)
                  || (typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0);
                const formatDateValue = (value, fieldKey = "") => {
                  if (value === null || value === undefined || value === "") return value;
                  const key = String(fieldKey || "").replace(/[^a-z]/gi, "").toLowerCase();
                  const text = String(value).trim();
                  const looksLikeDateField = /(date|checkin|checkout|arrival|departure|validuntil|validity)/.test(key);
                  if (!looksLikeDateField && !/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(text)) return value;
                  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})(.*)$/);
                  if (iso) return `${iso[3]}-${iso[2]}-${iso[1]}${iso[4] || ""}`;
                  const parsed = new Date(value);
                  if (Number.isNaN(parsed.getTime())) return value;
                  return `${String(parsed.getDate()).padStart(2, "0")}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${parsed.getFullYear()}`;
                };
                const formatValue = (value, fieldKey = "") => {
                  value = formatDateValue(value, fieldKey);
                  if (value === null || value === undefined || value === "") return "—";
                  if (typeof value === "boolean") return value ? "Yes" : "No";
                  if (Array.isArray(value)) {
                    if (!value.length) return "—";
                    return value.map((item) => typeof item === "object" && item !== null
                      ? Object.entries(item).filter(([, val]) => !isEmpty(val)).map(([key, val]) => `${readableLabel(key)}: ${formatValue(val, key)}`).join("  |  ")
                      : String(item)).filter(Boolean).join("\n");
                  }
                  if (typeof value === "object") {
                    return Object.entries(value).filter(([, item]) => !isEmpty(item))
                      .map(([key, item]) => `${readableLabel(key)}: ${formatValue(item, key)}`).join("\n") || "—";
                  }
                  return String(value);
                };
                const individualServiceMap = {
                  hotel: ["hotel", "hotels"],
                  homestay: ["homestay", "homestays"],
                  resort: ["resort", "resorts"],
                  villa: ["villa", "villas"],
                  safariCamp: ["safaricamp", "safaricamps", "safaritentedcamp", "safaritentedcamps"],
                  safariLodge: ["safarilodge", "safarilodges"],
                  guestHouse: ["guesthouse", "guesthouses"],
                  servicedApartment: ["servicedapartment", "servicedapartments"],
                  boutiqueStay: ["boutiquestay", "boutiquestays"],
                  hostel: ["hostel", "hostels"],
                  otherAccommodation: ["otheraccommodation"],
                  transport: ["transport", "transfers", "transporttransfers"],
                  activities: ["activities", "sightseeing", "activitiessightseeing"],
                  otherGround: ["otherground", "othergroundservices"],
                };
                const selectedKeys = new Set((Array.isArray(selectedServices) ? selectedServices : [])
                  .map(normalize).filter(Boolean));
                const allowedIndividualKeys = Object.entries(individualServiceMap)
                  .filter(([, aliases]) => aliases.some((alias) => selectedKeys.has(alias) || [...selectedKeys].some((selected) => selected.includes(alias) || alias.includes(selected))))
                  .map(([key]) => key);
                const entries = Object.entries(data || {}).filter(([key, value]) => {
                  if (["id", "createdAtServer", "updatedAt", "createdAt", "createdBy", "market", "country", "stateProvince", "city", "services", "accommodationTypes", "selectedServices"].includes(key) || isEmpty(value)) return false;
                  if (queryType === "INDIVIDUAL") {
                    if (key === "otherAccommodationTemplateValues") return selectedKeys.has("otheraccommodation") && !isEmpty(value);
                    if (!allowedIndividualKeys.includes(key)) return false;
                  }
                  if (queryType === "COMMON" || !message) return true;
                  const label = normalize(readableLabel(key));
                  const nestedText = normalize(formatValue(value));
                  return (label.length > 2 && message.includes(label)) || (nestedText.length > 2 && nestedText.split(" ").some((part) => part.length > 3 && message.includes(part)));
                });

                if (!entries.length) return queryType === "COMMON"
                  ? <div style={{ color: "#64748B", fontSize: 11, padding: "6px 2px" }}>No additional structured requirement fields are available for this enquiry.</div>
                  : <div style={{ color: "#64748B", fontSize: 11, padding: "10px 8px" }}>No separate requirement fields were saved for this enquiry. See the generated message below.</div>;

                const fieldCard = (key, value) => <div key={key} style={{ minWidth: 0, padding: "9px 11px", borderRadius: 7, background: "#FFFFFF", border: "1px solid #DCE5EF", display: "grid", gap: 5, alignContent: "start" }}>
                  <div style={{ color: "#475569", fontSize: 10, fontWeight: 900, textTransform: "uppercase", letterSpacing: ".25px", textAlign: "left" }}>{readableLabel(key)}</div>
                  <div style={{ color: "#172B4D", fontSize: 12, fontWeight: 650, lineHeight: 1.55, overflowWrap: "anywhere", whiteSpace: "pre-wrap", textAlign: "left" }}>{formatValue(value, key)}</div>
                </div>;

                return <div style={{ display: "grid", gap: 10 }}>
                  {entries.map(([key, value]) => {
                    const isGroup = value && typeof value === "object" && !Array.isArray(value);
                    if (!isGroup) return <section key={key} style={{ display: "grid", gap: 7 }}>
                      <div style={{ color: "#173B70", fontSize: 12, fontWeight: 950, textAlign: "left", padding: "2px 0" }}>{readableLabel(key).toUpperCase()}</div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,220px),1fr))", gap: 8 }}>{fieldCard("Details", value)}</div>
                    </section>;

                    const fields = Object.entries(value).filter(([fieldKey, fieldValue]) =>
                      !["id", "key", "createdAt", "updatedAt"].includes(fieldKey) && !isEmpty(fieldValue)
                    );
                    const accommodationFieldOrder = [
                      "rooms", "adults", "children", "mealArrangement", "propertyStyle",
                      "checkIn", "checkOut", "checkin", "checkout", "arrivalDate", "departureDate",
                      "roomCategory", "roomType", "bedType", "extraBed", "childPolicy",
                    ];
                    const transferFieldOrder = [
                      "vehicleQuantity", "vehicleCategory", "pickupLocation", "pickupTime",
                      "dropLocation", "travelDate", "journeyDate", "remarks",
                    ];
                    const fieldOrder = /homestay|hotel|resort|villa|safari|guestHouse|servicedApartment|boutiqueStay|hostel|otherAccommodation/i.test(key)
                      ? accommodationFieldOrder
                      : /transport|transfer/i.test(key) ? transferFieldOrder : [];
                    if (fieldOrder.length) {
                      const rank = (fieldKey) => {
                        const index = fieldOrder.findIndex((item) => item.toLowerCase() === String(fieldKey).toLowerCase());
                        return index < 0 ? fieldOrder.length : index;
                      };
                      fields.sort((a, b) => rank(a[0]) - rank(b[0]));
                    }
                    if (!fields.length) return null;

                    // Use the exact itinerary heading from the corresponding
                    // accommodation form. Other field labels remain tied to their
                    // original form keys and retain the form's saved field sequence.
                    const itineraryHeadings = {
                      hotel: "OVERNIGHT ITINERARY",
                      homestay: "OVERNIGHT ITINERARY",
                      resort: "RESORT STAY ITINERARY",
                      villa: "VILLA STAY ITINERARY",
                      safariCamp: "CAMP STAY ITINERARY",
                      safariLodge: "LODGE STAY ITINERARY",
                      servicedApartment: "APARTMENT STAY ITINERARY",
                      guestHouse: "GUEST HOUSE STAY ITINERARY",
                      hostel: "HOSTEL STAY ITINERARY",
                      boutiqueStay: "BOUTIQUE STAY ITINERARY",
                      otherAccommodation: "STAY ITINERARY",
                    };
                    const itineraryHeading = itineraryHeadings[key];
                    const orderedFields = [...fields].sort(([a], [b]) => {
                      // The forms place the itinerary after occupancy / stay
                      // configuration fields and before special requirements.
                      const isItineraryA = a === "itinerary";
                      const isItineraryB = b === "itinerary";
                      if (isItineraryA === isItineraryB) return 0;
                      const specialPattern = /special|customRequirements|notes/i;
                      if (isItineraryA) return specialPattern.test(b) ? -1 : 1;
                      if (isItineraryB) return specialPattern.test(a) ? 1 : -1;
                      return 0;
                    });
                    return <section key={key} style={{ display: "grid", gap: 8, padding: "10px 11px", borderRadius: 8, background: "#F8FAFC", border: "1px solid #D9E3EF", borderLeft: "4px solid #4777B8" }}>
                      <div style={{ color: "#173B70", fontSize: 12, fontWeight: 950, textAlign: "left", letterSpacing: ".2px" }}>{readableLabel(key).toUpperCase()}</div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,220px),1fr))", gap: 8 }}>
                        {orderedFields.map(([fieldKey, fieldValue]) => fieldKey === "itinerary"
                          ? <div key={fieldKey} style={{ gridColumn: "1 / -1", display: "grid", gap: 6, padding: "9px 11px", borderRadius: 7, background: "#FFFFFF", border: "1px solid #DCE5EF" }}>
                              <div style={{ color: "#173B70", fontSize: 10, fontWeight: 950, textTransform: "uppercase", letterSpacing: ".25px", textAlign: "left" }}>{itineraryHeading || "ITINERARY"}</div>
                              <div style={{ display: "grid", gap: 7 }}>
                                {(Array.isArray(fieldValue) ? fieldValue : [fieldValue]).map((row, index) => {
                                  if (!row || typeof row !== "object") return <div key={index} style={{ color: "#172B4D", fontSize: 12, fontWeight: 650 }}>{String(row ?? "")}</div>;
                                  const rowFields = [
                                    ["destination", "DESTINATION"],
                                    ["nights", "NIGHTS"],
                                    ["checkIn", "CHECK-IN"],
                                    ["checkOut", "CHECK-OUT"],
                                    ["touristSpots", "TOURIST SPOTS"],
                                    ["customSpots", "OTHER SPOTS"],
                                  ].filter(([field]) => !isEmpty(row[field]));
                                  return <div key={index} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,150px),1fr))", gap: 7, padding: "7px 8px", background: "#F8FAFC", borderRadius: 6 }}>
                                    {rowFields.map(([field, label]) => <div key={field} style={{ display: "grid", gap: 3 }}>
                                      <div style={{ color: "#475569", fontSize: 9, fontWeight: 900 }}>{label}</div>
                                      <div style={{ color: "#172B4D", fontSize: 12, fontWeight: 650, lineHeight: 1.45 }}>{formatValue(row[field], field)}</div>
                                    </div>)}
                                  </div>;
                                })}
                              </div>
                            </div>
                          : fieldCard(fieldKey, fieldValue))}
                      </div>
                    </section>;
                  })}
                </div>;
              };
              return records.length ? <div style={{ display: "grid", gap: 10 }}>
                {records.map((record) => {
                  const suppliers = record.supplierSnapshots || [];
                  const location = [record.queryDraft?.city, record.queryDraft?.stateProvince, record.queryDraft?.country].filter(Boolean).join(", ") || "Location not specified";
                  const communicationItems = suppliers.flatMap((supplier) => (supplier.communications || []).map((communication, communicationIndex) => ({ supplier, communication, communicationIndex })));
                  // The card header and bottom action reflect only the latest attempt
                  // for each channel. The complete attempt history remains visible below.
                  const latestCommunicationByChannel = new Map();
                  communicationItems.forEach((item) => {
                    const channel = String(item.communication.channel || "").toUpperCase();
                    if (!channel) return;
                    const toMillis = (value) => {
                      if (value?.toDate) return value.toDate().getTime();
                      const parsed = value ? new Date(value).getTime() : 0;
                      return Number.isFinite(parsed) ? parsed : 0;
                    };
                    const current = latestCommunicationByChannel.get(channel);
                    if (!current || toMillis(item.communication.actedAt) >= toMillis(current.communication.actedAt)) {
                      latestCommunicationByChannel.set(channel, item);
                    }
                  });
                  const latestCommunicationItems = [...latestCommunicationByChannel.values()];
                  const flattenHistoryRevisionValues = (value, prefix = "", result = {}) => {
                    if (Array.isArray(value)) {
                      if (value.every((item) => item === null || typeof item !== "object")) {
                        result[prefix] = value.length ? value.join(", ") : "—";
                      } else {
                        value.forEach((item, index) => flattenHistoryRevisionValues(item, `${prefix}[${index + 1}]`, result));
                        if (!value.length) result[prefix] = "—";
                      }
                    } else if (value && typeof value === "object") {
                      const entries = Object.entries(value);
                      if (!entries.length) result[prefix] = "—";
                      else entries.forEach(([key, child]) => flattenHistoryRevisionValues(child, prefix ? `${prefix} › ${key}` : key, result));
                    } else {
                      result[prefix] = value === "" || value === null || value === undefined ? "—" : String(value);
                    }
                    return result;
                  };
                  const visibleRevisionCount = (record.editHistory || []).filter((revision) => {
                    const before = revision.before || {};
                    const after = revision.after || {};
                    const beforeFlat = flattenHistoryRevisionValues({ queryDraft: before.queryDraft || {}, requirements: before.requirements || {} });
                    const afterFlat = flattenHistoryRevisionValues({ queryDraft: after.queryDraft || {}, requirements: after.requirements || {} });
                    const hasFieldChanges = [...new Set([...Object.keys(beforeFlat), ...Object.keys(afterFlat)])]
                      .some((key) => beforeFlat[key] !== afterFlat[key]);
                    const hasMessageChange = String(before.generatedMessage || "") !== String(after.generatedMessage || "");
                    return hasFieldChanges || hasMessageChange;
                  }).length;
                  const isExpanded = !!expandedHistoryRecords[record.id];
                  const isIndividualQuery = record.queryType === "INDIVIDUAL";
                  const recordColorSeed = String(record.id || "").split("").reduce((sum, character) => sum + character.charCodeAt(0), 0);
                  const individualAccent = recordColorSeed % 2 === 0
                    ? { edge: "#B42345", deep: "#9F1838", tint: "rgba(180,35,69,.17)", soft: "rgba(180,35,69,.085)", shadow: "rgba(159,24,56,.20)" }
                    : { edge: "#D6336C", deep: "#B91F59", tint: "rgba(214,51,108,.17)", soft: "rgba(214,51,108,.085)", shadow: "rgba(185,31,89,.20)" };
                  const commonAccent = { edge: "#80627D", deep: "#60465F", tint: "rgba(96,70,95,.20)", soft: "rgba(96,70,95,.10)", shadow: "rgba(96,70,95,.18)" };
                  const cardAccent = isIndividualQuery ? individualAccent : commonAccent;
                  return <article key={record.id} style={{ border: "1px solid #D0D9E2", borderLeft: `5px solid ${record.queryType === "INDIVIDUAL" ? "#9A7435" : cardAccent.edge}`, borderBottom: `6px solid ${cardAccent.deep}`, borderRadius: 11, padding: 13, background: `linear-gradient(90deg,${cardAccent.tint} 0%,${cardAccent.soft} 28%,rgba(255,255,255,.45) 58%,#FFFFFF 100%)`, boxShadow: `0 4px 12px rgba(35,52,72,.09), 0 3px 0 ${cardAccent.shadow}`, marginBottom: 18 }}>
                    <div className="orbitz-supplier-query-card-header" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(245px,28%)", justifyItems: "stretch", alignItems: "stretch", gap: 0 }}>
                      <div style={{ minWidth: 0, gridColumn: "1", gridRow: "1" }}>
                        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: 10, rowGap: 6, textAlign: "left" }}>
                          <span style={{ display: "inline-flex", alignItems: "center", padding: "6px 10px", borderRadius: 6, background: isIndividualQuery ? "#00665F" : "#60465F", border: `1px solid ${isIndividualQuery ? "#004E49" : "#503A50"}`, color: "#FFFFFF", fontSize: 9, fontWeight: 950, letterSpacing: ".35px", boxShadow: "inset 0 1px 0 rgba(255,255,255,.12)" }}>
                            {record.queryType === "INDIVIDUAL" ? "INDIVIDUAL QUERY" : "COMMON QUERY"}
                          </span>
                          <span style={{ color: "#263B53", fontSize: 12, fontWeight: 900 }}>
                            {suppliers[0]?.companyName || "Unnamed supplier"}
                          </span>
                          {suppliers[0] && Array.isArray(suppliers[0].matchedServices) && suppliers[0].matchedServices.length > 0 && (() => {
                            const serviceLabels = suppliers[0].matchedServices.flatMap((item) => {
                              const key = typeof item === "string" ? item : item?.key;
                              if (key === "Accommodation") {
                                const savedTypes = item?.accommodationTypes || [];
                                const fallbackTypes = record.requirements?.accommodationTypes || record.queryDraft?.accommodationTypes || [];
                                return (savedTypes.length ? savedTypes : fallbackTypes).filter(Boolean);
                              }
                              return key ? [key] : [];
                            });
                            return serviceLabels.length > 0 && <>
                              <span aria-hidden="true" style={{ width: 1, height: 18, background: "#D2D9E2" }} />
                              <span style={{ color: "#66509A", fontSize: 11, fontWeight: 750, lineHeight: 1.4 }}>Services: {serviceLabels.join(", ")}</span>
                            </>;
                          })()}
                          {suppliers[0] && <>
                            {suppliers[0].supplierId && <>
                              <span aria-hidden="true" style={{ width: 1, height: 18, background: "#D2D9E2" }} />
                              <span style={{ color: "#95621E", fontSize: 10, fontWeight: 800 }}>ID: {suppliers[0].supplierId}</span>
                            </>}
                            {suppliers[0].mobile && <>
                              <span aria-hidden="true" style={{ width: 1, height: 18, background: "#D2D9E2" }} />
                              <span style={{ color: "#34734D", fontSize: 10, fontWeight: 800 }}>Mobile: {suppliers[0].mobile}</span>
                            </>}
                            {suppliers[0].email && <>
                              <span aria-hidden="true" style={{ width: 1, height: 18, background: "#D2D9E2" }} />
                              <span style={{ color: "#426783", fontSize: 10, fontWeight: 800 }}>Email: {suppliers[0].email}</span>
                            </>}
                          </>}
                        </div>
                        <div style={{ marginTop: 7, display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: 9, rowGap: 4, textAlign: "left" }}>
                          <span style={{ color: "#243B53", fontSize: 13, fontWeight: 900 }}>{location}</span>
                          <span aria-hidden="true" style={{ width: 1, height: 17, background: "#C7D0D9" }} />
                          <span style={{ color: "#657384", fontSize: 10, fontWeight: 750, letterSpacing: ".1px" }}>{formatHistoryDateTime(record.createdAt)}</span>
                        </div>
                        <div style={{ marginTop: 7, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 7, textAlign: "left" }}>
                          {latestCommunicationItems.map(({ communication }, statusIndex) => {
                            const status = String(communication.status || "").toUpperCase();
                            const isSent = status === "SENT";
                            const isFailed = status === "FAILED";
                            const statusLabel = isSent ? "SENT" : isFailed ? "FAILED" : status || "UNKNOWN";
                            const statusColor = isSent ? { background: "#EAF8F0", border: "#B9E3C9", color: "#176B43" } : isFailed ? { background: "#FFF0F0", border: "#F0C4C4", color: "#A33B3B" } : { background: "#FFF7E8", border: "#F0D9A8", color: "#8A5A12" };
                            return <span key={`top-status-${communication.channel}-${statusIndex}`} style={{ display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: 5, padding: "4px 7px", borderRadius: 6, background: statusColor.background, border: `1px solid ${statusColor.border}`, color: statusColor.color, fontSize: 9, fontWeight: 950 }}>
                              <span>{String(communication.channel || "").toUpperCase()} · {statusLabel}</span>
                              <span style={{ color: "#64748B", fontWeight: 650 }}>{formatHistoryDateTime(communication.actedAt)}{communication.actedBy ? ` · ${communication.actedBy}` : ""}</span>
                            </span>;
                          })}
                          {Array.isArray(record.editHistory) && record.editHistory.length > 0 && <>
                            <span aria-hidden="true" style={{ width: 1, height: 17, background: "#AAB4C0", margin: "0 2px" }} />
                            <span style={{ display: "inline-flex", alignItems: "center", padding: "4px 7px", borderRadius: 6, background: "#F1F3F5", border: "1px solid #D8DEE5", color: "#45515E", fontSize: 9, fontWeight: 950, whiteSpace: "nowrap" }}>QUERY UPDATED · {visibleRevisionCount} REVISION{visibleRevisionCount === 1 ? "" : "S"}</span>
                          </>}
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", gap: 7, flexWrap: "wrap", width: "100%", marginTop: 1, gridColumn: "1", gridRow: "2" }}>
                        <button type="button" onClick={() => setExpandedHistoryRecords((current) => ({ ...current, [record.id]: !current[record.id] }))} style={{ border: "1px solid #C9D4E1", borderRadius: 999, padding: "7px 12px", color: "#3E5873", background: isExpanded ? "#E7EBF0" : "#EDF2F7", fontSize: 9, fontWeight: 900, whiteSpace: "nowrap", cursor: "pointer" }}>{isExpanded ? "HIDE DETAILS ⌃" : "VIEW DETAILS ⌄"}</button>
                        <button type="button" onClick={() => openIndividualQueryEditor(record, "DETAILS")} style={{ border: "1px solid #D0DCE9", borderRadius: 999, padding: "7px 12px", color: "#365C82", background: "#F0F4F8", fontSize: 9, fontWeight: 900, whiteSpace: "nowrap", cursor: "pointer" }}>EDIT QUERY DETAILS</button>
                        <button type="button" onClick={() => openIndividualQueryEditor(record, "MESSAGE")} style={{ border: "1px solid #DED6EA", borderRadius: 999, padding: "7px 12px", color: "#69558D", background: "#F5F2F8", fontSize: 9, fontWeight: 900, whiteSpace: "nowrap", cursor: "pointer" }}>UPDATE MESSAGE</button>
                        <button type="button" onClick={async () => {
                          const confirmed = window.confirm(`Delete this ${record.queryType === "INDIVIDUAL" ? "Individual" : "Common"} Query and its saved communication history? This cannot be undone.`);
                          if (!confirmed) return;
                          try {
                            await deleteHotelSupplierQueryHistory(record.id);
                            setQueryHistoryRecords((current) => current.filter((item) => item.id !== record.id));
                            setExpandedHistoryRecords((current) => { const next = { ...current }; delete next[record.id]; return next; });
                            setNotice("Query history deleted.");
                          } catch (deleteError) {
                            console.error("Unable to delete supplier query history:", deleteError);
                            setNotice("Unable to delete query history. Please check Firestore permissions.");
                          }
                        }} style={{ border: "1px solid #E8CDCA", borderRadius: 999, padding: "7px 12px", color: "#A34E49", background: "#FBF3F2", fontSize: 9, fontWeight: 900, whiteSpace: "nowrap", cursor: "pointer" }}>DELETE</button>
                      </div>
                      <div style={{ gridColumn: "2", gridRow: "1 / span 2", minWidth: 0, marginLeft: 16, paddingLeft: 16, borderLeft: "1px solid #CBD5DF", display: "flex", alignItems: "center" }}>
                        <div style={{ width: "100%", minWidth: 0 }}>
                          <SupplierReplyWorkspace queryRecord={record} />
                        </div>
                      </div>
                    </div>
                    {isExpanded && <div style={{ display: "grid", gap: 10, marginTop: 12, paddingTop: 11, borderTop: "1px solid #E1E7ED", paddingBottom: 3 }}>
                      <section style={{ padding: 10, borderRadius: 8, border: "1px solid #E2E8F0", background: "#FFFFFF" }}>
                        <div style={{ color: "#173B70", fontSize: 10, fontWeight: 950, textAlign: "left", marginBottom: 8 }}>QUERY DETAILS & REQUIREMENTS</div>
                        {detailGrid(
                          record.queryType === "COMMON"
                            ? (() => {
                                const supplierSnapshot = suppliers[0] || {};
                                const matched = supplierSnapshot.matchedServices || [];
                                const matchedServiceKeys = matched.map((item) => typeof item === "string" ? item : item?.key).filter(Boolean);
                                const matchedAccommodationTypes = matched.flatMap((item) => {
                                  const key = typeof item === "string" ? item : item?.key;
                                  return key === "Accommodation" ? (item?.accommodationTypes || []) : [];
                                });
                                const composition = record.composition || {};
                                const output = {};
                                const accommodationOrder = [
                                  ["Hotels", "hotelQuery"], ["Homestays", "homestayQuery"], ["Resorts", "resortQuery"],
                                  ["Villas", "villaQuery"], ["Safari Camps / Tented Camps", "safariCampQuery"],
                                  ["Safari Lodges", "safariLodgeQuery"], ["Guest Houses", "guestHouseQuery"],
                                  ["Serviced Apartments", "servicedApartmentQuery"], ["Boutique Stays", "boutiqueStayQuery"],
                                  ["Hostels", "hostelQuery"], ["Other Accommodation", "otherAccommodationQuery"],
                                ];
                                const normalizeType = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "").replace(/s$/, "");
                                const selectedAccommodation = matchedAccommodationTypes.length
                                  ? matchedAccommodationTypes
                                  : (record.queryDraft?.accommodationTypes || record.requirements?.accommodationTypes || []);
                                accommodationOrder.forEach(([label, key]) => {
                                  if (!selectedAccommodation.some((type) => normalizeType(type) === normalizeType(label))) return;
                                  const value = composition.accommodationDetails?.[key]
                                    || record.requirements?.[key.replace("Query", "")];
                                  if (value && typeof value === "object" && Object.values(value).some((item) => item !== "" && item !== null && item !== undefined && (!Array.isArray(item) || item.length))) {
                                    const displayKey = key.replace("Query", "");
                                    output[displayKey] = value;
                                  }
                                });
                                if (selectedAccommodation.some((type) => normalizeType(type) === "otheraccommodation")) {
                                  if (!isEmpty(composition.otherAccommodationBaseDetails)) output.otherAccommodationBaseDetails = composition.otherAccommodationBaseDetails;
                                  if (!isEmpty(composition.otherAccommodationTemplateValues)) output.otherAccommodationTemplateValues = composition.otherAccommodationTemplateValues;
                                }
                                const serviceOrder = ["Transport / Transfers", "Activities / Sightseeing", "Other Ground Services"];
                                const serviceAliases = {
                                  "Transport / Transfers": ["transport", "transfers", "transporttransfers"],
                                  "Activities / Sightseeing": ["activities", "sightseeing", "activitiessightseeing"],
                                  "Other Ground Services": ["otherground", "othergroundservices"],
                                };
                                const normalizeService = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
                                const hasAccommodationMatch = matchedAccommodationTypes.length > 0;
                                const allowedBlockCategories = hasAccommodationMatch ? matchedAccommodationTypes : selectedAccommodation;
                                (composition.accommodationBlocks || []).forEach((block) => {
                                  if (!allowedBlockCategories.some((type) => normalizeType(type) === normalizeType(block.category))) return;
                                  serviceOrder.forEach((serviceLabel) => {
                                    if (!matchedServiceKeys.some((key) => normalizeService(key) === normalizeService(serviceLabel))) return;
                                    const blockServices = block.serviceRequirements || {};
                                    const blockKey = Object.keys(blockServices).find((key) =>
                                      serviceAliases[serviceLabel].includes(normalizeService(key))
                                    );
                                    const value = blockKey ? blockServices[blockKey] : null;
                                    if (value && typeof value === "object" && Object.values(value).some((item) => item !== "" && item !== null && item !== undefined && (!Array.isArray(item) || item.length))) {
                                      output[`${block.category} · ${serviceLabel}`] = value;
                                    }
                                  });
                                });
                                serviceOrder.forEach((serviceLabel) => {
                                  if (!matchedServiceKeys.some((key) => normalizeService(key) === normalizeService(serviceLabel))) return;
                                  // Accommodation-linked services are displayed in their category block above.
                                  // Showing the standalone copy as well duplicates the same transfer fields.
                                  if (matchedAccommodationTypes.length > 0) return;
                                  const alias = serviceAliases[serviceLabel];
                                  const key = Object.keys(composition.standaloneServices || {}).find((item) => alias.includes(normalizeService(item)));
                                  const value = key ? composition.standaloneServices[key] : null;
                                  if (value && typeof value === "object" && Object.values(value).some((item) => item !== "" && item !== null && item !== undefined && (!Array.isArray(item) || item.length))) {
                                    output[serviceLabel] = value;
                                  }
                                });
                                return output;
                              })()
                            : { ...(record.queryDraft || {}), ...(record.requirements || {}) },
                          suppliers.map((item) => item.generatedMessage || "").join("\\n"),
                          record.queryType,
                          suppliers[0]?.matchedServices || record.requirements?.selectedServices || record.queryDraft?.services || []
                        )}
                        {record.queryType === "COMMON" && !(Array.isArray(record.editHistory) && record.editHistory.length > 0) && suppliers.some((item) => String(item.generatedMessage || "").trim()) && (
                          <section style={{ marginTop: 10, padding: 10, borderRadius: 8, border: "1px solid #DCE5E0", background: "#F8FBF9", display: "grid", gap: 9 }}>
                            <div style={{ color: "#355C49", fontSize: 10, fontWeight: 950, textAlign: "left" }}>GENERATED ENQUIRY MESSAGES</div>
                            {suppliers.filter((item) => String(item.generatedMessage || "").trim()).map((item, messageIndex) => (
                              <details key={`${item.supplierDocId || item.supplierId || messageIndex}-generated-message`} style={{ border: "1px solid #DCE5E0", borderRadius: 7, background: "#FFFFFF", overflow: "hidden" }}>
                                <summary style={{ cursor: "pointer", listStylePosition: "inside", padding: "8px 10px", color: "#355C49", fontSize: 10, fontWeight: 900, textAlign: "left", background: "#EEF4F0" }}>
                                  {item.companyName || item.supplierName || `Supplier ${messageIndex + 1}`} · VIEW GENERATED MESSAGE
                                </summary>
                                <div style={{ padding: 10, maxHeight: 320, overflowY: "auto", whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "#263746", fontSize: 11, lineHeight: 1.6, fontWeight: 550, textAlign: "left" }}>
                                  {item.generatedMessage}
                                </div>
                              </details>
                            ))}
                          </section>
                        )}
                      </section>
                      <section aria-label="Communication delivery status" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 7, marginTop: 2, padding: "7px 9px", borderRadius: 7, background: "#F8FAFC", border: "1px solid #E4EAF1" }}>
                        {latestCommunicationItems.length
                          ? latestCommunicationItems.map(({ supplier, communication, communicationIndex }, index) => {
                              const status = String(communication.status || "").toUpperCase();
                              const isSent = status === "SENT";
                              const isFailed = status === "FAILED";
                              return <div key={`latest-action-${communication.channel}-${index}`} style={{ display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: 7 }}>
                                {!isSent && <button type="button" onClick={async () => { try { await markHotelSupplierCommunicationSent(record.id, supplier.supplierDocId, communicationIndex, auth.currentUser?.displayName || auth.currentUser?.email || auth.currentUser?.uid || null); const refreshed = await getHotelSupplierQueryHistory(); setQueryHistoryRecords(refreshed); } catch (markError) { console.error(markError); setNotice("Unable to update communication status."); } }} style={{ border: "1px solid #9AD7B5", borderRadius: 999, padding: "6px 10px", color: "#176B43", background: "#FFFFFF", fontSize: 9, fontWeight: 950, cursor: "pointer", whiteSpace: "nowrap" }}>MARK {String(communication.channel || "").toUpperCase()} AS SENT</button>}
                              </div>;
                            })
                          : <span style={{ color: "#94A3B8", fontSize: 9 }}>No communication activity recorded yet.</span>}
                      </section>
                      {Array.isArray(record.editHistory) && record.editHistory.length > 0 && (() => {
                        const flattenRevisionValues = (value, prefix = "", result = {}) => {
                          if (Array.isArray(value)) {
                            if (value.every((item) => item === null || typeof item !== "object")) {
                              result[prefix] = value.length ? value.join(", ") : "—";
                            } else {
                              value.forEach((item, index) => flattenRevisionValues(item, `${prefix}[${index + 1}]`, result));
                              if (!value.length) result[prefix] = "—";
                            }
                          } else if (value && typeof value === "object") {
                            const entries = Object.entries(value);
                            if (!entries.length) result[prefix] = "—";
                            else entries.forEach(([key, child]) => flattenRevisionValues(child, prefix ? `${prefix} › ${key}` : key, result));
                          } else {
                            result[prefix] = value === "" || value === null || value === undefined ? "—" : String(value);
                          }
                          return result;
                        };
                        const visibleRevisions = [...record.editHistory].reverse().filter((revision) => {
                          const before = revision.before || {};
                          const after = revision.after || {};
                          const commonRevisionValues = (snapshot) => {
                              const composition = snapshot.composition || {};
                              const requirements = snapshot.requirements || {};
                              const result = {};
                              const addObject = (value, prefix) => {
                                if (!value || typeof value !== "object" || Array.isArray(value)) return;
                                const flattened = flattenRevisionValues(value, prefix);
                                Object.entries(flattened).forEach(([key, val]) => {
                                  if (val !== "—" && val !== "") result[key] = val;
                                });
                              };
                              const categoryKeys = [
                                ["hotel", "hotelQuery"], ["homestay", "homestayQuery"], ["resort", "resortQuery"],
                                ["villa", "villaQuery"], ["safariCamp", "safariCampQuery"], ["safariLodge", "safariLodgeQuery"],
                                ["guestHouse", "guestHouseQuery"], ["servicedApartment", "servicedApartmentQuery"],
                                ["boutiqueStay", "boutiqueStayQuery"], ["hostel", "hostelQuery"], ["otherAccommodation", "otherAccommodationQuery"],
                              ];
                              categoryKeys.forEach(([requirementKey, compositionKey]) => {
                                const value = requirements[requirementKey] && Object.keys(requirements[requirementKey]).length
                                  ? requirements[requirementKey]
                                  : composition.accommodationDetails?.[compositionKey];
                                if (value && typeof value === "object") addObject(value, requirementKey);
                              });
                              const blocks = Array.isArray(requirements.accommodationBlocks) && requirements.accommodationBlocks.length
                                ? requirements.accommodationBlocks
                                : (composition.accommodationBlocks || []);
                              blocks.forEach((block) => {
                                Object.entries(block.serviceRequirements || {}).forEach(([service, value]) => {
                                  if (value && typeof value === "object") addObject(value, `${block.category || "Accommodation"} · ${service}`);
                                });
                              });
                              if (!blocks.length) addObject(composition.standaloneServices || {}, "standaloneServices");
                              return result;
                            };
                          const beforeFlat = record.queryType === "COMMON"
                            ? commonRevisionValues(before)
                            : flattenRevisionValues({ queryDraft: before.queryDraft || {}, requirements: before.requirements || {} });
                          const afterFlat = record.queryType === "COMMON"
                            ? commonRevisionValues(after)
                            : flattenRevisionValues({ queryDraft: after.queryDraft || {}, requirements: after.requirements || {} });
                          const hasFieldChanges = [...new Set([...Object.keys(beforeFlat), ...Object.keys(afterFlat)])]
                            .some((key) => beforeFlat[key] !== undefined && beforeFlat[key] !== "—" && afterFlat[key] !== undefined && afterFlat[key] !== "—" && beforeFlat[key] !== afterFlat[key]);
                          const hasMessageChange = String(before.generatedMessage || "") !== String(after.generatedMessage || "");

                          return hasFieldChanges || hasMessageChange;
                        });
                        if (!visibleRevisions.length) return null;
                        return <details style={{ border: "1px solid #D9E1E8", borderRadius: 8, overflow: "hidden", background: "#F8FAFB", textAlign: "left", marginTop: 2 }}>
                          <summary style={{ cursor: "pointer", listStylePosition: "inside", padding: "9px 13px", background: "linear-gradient(90deg,#E6EEE9 0%,#EEF3F0 42%,#F8FAF9 100%)", color: "#355C49", fontSize: 11, fontWeight: 950, letterSpacing: ".25px", textAlign: "left", display: "list-item", width: "100%", minWidth: 0, borderBottom: "1px solid #DCE5DF" }}>
                            UPDATED HISTORY · {visibleRevisions.length} REVISION{visibleRevisions.length === 1 ? "" : "S"}
                          </summary>
                          <div style={{ padding: "10px 12px 12px", textAlign: "left", background: "#F4F5F6", border: "1px solid #E0E3E7", borderTop: "none", borderRadius: "0 0 9px 9px" }}>
                            {visibleRevisions.map((revision, revisionIndex) => {
                              const before = revision.before || {};
                              const after = revision.after || {};
                              const revisionCardHeader = <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, padding: "5px 5px 10px", borderBottom: "1px solid #E4EAF0" }}>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ color: "#285B49", fontSize: 12, fontWeight: 950, lineHeight: 1.4, textAlign: "left" }}>
                                    {revision.editType === "MESSAGE" ? "MESSAGE UPDATED" : "QUERY DETAILS UPDATED"} · {formatHistoryDateTime(revision.editedAt)}
                                  </div>
                                  <div style={{ color: "#756653", fontSize: 11, fontWeight: 750, marginTop: 4, textAlign: "left" }}>By: {revision.editedBy || "Unknown user"}</div>
                                </div>
                                {isAdmin && <button type="button" title="Delete this revision" aria-label="Delete this revision" onClick={async () => {
                                  const originalRevisionIndex = record.editHistory.indexOf(revision);
                                  if (originalRevisionIndex < 0) return;
                                  const confirmed = window.confirm("Delete this revision from Edit History? The saved query details and supplier communication history will remain unchanged. This action cannot be undone.");
                                  if (!confirmed) return;
                                  try {
                                    const updatedEditHistory = record.editHistory.filter((_, index) => index !== originalRevisionIndex);
                                    await updateHotelSupplierQueryHistory(record.id, { editHistory: updatedEditHistory });
                                    setQueryHistoryRecords((current) => current.map((item) => item.id === record.id ? { ...item, editHistory: updatedEditHistory } : item));
                                    setNotice("Revision deleted. The saved query and communication history were preserved.");
                                  } catch (revisionDeleteError) {
                                    console.error("Unable to delete query revision:", revisionDeleteError);
                                    setNotice("Unable to delete this revision. Please check Firestore permissions.");
                                  }
                                }} style={{ flex: "0 0 auto", border: "1px solid #F2B8B5", borderRadius: 6, padding: "5px 8px", color: "#A52828", background: "#FFF1F0", fontSize: 9, fontWeight: 900, cursor: "pointer", whiteSpace: "nowrap" }}>DELETE REVISION</button>}
                              </div>;
                              const commonRevisionValues = (snapshot) => {
                              const composition = snapshot.composition || {};
                              const requirements = snapshot.requirements || {};
                              const result = {};
                              const addObject = (value, prefix) => {
                                if (!value || typeof value !== "object" || Array.isArray(value)) return;
                                const flattened = flattenRevisionValues(value, prefix);
                                Object.entries(flattened).forEach(([key, val]) => {
                                  if (val !== "—" && val !== "") result[key] = val;
                                });
                              };
                              const categoryKeys = [
                                ["hotel", "hotelQuery"], ["homestay", "homestayQuery"], ["resort", "resortQuery"],
                                ["villa", "villaQuery"], ["safariCamp", "safariCampQuery"], ["safariLodge", "safariLodgeQuery"],
                                ["guestHouse", "guestHouseQuery"], ["servicedApartment", "servicedApartmentQuery"],
                                ["boutiqueStay", "boutiqueStayQuery"], ["hostel", "hostelQuery"], ["otherAccommodation", "otherAccommodationQuery"],
                              ];
                              categoryKeys.forEach(([requirementKey, compositionKey]) => {
                                const value = requirements[requirementKey] && Object.keys(requirements[requirementKey]).length
                                  ? requirements[requirementKey]
                                  : composition.accommodationDetails?.[compositionKey];
                                if (value && typeof value === "object") addObject(value, requirementKey);
                              });
                              const blocks = Array.isArray(requirements.accommodationBlocks) && requirements.accommodationBlocks.length
                                ? requirements.accommodationBlocks
                                : (composition.accommodationBlocks || []);
                              blocks.forEach((block) => {
                                Object.entries(block.serviceRequirements || {}).forEach(([service, value]) => {
                                  if (value && typeof value === "object") addObject(value, `${block.category || "Accommodation"} · ${service}`);
                                });
                              });
                              if (!blocks.length) addObject(composition.standaloneServices || {}, "standaloneServices");
                              return result;
                            };
                              const beforeFlat = record.queryType === "COMMON"
                                ? commonRevisionValues(before)
                                : flattenRevisionValues({ queryDraft: before.queryDraft || {}, requirements: before.requirements || {} });
                              const afterFlat = record.queryType === "COMMON"
                                ? commonRevisionValues(after)
                                : flattenRevisionValues({ queryDraft: after.queryDraft || {}, requirements: after.requirements || {} });
                              const changedKeys = [...new Set([...Object.keys(beforeFlat), ...Object.keys(afterFlat)])]
                                .filter((key) => {
                                  const normalized = String(key).toLowerCase().replace(/\\s+/g, "");
                                  if (normalized.startsWith("querydraft") || normalized.includes("accommodationtypes")) return false;
                                  const revisedValue = afterFlat[key];
                                  return beforeFlat[key] !== undefined
                                    && beforeFlat[key] !== "—"
                                    && beforeFlat[key] !== revisedValue
                                    && revisedValue !== undefined
                                    && revisedValue !== "—"
                                    && revisedValue !== "";
                                });
                              const messageBefore = String(before.originalMessage || before.generatedMessage || before.supplierMessage || "");
                              const messageAfter = String(after.revisedMessage || after.generatedMessage || after.supplierMessage || after.supplierSnapshots?.[0]?.generatedMessage || "");
                              const messageChanged = messageBefore !== messageAfter;
                              return <div key={`revision-card-${revision.editedAt || revisionIndex}-${revisionIndex}`} style={{ marginBottom: 10, padding: 10, background: "#FFFFFF", border: "1px solid #D5E0EA", borderRadius: 8, textAlign: "left" }}>
                                {revisionCardHeader}
                                <details style={{ marginTop: 8, border: "1px solid #C9D9EE", borderRadius: 8, overflow: "hidden", textAlign: "left" }}>
                                <summary style={{ cursor: "pointer", listStylePosition: "inside", padding: "9px 12px", background: "linear-gradient(90deg,#E8E3DA 0%,#F0EDE7 48%,#FAF9F6 100%)", color: "#725B43", fontSize: 12, fontWeight: 950, textAlign: "left", borderBottom: "1px solid #DED7CB" }}>
                                  VIEW ORIGINAL & REVISED VALUES / MESSAGES
                                </summary>
                                <div style={{ padding: 10, textAlign: "left" }}>
                                  <div style={{ border: "1px solid #B9CBE0", borderRadius: 7, overflow: "hidden", textAlign: "left" }}>
                                    <div style={{ display: "grid", gridTemplateColumns: "minmax(150px,1.1fr) minmax(0,1fr) minmax(0,1fr)", gap: 0, background: "#075477", color: "#FFFFFF", fontSize: 11, fontWeight: 950, textAlign: "left" }}>
                                      <span style={{ padding: "9px 10px" }}>FIELD / REQUIREMENT</span><span style={{ padding: "9px 10px", borderLeft: "1px solid #FFFFFF55" }}>ORIGINAL VALUE</span><span style={{ padding: "9px 10px", borderLeft: "1px solid #FFFFFF55" }}>REVISED VALUE</span>
                                    </div>
                                    {changedKeys.length > 0 ? changedKeys.map((key, keyIndex) => <div key={key} style={{ display: "grid", gridTemplateColumns: "minmax(150px,1.1fr) minmax(0,1fr) minmax(0,1fr)", gap: 0, background: keyIndex % 2 ? "#EEF4FC" : "#FFFFFF", borderTop: "1px solid #D5E0EC", fontSize: 11, lineHeight: 1.45, textAlign: "left" }}>
                                      <span style={{ padding: "8px 10px", color: "#102A56", fontWeight: 900, overflowWrap: "anywhere" }}>{String(key)
                                        .replace(/^composition\\s*[›>]+\\s*/i, "")
                                        .replace(/^requirements\\s*[›>]+\\s*/i, "")
                                        .replace(/^(accommodationDetails|standaloneServices)\\s*[›>]+\\s*/i, "")
                                        .replace(/\\s*[›>]+\\s*/g, " › ")
                                        .replace(/\\b[a-z]/g, (letter) => letter.toUpperCase())}</span>
                                      <span style={{ padding: "8px 10px", borderLeft: "1px solid #D5E0EC", color: "#243B53", fontWeight: 700, overflowWrap: "anywhere" }}>{beforeFlat[key] ?? "—"}</span>
                                      <span style={{ padding: "8px 10px", borderLeft: "1px solid #D5E0EC", background: "#E9F9E8", color: "#123F87", fontWeight: 900, overflowWrap: "anywhere" }}>{afterFlat[key] ?? "—"}</span>
                                    </div>) : <div style={{ padding: "10px 12px", borderTop: "1px solid #D5E0EC", color: "#64748B", fontSize: 11, fontWeight: 650, textAlign: "left" }}>No field differences recorded for this revision.</div>}
                                  </div>
                                  {messageChanged && <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10, marginTop: 10, textAlign: "left" }}>
                                    <details style={{ minWidth: 0, border: "1px solid #AFC2D9", borderRadius: 7, overflow: "hidden", textAlign: "left" }}>
                                      <summary style={{ cursor: "pointer", padding: "9px 10px", color: "#123F87", background: "#F3F7FC", fontSize: 11, fontWeight: 950, textAlign: "left" }}>VIEW ORIGINAL MESSAGE</summary>
                                      <div style={{ padding: 10, maxHeight: 190, overflowY: "auto", whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "#172B4D", fontSize: 11, lineHeight: 1.5, fontWeight: 600, textAlign: "left" }}>{before.originalMessage || before.generatedMessage || before.supplierMessage || "—"}</div>
                                    </details>
                                    <details style={{ minWidth: 0, border: "1px solid #AFC2D9", borderRadius: 7, overflow: "hidden", textAlign: "left" }}>
                                      <summary style={{ cursor: "pointer", padding: "9px 10px", color: "#123F87", background: "#F3F7FC", fontSize: 11, fontWeight: 950, textAlign: "left" }}>VIEW REVISED MESSAGE</summary>
                                      <div style={{ padding: 10, maxHeight: 190, overflowY: "auto", whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "#172B4D", fontSize: 11, lineHeight: 1.5, fontWeight: 600, textAlign: "left" }}>{after.revisedMessage || after.generatedMessage || after.supplierMessage || after.supplierSnapshots?.[0]?.generatedMessage || "—"}</div>
                                    </details>
                                  </div>}
                                </div>
                                </details>
                              </div>;
                            })}
                          </div>
                        </details>;
                      })()}
                    </div>}
                  </article>;
                })}
              </div> : <div style={{ padding: 32, textAlign: "center", color: "#64748B", background: "#FFFFFF", border: "1px dashed #CBD5E1", borderRadius: 9 }}>No saved queries match these filters.</div>;
            })()}
          </div>
        </section>
      </div>}

      {individualQueryEditor && <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !individualQueryEditorSaving) setIndividualQueryEditor(null); }} style={{ position: "fixed", inset: 0, zIndex: 1400, display: "flex", alignItems: "center", justifyContent: "center", padding: "2vh 2vw", background: "rgba(15,23,42,.68)", backdropFilter: "blur(3px)" }}>
        <section role="dialog" aria-modal="true" aria-label={individualQueryEditorMode === "DETAILS" ? "Edit Supplier Query Details" : "Update Supplier Query Message"} style={{ width: "min(1120px, 96vw)", maxHeight: "92vh", overflow: "hidden", display: "flex", flexDirection: "column", borderRadius: 13, background: "#FFFFFF", boxShadow: "0 22px 70px rgba(0,0,0,.3)" }}>
          <header style={{ padding: "14px 18px", color: "#FFFFFF", background: "linear-gradient(105deg,#172F59,#263E78 55%,#4B4695)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <div style={{ textAlign: "left" }}><div style={{ fontSize: 14, fontWeight: 950, textAlign: "left" }}>{individualQueryEditorMode === "DETAILS" ? "EDIT QUERY DETAILS" : "UPDATE ENQUIRY MESSAGE"}</div><div style={{ fontSize: 10, opacity: .85, marginTop: 3 }}>{queryHistoryRecords.find((item) => item.id === individualQueryEditor.queryId)?.queryType === "COMMON" ? "Common Query" : "Individual Query"} · {individualQueryEditor.queryId} · Supplier identity and communication log are protected</div></div>
            <button type="button" disabled={individualQueryEditorSaving} onClick={() => setIndividualQueryEditor(null)} aria-label="Close editor" style={{ border: "1px solid rgba(255,255,255,.4)", borderRadius: 7, padding: "7px 10px", color: "#FFFFFF", background: "transparent", cursor: "pointer" }}>✕</button>
          </header>
          <div style={{ padding: 16, overflowY: "auto", display: "grid", gap: 13 }}>
            {individualQueryEditorError && <div role="alert" style={{ padding: 10, borderRadius: 7, color: "#A52828", background: "#FFF1F0", border: "1px solid #F2B8B5", fontSize: 11 }}>{individualQueryEditorError}</div>}
            {individualQueryEditorMode === "MESSAGE" ? <label style={{ display: "grid", gap: 6, color: "#173B70", fontSize: 11, fontWeight: 900, textAlign: "left" }}>SUPPLIER ENQUIRY MESSAGE<textarea value={individualQueryEditor.generatedMessage} onChange={(event) => setIndividualQueryEditor((current) => ({ ...current, generatedMessage: event.target.value }))} rows={18} style={{ ...styles.input, width: "100%", minHeight: 320, resize: "vertical", whiteSpace: "pre-wrap", lineHeight: 1.55, fontSize: 12, textAlign: "left", fontWeight: 550 }} /></label> : <>
              <div style={{ padding: "10px 12px", borderRadius: 8, background: "#F0F6FF", border: "1px solid #D3E2F7", color: "#345477", fontSize: 10, lineHeight: 1.5, textAlign: "left" }}>Edit the saved query using the same fields, labels, sequence and field layouts as the original Individual Query form. Only fields belonging to this saved query are shown.</div>
              {(() => {
                const draft = individualQueryEditor.queryDraft || {};
                const req = individualQueryEditor.requirements || {};
                const selectedServices = Array.isArray(draft.services)
                  ? draft.services
                  : (Array.isArray(req.selectedServices) ? req.selectedServices : []);
                const isCommonQueryEditor = queryHistoryRecords.find((item) => item.id === individualQueryEditor.queryId)?.queryType === "COMMON";
                const accommodationTypes = Array.isArray(draft.accommodationTypes) && draft.accommodationTypes.length
                  ? draft.accommodationTypes
                  : (Array.isArray(req.accommodationTypes) ? req.accommodationTypes : []);
                const editorServiceSelection = selectedServices;
                const editorAccommodationSelection = accommodationTypes;
                const availableServices = selectedServices;
                const setDraft = (key, value) => setIndividualQueryEditor(current => ({ ...current, queryDraft: { ...(current?.queryDraft || {}), [key]: value } }));
                const setReq = (key, value) => setIndividualQueryEditor(current => ({ ...current, requirements: { ...(current?.requirements || {}), [key]: value } }));
                const setServiceList = (next) => {
                  setDraft("services", next);
                  setReq("selectedServices", next);
                };
                const setAccommodationList = (next) => {
                  setDraft("accommodationTypes", next);
                  setReq("accommodationTypes", next);
                };
                const fieldLabel = { display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, textAlign: "left" };
                const fieldStyle = { width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", borderRadius: 6, padding: "9px 10px", fontSize: 12, color: "#172554", background: "#FFFFFF" };
                const sectionStyle = { border: "1px solid #BFD0EA", marginBottom: 14, background: "#FFFFFF" };
                const sectionHeaderStyle = { padding: "10px 13px", background: "linear-gradient(90deg,#E8F0FF,#F0EEFF)", borderBottom: "1px solid #BFD0EA", color: "#25336A", fontSize: 12, fontWeight: 950, textAlign: "left" };
                return <>
                  <section style={{ ...sectionStyle, padding: 13 }}>
                    <div style={{ color: "#173B70", fontSize: 12, fontWeight: 950, textAlign: "left", marginBottom: 12 }}>DESTINATION & SERVICE SELECTION</div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 11 }}>
                      <label style={fieldLabel}>MARKET<OrbitzSelect value={draft.market || "Domestic"} onChange={e => setDraft("market", e.target.value)} style={fieldStyle}><option>Domestic</option><option>International</option></OrbitzSelect></label>
                      <label style={fieldLabel}>COUNTRY<input value={draft.country || ""} onChange={e => setDraft("country", e.target.value)} style={fieldStyle} /></label>
                      <label style={fieldLabel}>STATE / PROVINCE<input value={draft.stateProvince || ""} onChange={e => setDraft("stateProvince", e.target.value)} style={fieldStyle} /></label>
                      <label style={fieldLabel}>CITY / SUPPLIER COVERAGE<input value={draft.city || ""} onChange={e => setDraft("city", e.target.value)} style={fieldStyle} /></label>
                    </div>
                    <div style={{ marginTop: 12, padding: 11, border: "1px solid #B8D3E8", borderRadius: 7, background: "#F7FBFE" }}>
                      <div style={{ ...fieldLabel, marginBottom: 7 }}>CUSTOMER DESTINATIONS</div>
                      <CustomerDestinationChips value={Array.isArray(draft.destinations) ? draft.destinations : (draft.city ? [draft.city] : [])} onChange={value => setDraft("destinations", value)} inputStyle={fieldStyle} compact />
                    </div>
                    <div style={{ marginTop: 13 }}>
                      <div style={{ ...fieldLabel, marginBottom: 7 }}>SERVICES REQUIRED</div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 8 }}>
                        {availableServices.map(service => <label key={service} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", border: `1px solid ${selectedServices.includes(service) ? "#9AA9E8" : "#D8DFEA"}`, borderRadius: 6, background: selectedServices.includes(service) ? "#F0F2FF" : "#FFFFFF", color: "#26345B", fontSize: 11, fontWeight: 800 }}><input type="checkbox" checked={selectedServices.includes(service)} onChange={e => setServiceList(e.target.checked ? [...selectedServices, service] : selectedServices.filter(item => item !== service))} />{service}</label>)}
                      </div>
                    </div>
                    {accommodationTypes.length > 0 && <div style={{ marginTop: 13 }}><div style={{ ...fieldLabel, marginBottom: 7 }}>ACCOMMODATION TYPES</div><div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>{accommodationTypes.map(type => <label key={type} style={{ display: "flex", alignItems: "center", gap: 6, border: "1px solid #D8DFEA", borderRadius: 6, padding: "6px 9px", fontSize: 10, color: "#334155" }}><input type="checkbox" checked={accommodationTypes.includes(type)} onChange={e => setAccommodationList(e.target.checked ? [...accommodationTypes, type] : accommodationTypes.filter(item => item !== type))} />{type}</label>)}</div></div>}
                  </section>

                  {(editorAccommodationSelection.includes("Hotels") || editorAccommodationSelection.includes("Homestays") || editorAccommodationSelection.includes("Resorts") || editorAccommodationSelection.includes("Villas") || editorAccommodationSelection.includes("Safari Camps / Tented Camps") || editorAccommodationSelection.includes("Safari Lodges") || editorAccommodationSelection.includes("Guest Houses") || editorAccommodationSelection.includes("Serviced Apartments") || editorAccommodationSelection.includes("Boutique Stays") || editorAccommodationSelection.includes("Hostels") || editorAccommodationSelection.includes("Other Accommodation")) && <div style={{ color: "#173B70", fontSize: 12, fontWeight: 950, textAlign: "left", margin: "2px 0 10px" }}>SERVICE-SPECIFIC REQUIREMENTS</div>}
                  {editorAccommodationSelection.includes("Hotels") && <HotelAccommodationQueryForm value={req.hotel || {}} onChange={value => setReq("hotel", value)} />}
                  {editorAccommodationSelection.includes("Homestays") && <HomestayAccommodationQueryForm value={req.homestay || {}} onChange={value => setReq("homestay", value)} />}
                  {editorAccommodationSelection.includes("Resorts") && <ResortAccommodationQueryForm value={req.resort || {}} onChange={value => setReq("resort", value)} />}
                  {editorAccommodationSelection.includes("Villas") && <VillaAccommodationQueryForm value={req.villa || {}} onChange={value => setReq("villa", value)} />}
                  {editorAccommodationSelection.includes("Safari Camps / Tented Camps") && <SafariCampAccommodationQueryForm value={req.safariCamp || {}} onChange={value => setReq("safariCamp", value)} />}
                  {editorAccommodationSelection.includes("Safari Lodges") && <SafariLodgeAccommodationQueryForm value={req.safariLodge || {}} onChange={value => setReq("safariLodge", value)} />}
                  {editorAccommodationSelection.includes("Guest Houses") && <GuestHouseAccommodationQueryForm value={req.guestHouse || {}} onChange={value => setReq("guestHouse", value)} />}
                  {editorAccommodationSelection.includes("Serviced Apartments") && <ServicedApartmentAccommodationQueryForm value={req.servicedApartment || {}} onChange={value => setReq("servicedApartment", value)} />}
                  {editorAccommodationSelection.includes("Boutique Stays") && <BoutiqueStayAccommodationQueryForm value={req.boutiqueStay || {}} onChange={value => setReq("boutiqueStay", value)} />}
                  {editorAccommodationSelection.includes("Hostels") && <HostelAccommodationQueryForm value={req.hostel || {}} onChange={value => setReq("hostel", value)} />}

                  {(req.otherAccommodationTemplates || []).filter(template => editorAccommodationSelection.includes(String(template.accommodationType || "").trim()) && String(template.accommodationType || "").trim().toLocaleLowerCase() !== "other accommodation").map(template => <section key={template.accommodationType} style={sectionStyle}><div style={sectionHeaderStyle}>{String(template.accommodationType || "ACCOMMODATION").toLocaleUpperCase()} · ACCOMMODATION REQUIREMENTS</div><div style={{ padding: 13 }}>{template.description ? <div style={{ marginBottom: 10, padding: 9, background: "#F7F8FF", border: "1px solid #DCE3F5", color: "#526184", fontSize: 11 }}>{template.description}</div> : null}<div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 10 }}>{(template.fields || []).map(field => { const fieldKey = String(field.name || field.id || field.label || "").trim(); const valueKey = `${template.accommodationType}::${fieldKey}`; const value = req.otherAccommodationTemplateValues?.[valueKey] ?? (field.type === "multiselect" ? [] : ""); const setTemplateValue = nextValue => setReq("otherAccommodationTemplateValues", { ...(req.otherAccommodationTemplateValues || {}), [valueKey]: nextValue }); return <label key={field.id || valueKey} style={{ ...fieldLabel, gridColumn: ["textarea", "multiselect"].includes(field.type) ? "span 2" : "span 1" }}>{String(field.label || fieldKey).toLocaleUpperCase()}{field.required ? " *" : ""}{field.type === "textarea" ? <textarea rows={2} value={value} onChange={e => setTemplateValue(e.target.value)} style={fieldStyle} /> : field.type === "select" ? <OrbitzSelect value={value} onChange={e => setTemplateValue(e.target.value)} style={fieldStyle}><option value="">Select</option>{(field.options || []).map(option => <option key={option}>{option}</option>)}</OrbitzSelect> : field.type === "multiselect" ? <OrbitzSelect multiple value={Array.isArray(value) ? value : []} onChange={e => setTemplateValue(Array.from(e.target.selectedOptions, option => option.value))} style={{ ...fieldStyle, minHeight: 82 }}>{(field.options || []).map(option => <option key={option}>{option}</option>)}</OrbitzSelect> : field.type === "checkbox" ? <OrbitzSelect value={value} onChange={e => setTemplateValue(e.target.value)} style={fieldStyle}><option value="">Select</option><option value="Yes">Yes</option><option value="No">No</option></OrbitzSelect> : <input type={["number", "date", "time"].includes(field.type) ? field.type : "text"} value={value} onChange={e => setTemplateValue(e.target.value)} style={fieldStyle} />}</label>; })}</div></div></section>)}
                  {!(req.otherAccommodationTemplates || []).length && Object.keys(req.otherAccommodationTemplateValues || {}).some(key => key.includes("::")) && <section style={sectionStyle}><div style={sectionHeaderStyle}>SAVED CUSTOM ACCOMMODATION FIELDS</div><div style={{ padding: 13, display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 10 }}>{Object.entries(req.otherAccommodationTemplateValues || {}).filter(([key]) => key.includes("::")).map(([key, value]) => <label key={key} style={fieldLabel}>{key.split("::").slice(1).join("::").replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLocaleUpperCase()}<input value={Array.isArray(value) ? value.join(", ") : value ?? ""} onChange={e => setReq("otherAccommodationTemplateValues", { ...(req.otherAccommodationTemplateValues || {}), [key]: e.target.value })} style={fieldStyle} /></label>)}</div></section>}
                  {editorAccommodationSelection.includes("Other Accommodation") && <section style={sectionStyle}><div style={sectionHeaderStyle}>OTHER ACCOMMODATION · ACCOMMODATION REQUIREMENTS</div><div style={{ padding: 13 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 10 }}>
                      <label style={fieldLabel}>ACCOMMODATION TYPE<input value={req.otherAccommodation?.accommodationType || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), accommodationType: e.target.value })} style={fieldStyle} /></label>
                      <label style={fieldLabel}>CUSTOM ACCOMMODATION TYPE<input value={req.otherAccommodation?.accommodationTypeCustom || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), accommodationTypeCustom: e.target.value })} style={fieldStyle} /></label>
                      <label style={fieldLabel}>UNIT CONFIGURATION<input value={req.otherAccommodation?.unitConfiguration || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), unitConfiguration: e.target.value })} style={fieldStyle} /></label>
                      <label style={fieldLabel}>CUSTOM UNIT CONFIGURATION<input value={req.otherAccommodation?.unitConfigurationCustom || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), unitConfigurationCustom: e.target.value })} style={fieldStyle} /></label>
                      {[["NUMBER OF UNITS / ROOMS","units"],["BEDROOMS","bedrooms"],["BATHROOMS","bathrooms"],["ADULTS","adults"],["CHILDREN","children"]].map(([label,key]) => <label key={key} style={fieldLabel}>{label}<input type="number" min="0" value={req.otherAccommodation?.[key] ?? ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), [key]: e.target.value })} style={fieldStyle} /></label>)}
                      <label style={fieldLabel}>CHILDREN'S AGES<input value={req.otherAccommodation?.childrenAges || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), childrenAges: e.target.value })} style={fieldStyle} /></label>
                      <label style={fieldLabel}>OCCUPANCY<input value={req.otherAccommodation?.occupancy || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), occupancy: e.target.value })} style={fieldStyle} /></label>
                      <label style={fieldLabel}>MEAL ARRANGEMENT<OrbitzSelect value={req.otherAccommodation?.mealArrangement || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), mealArrangement: e.target.value })} style={fieldStyle}><option value="">No preference</option>{["Room Only","Breakfast","Breakfast & Dinner","Full Board","Self-catering / kitchen access","Meals on request"].map(v => <option key={v}>{v}</option>)}</OrbitzSelect></label>
                      <label style={fieldLabel}>BATHROOM TYPE<input value={req.otherAccommodation?.bathroomType || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), bathroomType: e.target.value })} style={fieldStyle} /></label>
                      <label style={fieldLabel}>FACILITIES<input value={req.otherAccommodation?.facilities || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), facilities: e.target.value })} style={fieldStyle} /></label>
                    </div>
                    <label style={{ ...fieldLabel, marginTop: 10 }}>SPECIAL REQUIREMENTS<textarea rows={2} value={req.otherAccommodation?.specialRequirements || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), specialRequirements: e.target.value })} style={fieldStyle} /></label>
                    <div style={{ marginTop: 12, padding: 11, background: "#F7F8FF", border: "1px solid #DCE3F5" }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 9 }}><b style={{ color: "#303B70", fontSize: 11 }}>STAY ITINERARY</b><button type="button" onClick={() => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), itinerary: [...(req.otherAccommodation?.itinerary || []), { destination: "", nights: "", checkIn: "", checkOut: "" }] })} style={styles.secondary}>+ ADD DESTINATION</button></div>{(req.otherAccommodation?.itinerary || []).map((row,index) => <div key={index} style={{ display: "grid", gridTemplateColumns: "minmax(180px,2fr) repeat(3,minmax(110px,1fr)) auto", gap: 8, alignItems: "end", marginBottom: 8 }}><label style={fieldLabel}>DESTINATION / LOCATION<input value={row.destination || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), itinerary: req.otherAccommodation.itinerary.map((item,i) => i === index ? { ...item, destination: e.target.value } : item) })} style={fieldStyle} /></label><label style={fieldLabel}>NIGHTS<input type="number" min="1" value={row.nights || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), itinerary: req.otherAccommodation.itinerary.map((item,i) => i === index ? { ...item, nights: e.target.value } : item) })} style={fieldStyle} /></label><label style={fieldLabel}>CHECK-IN<input type="date" value={row.checkIn || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), itinerary: req.otherAccommodation.itinerary.map((item,i) => i === index ? { ...item, checkIn: e.target.value } : item) })} style={fieldStyle} /></label><label style={fieldLabel}>CHECK-OUT<input type="date" value={row.checkOut || ""} onChange={e => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), itinerary: req.otherAccommodation.itinerary.map((item,i) => i === index ? { ...item, checkOut: e.target.value } : item) })} style={fieldStyle} /></label><button type="button" onClick={() => setReq("otherAccommodation", { ...(req.otherAccommodation || {}), itinerary: req.otherAccommodation.itinerary.filter((_,i) => i !== index) })} style={styles.secondary}>REMOVE</button></div>)}</div>
                    {Object.keys(req.otherAccommodationTemplateValues || {}).length > 0 && <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 10 }}>{Object.entries(req.otherAccommodationTemplateValues).map(([key,value]) => <label key={key} style={fieldLabel}>{key}<input value={Array.isArray(value) ? value.join(", ") : value ?? ""} onChange={e => setReq("otherAccommodationTemplateValues", { ...(req.otherAccommodationTemplateValues || {}), [key]: e.target.value })} style={fieldStyle} /></label>)}</div>}
                  </div></section>}

                  {editorServiceSelection.includes("Transport / Transfers") && <>
                    <div style={{ color: "#173B70", fontSize: 12, fontWeight: 950, textAlign: "left", margin: "2px 0 10px" }}>TRANSPORT / TRANSFERS REQUIREMENTS</div>
                    {accommodationTypes.length > 0
                      ? accommodationTypes.map((category) => {
                          const blocks = Array.isArray(req.accommodationBlocks) ? req.accommodationBlocks : [];
                          const blockIndex = blocks.findIndex((item) => String(item.category || "").toLowerCase() === String(category).toLowerCase());
                          const block = blockIndex >= 0 ? blocks[blockIndex] : { category, serviceRequirements: {} };
                          const values = block.serviceRequirements?.["Transport / Transfers"] || {};
                          const updateCategoryTransport = (key, value) => {
                            const nextBlocks = [...blocks];
                            const targetIndex = blockIndex >= 0 ? blockIndex : nextBlocks.length;
                            const target = targetIndex < nextBlocks.length ? nextBlocks[targetIndex] : { category, serviceRequirements: {} };
                            nextBlocks[targetIndex] = {
                              ...target,
                              category,
                              serviceRequirements: {
                                ...(target.serviceRequirements || {}),
                                "Transport / Transfers": { ...(target.serviceRequirements?.["Transport / Transfers"] || {}), [key]: value },
                              },
                            };
                            setReq("accommodationBlocks", nextBlocks);
                          };
                          return <section key={`transport-${category}`} style={{ ...sectionStyle, borderColor: "#C4B5FD", background: "linear-gradient(180deg,#FAF7FF 0%,#FFFFFF 42%)" }}>
                            <div style={{ ...sectionHeaderStyle, background: "linear-gradient(90deg,#5B21B6,#8B5CF6)", color: "#FFFFFF", borderBottomColor: "#C4B5FD" }}>{category.toUpperCase()} · TRANSPORT / TRANSFERS</div>
                            <div style={{ padding: 13 }}>
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 10 }}>
                                {[["TRAVEL DATE","travelDate","date"],["PICKUP TIME","pickupTime","time"],["PICKUP LOCATION","pickupLocation","text"],["DROP LOCATION","dropLocation","text"],["VEHICLE CATEGORY","vehicleCategory","select"],["NO. OF VEHICLES","vehicleQuantity","number"],["PASSENGER COUNT","passengerCount","number"],["LUGGAGE","luggage","text"]].map(([label,key,type]) => <label key={key} style={fieldLabel}>{label}{type === "select" ? <OrbitzSelect value={values[key] || ""} onChange={e => updateCategoryTransport(key,e.target.value)} style={fieldStyle}><option value="">Select vehicle</option>{["Hatchback","Sedan","SUV","MUV","Premium SUV","Tempo Traveller","Mini Bus","Coach / Bus","Any suitable vehicle"].map(v => <option key={v}>{v}</option>)}</OrbitzSelect> : <input type={type} value={values[key] || ""} onChange={e => updateCategoryTransport(key,e.target.value)} style={fieldStyle} />}</label>)}
                              </div>
                              <label style={{ ...fieldLabel, marginTop: 12 }}>ROUTE / DAY-WISE VEHICLE ITINERARY<textarea rows={3} value={values.routeItinerary || ""} onChange={e => updateCategoryTransport("routeItinerary",e.target.value)} style={fieldStyle} /></label>
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10, marginTop: 10 }}>
                                <label style={fieldLabel}>VEHICLE PREFERENCE / SPECIAL INSTRUCTIONS<textarea rows={2} value={values.vehiclePreference || ""} onChange={e => updateCategoryTransport("vehiclePreference",e.target.value)} style={fieldStyle} /></label>
                                <label style={fieldLabel}>OTHER TRANSPORT REQUIREMENTS<textarea rows={2} value={values.specialRequirements || ""} onChange={e => updateCategoryTransport("specialRequirements",e.target.value)} style={fieldStyle} /></label>
                              </div>
                            </div>
                          </section>;
                        })
                      : <section style={sectionStyle}><div style={sectionHeaderStyle}>TRANSPORT / TRANSFERS ENQUIRY</div><div style={{ padding: 13 }}>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 10 }}>
                            {[["TRAVEL DATE","travelDate","date"],["PICKUP TIME","pickupTime","time"],["PICKUP LOCATION","pickupLocation","text"],["DROP LOCATION","dropLocation","text"],["VEHICLE CATEGORY","vehicleCategory","select"],["NO. OF VEHICLES","vehicleQuantity","number"],["PASSENGER COUNT","passengerCount","number"],["LUGGAGE","luggage","text"]].map(([label,key,type]) => <label key={key} style={fieldLabel}>{label}{type === "select" ? <OrbitzSelect value={req.transport?.[key] || ""} onChange={e => setReq("transport", { ...(req.transport || {}), [key]: e.target.value })} style={fieldStyle}><option value="">Select vehicle</option>{["Hatchback","Sedan","SUV","MUV","Premium SUV","Tempo Traveller","Mini Bus","Coach / Bus","Any suitable vehicle"].map(v => <option key={v}>{v}</option>)}</OrbitzSelect> : <input type={type} value={req.transport?.[key] || ""} onChange={e => setReq("transport", { ...(req.transport || {}), [key]: e.target.value })} style={fieldStyle} />}</label>)}
                          </div>
                          <label style={{ ...fieldLabel, marginTop: 12 }}>ROUTE / DAY-WISE VEHICLE ITINERARY<textarea rows={3} value={req.transport?.routeItinerary || ""} onChange={e => setReq("transport", { ...(req.transport || {}), routeItinerary: e.target.value })} style={fieldStyle} /></label>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10, marginTop: 10 }}><label style={fieldLabel}>VEHICLE PREFERENCE / SPECIAL INSTRUCTIONS<textarea rows={2} value={req.transport?.vehiclePreference || ""} onChange={e => setReq("transport", { ...(req.transport || {}), vehiclePreference: e.target.value })} style={fieldStyle} /></label><label style={fieldLabel}>OTHER TRANSPORT REQUIREMENTS<textarea rows={2} value={req.transport?.specialRequirements || ""} onChange={e => setReq("transport", { ...(req.transport || {}), specialRequirements: e.target.value })} style={fieldStyle} /></label></div>
                        </div></section>}
                  </>}
                  {editorServiceSelection.includes("Activities / Sightseeing") && <section style={sectionStyle}><div style={sectionHeaderStyle}>ACTIVITIES / SIGHTSEEING · EXPERIENCE REQUIREMENTS</div><div style={{ padding: 13 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 10 }}>
                      <label style={{ ...fieldLabel, gridColumn: "span 2" }}>DESTINATION<input value={req.activities?.destination || ""} onChange={e => setReq("activities", { ...(req.activities || {}), destination: e.target.value })} style={fieldStyle} /></label>
                      <label style={fieldLabel}>SIGHTSEEING / ACTIVITY DATE<input type="date" value={req.activities?.sightseeingDate || ""} onChange={e => setReq("activities", { ...(req.activities || {}), sightseeingDate: e.target.value })} style={fieldStyle} /></label>
                      <label style={fieldLabel}>DURATION<input value={req.activities?.duration || ""} onChange={e => setReq("activities", { ...(req.activities || {}), duration: e.target.value })} style={fieldStyle} /></label>
                      <label style={fieldLabel}>ADULTS<input type="number" min="0" value={req.activities?.adults || ""} onChange={e => setReq("activities", { ...(req.activities || {}), adults: e.target.value })} style={fieldStyle} /></label>
                      <label style={fieldLabel}>CHILDREN<input type="number" min="0" value={req.activities?.children || ""} onChange={e => setReq("activities", { ...(req.activities || {}), children: e.target.value })} style={fieldStyle} /></label>
                      <label style={{ ...fieldLabel, gridColumn: "span 2" }}>CHILDREN'S AGES<input value={req.activities?.childrenAges || ""} onChange={e => setReq("activities", { ...(req.activities || {}), childrenAges: e.target.value })} style={fieldStyle} /></label>
                    </div>
                    <div style={{ marginTop: 12, padding: 11, background: "#F7F8FF", border: "1px solid #DCE3F5" }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 9 }}><b style={{ color: "#303B70", fontSize: 11 }}>SIGHTSEEING SPOTS / ACTIVITIES</b><button type="button" onClick={() => setReq("activities", { ...(req.activities || {}), spots: [...(req.activities?.spots || []), { name: "", details: "" }] })} style={styles.secondary}>+ ADD SPOT / ACTIVITY</button></div>{(req.activities?.spots || []).map((spot, index) => <div key={index} style={{ display: "grid", gridTemplateColumns: "1fr 2fr auto", gap: 8, marginBottom: 8 }}><label style={fieldLabel}>SPOT / ACTIVITY<input value={spot.name || ""} onChange={e => setReq("activities", { ...(req.activities || {}), spots: req.activities.spots.map((item, i) => i === index ? { ...item, name: e.target.value } : item) })} style={fieldStyle} /></label><label style={fieldLabel}>DETAILS<input value={spot.details || ""} onChange={e => setReq("activities", { ...(req.activities || {}), spots: req.activities.spots.map((item, i) => i === index ? { ...item, details: e.target.value } : item) })} style={fieldStyle} /></label><button type="button" onClick={() => setReq("activities", { ...(req.activities || {}), spots: req.activities.spots.filter((_, i) => i !== index) })} style={styles.secondary}>REMOVE</button></div>)}</div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10, marginTop: 10 }}>{[["GUIDE REQUIRED","guideRequired"],["TICKETS REQUIRED","ticketsRequired"],["TRANSFERS REQUIRED","transfersRequired"],["SPECIAL REQUIREMENTS","specialRequirements"]].map(([label,key]) => <label key={key} style={fieldLabel}>{label}<input value={req.activities?.[key] || ""} onChange={e => setReq("activities", { ...(req.activities || {}), [key]: e.target.value })} style={fieldStyle} /></label>)}</div>
                  </div></section>}

                  {editorServiceSelection.includes("Other Ground Services") && <section style={sectionStyle}><div style={sectionHeaderStyle}>OTHER GROUND SERVICES · SERVICE REQUIREMENTS</div><div style={{ padding: 13 }}><div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 10 }}>{[["SERVICE REQUIRED","serviceName"],["DESTINATION / SERVICE LOCATION","destination"],["SERVICE DATE","serviceDate"],["REPORTING / START TIME","reportingTime"],["DURATION","duration"],["QUANTITY","quantity"],["UNIT / BASIS","unit"],["PASSENGER / PARTICIPANT COUNT","passengerCount"]].map(([label,key]) => <label key={key} style={fieldLabel}>{label}<input type={key === "serviceDate" ? "date" : key === "reportingTime" ? "time" : ["quantity","passengerCount"].includes(key) ? "number" : "text"} value={req.otherGround?.[key] || ""} onChange={e => setReq("otherGround", { ...(req.otherGround || {}), [key]: e.target.value })} style={fieldStyle} /></label>)}</div><div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10, marginTop: 10 }}><label style={fieldLabel}>SERVICE SPECIFICATIONS<textarea rows={3} value={req.otherGround?.serviceSpecifications || ""} onChange={e => setReq("otherGround", { ...(req.otherGround || {}), serviceSpecifications: e.target.value })} style={fieldStyle} /></label><label style={fieldLabel}>SPECIAL REQUIREMENTS / INSTRUCTIONS<textarea rows={3} value={req.otherGround?.specialRequirements || ""} onChange={e => setReq("otherGround", { ...(req.otherGround || {}), specialRequirements: e.target.value })} style={fieldStyle} /></label></div></div></section>}
                </>;
              })()}
            </>}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", paddingTop: 4 }}>
              <div style={{ color: "#64748B", fontSize: 9 }}>Original creation date and creator remain unchanged. Every edit is recorded in the query's edit history.</div>
              <div style={{ display: "flex", gap: 8 }}><button type="button" disabled={individualQueryEditorSaving} onClick={() => setIndividualQueryEditor(null)} style={styles.secondary}>CANCEL</button><button type="button" disabled={individualQueryEditorSaving} onClick={saveIndividualQueryEditor} style={styles.primary}>{individualQueryEditorSaving ? "SAVING…" : "SAVE CHANGES"}</button></div>
            </div>
          </div>
        </section>
      </div>}

      {newQueryOpen && (() => {
        const updateRequirement = (key, value) => setNewQueryRequirements((current) => ({ ...current, [key]: value }));
        const ensureAccommodationBlock = (category) => setCommonQueryAccommodationBlocks((current) => current.some((block) => block.category === category) ? current : [...current, createAccommodationEnquiryBlock(category)]);
        const updateLinkedServiceRequirement = (category, service, field, value) => setCommonQueryAccommodationBlocks((current) => updateAccommodationEnquiryBlock(current, category, service, field, value));
        const updateStandaloneRequirement = (service, field, value) => setCommonQueryStandaloneServices((current) => ({ ...current, [service]: { ...(current[service] || {}), [field]: value } }));
        // Clear only the dependent data belonging to the service being deselected.
        // Other selected services and their entered values remain untouched.
        const handleNewQueryServiceToggle = (service, checked) => {
          setNewQueryDraft((current) => ({
            ...current,
            services: checked
              ? (current.services.includes(service) ? current.services : [...current.services, service])
              : current.services.filter((item) => item !== service),
          }));
          if (checked) return;

          if (service === "Accommodation") {
            setNewQueryRequirements((current) => ({ ...current, accommodationTypes: [] }));
            setCommonQueryAccommodationBlocks([]);
            setCommonQueryOtherAccommodationTemplateValues({});
            setCommonQueryOtherAccommodationBaseDetails({});
            setCommonQueryHotelDetails({ itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "", touristSpots: [], customSpots: "" }], rooms: "1", adults: "2", children: "0", childrenAges: "", accommodationCategory: "", mealPlan: "", roomConfiguration: "", specialRequirements: "" });
            setCommonQueryHomestayDetails(createDefaultHomestayQuery());
            setCommonQueryResortDetails({ itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }], rooms: "1", adults: "2", children: "0", childrenAges: "", roomCategory: "", customRoomCategory: "", mealPlan: "", resortSetting: "", preferredView: "", facilities: "", inclusions: "", specialRequirements: "" });
            setCommonQueryVillaDetails({ itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }], villaType: "", bedrooms: "1", bathrooms: "", adults: "2", children: "0", childrenAges: "", privatePool: "", kitchen: "", housekeeping: "", mealCatering: "", staffServices: "", facilities: "", specialRequirements: "" });
            setCommonQuerySafariCampDetails({ itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }], tentCategory: "", tentCategoryCustom: "", tents: "1", adults: "2", children: "0", childrenAges: "", occupancy: "", bathroomType: "", boardBasis: "", campStyle: "", gameDrivePreference: "", campFacilities: "", inclusions: "", specialRequirements: "" });
            setCommonQuerySafariLodgeDetails({ itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }], roomCategory: "", roomCategoryCustom: "", rooms: "1", adults: "2", children: "0", childrenAges: "", occupancy: "", bathroomType: "", boardBasis: "", lodgeSetting: "", gameDrivePreference: "", lodgeFacilities: "", inclusions: "", specialRequirements: "" });
            setCommonQueryGuestHouseDetails({ itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }], roomCategory: "", roomCategoryCustom: "", rooms: "1", adults: "2", children: "0", childrenAges: "", roomConfiguration: "", bathroomType: "", mealPlan: "", propertyStyle: "", receptionAvailability: "", housekeeping: "", facilities: "", specialRequirements: "" });
            setCommonQueryServicedApartmentDetails({ itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }], apartmentType: "", apartmentTypeCustom: "", units: "1", bedrooms: "", bathrooms: "", adults: "2", children: "0", childrenAges: "", kitchen: "", housekeeping: "", laundry: "", mealArrangement: "", receptionSupport: "", facilities: "", specialRequirements: "" });
            setCommonQueryBoutiqueStayDetails({ itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }], roomCategory: "", roomCategoryCustom: "", rooms: "1", adults: "2", children: "0", childrenAges: "", propertyStyle: "", mealPlan: "", bathroomType: "", designCharacter: "", signatureFeatures: "", facilities: "", specialRequirements: "" });
            setCommonQueryHostelDetails({ itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }], accommodationType: "", roomCategory: "", dormitoryGender: "", bedsPerDormitory: "", privateRooms: "0", adults: "2", children: "0", childrenAges: "", bathroomType: "", lockerFacility: "", mealPlan: "", commonFacilities: "", specialRequirements: "" });
          } else {
            setCommonQueryAccommodationBlocks((current) => current.map((block) => {
              const nextRequirements = { ...(block.serviceRequirements || {}) };
              delete nextRequirements[service];
              return { ...block, serviceRequirements: nextRequirements };
            }));
            setCommonQueryStandaloneServices((current) => ({
              ...current,
              [service]: createStandaloneServiceEnquiries()[service] || {},
            }));
          }
        };
        const resetNewQuery = () => {
          setNewQueryDraft({ market: "Domestic", country: "India", stateProvince: "", city: "", destination: "", destinations: [], services: [], accommodationTypes: [] });
          setNewQueryRequirements({
            accommodationTypes: [], checkIn: "", checkOut: "", rooms: "", adults: "", children: "", roomConfiguration: "", category: "", mealPlan: "", accommodationNotes: "",
            travelDate: "", pickup: "", drop: "", pickupTime: "", vehicle: "", vehicleCount: "", passengers: "", luggage: "", route: "", transportNotes: "",
            activityDate: "", activities: "", activityAdults: "", activityChildren: "", activityDuration: "", guide: "", tickets: "", activityTransfers: "", activityNotes: "",
            otherService: "", otherDate: "", otherTime: "", otherDuration: "", otherQuantity: "", otherUnit: "", otherSpecifications: "", otherNotes: "",
          });
          setNewQuerySelectedSupplierIds([]);
          setCommonQueryResortDetails({
            itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
            rooms: "1", adults: "2", children: "0", childrenAges: "",
            roomCategory: "", customRoomCategory: "", mealPlan: "", resortSetting: "",
            preferredView: "", facilities: "", inclusions: "", specialRequirements: "",
          });
          setCommonQueryAccommodationBlocks([]);
          setCommonQueryHotelDetails({
            itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "", touristSpots: [], customSpots: "" }],
            rooms: "1", adults: "2", children: "0", childrenAges: "", accommodationCategory: "", mealPlan: "", roomConfiguration: "", specialRequirements: "",
          });
          setCommonQueryHomestayDetails(createDefaultHomestayQuery());
          setCommonQueryVillaDetails({
            itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
            villaType: "", bedrooms: "1", bathrooms: "", adults: "2", children: "0", childrenAges: "",
            privatePool: "", kitchen: "", housekeeping: "", mealCatering: "", staffServices: "", facilities: "", specialRequirements: "",
          });
          setCommonQuerySafariCampDetails({
            itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
            tentCategory: "", tentCategoryCustom: "", tents: "1", adults: "2", children: "0", childrenAges: "",
            occupancy: "", bathroomType: "", boardBasis: "", campStyle: "", gameDrivePreference: "",
            campFacilities: "", inclusions: "", specialRequirements: "",
          });
          setCommonQuerySafariLodgeDetails({
            itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
            roomCategory: "", roomCategoryCustom: "", rooms: "1", adults: "2", children: "0", childrenAges: "",
            occupancy: "", bathroomType: "", boardBasis: "", lodgeSetting: "", gameDrivePreference: "",
            lodgeFacilities: "", inclusions: "", specialRequirements: "",
          });
          setCommonQueryGuestHouseDetails({
            itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
            roomCategory: "", roomCategoryCustom: "", rooms: "1", adults: "2", children: "0", childrenAges: "",
            roomConfiguration: "", bathroomType: "", mealPlan: "", propertyStyle: "", receptionAvailability: "",
            housekeeping: "", facilities: "", specialRequirements: "",
          });
    setCommonQueryServicedApartmentDetails({
      itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
      apartmentType: "", apartmentTypeCustom: "", units: "1", bedrooms: "", bathrooms: "",
      adults: "2", children: "0", childrenAges: "", kitchen: "", housekeeping: "", laundry: "",
      mealArrangement: "", receptionSupport: "", facilities: "", specialRequirements: "",
    });
          setCommonQueryBoutiqueStayDetails({
            itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
            roomCategory: "", roomCategoryCustom: "", rooms: "1", adults: "2", children: "0", childrenAges: "",
            propertyStyle: "", mealPlan: "", bathroomType: "", designCharacter: "", signatureFeatures: "", facilities: "", specialRequirements: "",
          });
          setCommonQueryHostelDetails({
            itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
            accommodationType: "", roomCategory: "", dormitoryGender: "", bedsPerDormitory: "",
            privateRooms: "0", adults: "2", children: "0", childrenAges: "", bathroomType: "",
            lockerFacility: "", mealPlan: "", commonFacilities: "", specialRequirements: "",
          });
          setCommonQueryOtherAccommodationTemplateValues({});
          setCommonQueryOtherAccommodationBaseDetails({});
          setCommonQueryStandaloneServices(createStandaloneServiceEnquiries());
          setNewQueryHistoryId("");
          setNewQueryHistorySupplierId("");
          setNewQueryStates(INDIA_STATES_AND_UTS);
          setNewQueryCities([]);
          setNotice("New query cleared. You can start a fresh enquiry.");
        };
        const matchedSuppliers = suppliers.filter((supplier) => supplier.isActive !== false).map((supplier) => {
          const coverageEntries = getSourcingCoverageMatch(supplier, newQueryDraft);
          const directoryServices = getDirectoryServiceLabels(supplier);
          const matchedServices = getSourcingServiceMatches(supplier, { ...newQueryDraft, accommodationTypes: newQueryRequirements.accommodationTypes }, coverageEntries, directoryServices);
          return { supplier, coverageEntries, matchedServices };
        }).filter((match) => match.coverageEntries.length && match.matchedServices.length);
        // When a supplier is selected, Section 07 becomes that supplier's exact matched enquiry.
// Before selection, it remains the full request preview.
        const previewMatch = matchedSuppliers.find(({ supplier }) => newQuerySelectedSupplierIds.includes(supplier.id)) || null;
        const commonQueryCompositionSnapshot = {
          accommodationBlocks: commonQueryAccommodationBlocks,
          otherAccommodationBaseDetails: commonQueryOtherAccommodationBaseDetails,
          standaloneServices: commonQueryStandaloneServices,
          // Preserve the exact category-specific Individual QUERY form values for history
          // and supplier-specific message generation.
          accommodationDetails: {
            hotelQuery: commonQueryHotelDetails,
            homestayQuery: commonQueryHomestayDetails,
            resortQuery: commonQueryResortDetails,
            villaQuery: commonQueryVillaDetails,
            safariCampQuery: commonQuerySafariCampDetails,
            safariLodgeQuery: commonQuerySafariLodgeDetails,
            guestHouseQuery: commonQueryGuestHouseDetails,
            servicedApartmentQuery: commonQueryServicedApartmentDetails,
            boutiqueStayQuery: commonQueryBoutiqueStayDetails,
            hostelQuery: commonQueryHostelDetails,
            otherAccommodationQuery,
          },
          otherAccommodationTemplateValues: commonQueryOtherAccommodationTemplateValues,
          otherAccommodationBaseDetails: commonQueryOtherAccommodationBaseDetails,
          otherAccommodationTemplates: (Array.isArray(accommodationTemplates) ? accommodationTemplates : [])
            .filter((template) => template && template.isActive !== false
              && (newQueryRequirements.accommodationTypes || []).some((type) => String(type).trim().toLocaleLowerCase() === String(template.accommodationType || "").trim().toLocaleLowerCase())
              && !STANDARD_SUPPLIER_TYPES.some((standardType) => standardType.toLocaleLowerCase() === String(template.accommodationType || "").trim().toLocaleLowerCase()))
            .map((template) => ({ accommodationType: template.accommodationType, fields: (template.fields || []).map((field) => ({
              name: field.name, id: field.id, label: field.label, type: field.type,
              defaultValue: field.defaultValue ?? field.default ?? field.initialValue ?? "",
            })) })),
        };
        // Before supplier selection, show the full request. Once a supplier
        // is selected, show only that supplier's matched services/categories.
        const previewServices = previewMatch
          ? previewMatch.matchedServices
          : (newQueryDraft.services || []).map((key) => ({
              key,
              ...(key === "Accommodation"
                ? { accommodationTypes: newQueryRequirements.accommodationTypes || [] }
                : {}),
            }));
        const message = buildSupplierSourcingMessage(
          newQueryDraft,
          newQueryRequirements,
          previewServices,
          previewMatch?.supplier || null,
          commonQueryCompositionSnapshot
        );
        const ensureCommonQueryHistory = async (supplier = null, body = "", matchedServices = [], channel = null) => {
          if (!supplier?.id) throw new Error("Select a supplier before opening WhatsApp or Email.");

          // A Common Query history record belongs to the supplier whose
          // supplier-specific message the user copied and chose to deliver.
          // Do not include other matching suppliers in this record.
          let historyId = newQueryHistorySupplierId === supplier.id ? newQueryHistoryId : "";
          if (!historyId) {
            const accommodationMatch = (matchedServices || []).find((service) => service?.key === "Accommodation");
            const matchedAccommodationTypes = [...new Set(
              (accommodationMatch?.accommodationTypes || [])
                .map((type) => String(type || "").trim()).filter(Boolean)
            )];
            const requestedAccommodationTypes = Array.isArray(newQueryRequirements.accommodationTypes)
              ? newQueryRequirements.accommodationTypes
              : [];
            const independentServiceKeys = [
              "Transport / Transfers",
              "Activities / Sightseeing",
              "Other Ground Services",
            ];
            const matchedServiceKeys = (matchedServices || []).map((service) => service.key);
            const linkedServiceKeys = matchedServiceKeys.filter((key) => independentServiceKeys.includes(key));

            // Keep only the accommodation categories the supplier actually
            // offers. For a Transfers-only supplier, retain only the selected
            // accommodation-linked transfer blocks (not accommodation details).
            const linkedBlockAccommodationTypes = accommodationMatch
              ? matchedAccommodationTypes
              : requestedAccommodationTypes;
            const scopedAccommodationBlocks = linkedBlockAccommodationTypes.length && linkedServiceKeys.length
              ? buildSupplierApplicableRequirementBlocks(
                  commonQueryCompositionSnapshot.accommodationBlocks || [],
                  linkedBlockAccommodationTypes,
                  linkedServiceKeys,
                )
              : [];

            const accommodationDetailKeyByType = {
              Hotels: "hotelQuery",
              Homestays: "homestayQuery",
              Resorts: "resortQuery",
              Villas: "villaQuery",
              "Safari Camps / Tented Camps": "safariCampQuery",
              "Safari Lodges": "safariLodgeQuery",
              "Guest Houses": "guestHouseQuery",
              "Serviced Apartments": "servicedApartmentQuery",
              "Boutique Stays": "boutiqueStayQuery",
              Hostels: "hostelQuery",
              "Other Accommodation": "otherAccommodationQuery",
            };
            const normalizeAccommodationType = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
            const allowedAccommodationDetails = {};
            matchedAccommodationTypes.forEach((type) => {
              const normalized = normalizeAccommodationType(type);
              const entry = Object.entries(accommodationDetailKeyByType).find(([label]) => {
                const candidate = normalizeAccommodationType(label);
                return candidate === normalized || candidate.replace(/s$/, "") === normalized.replace(/s$/, "");
              });
              if (entry && commonQueryCompositionSnapshot.accommodationDetails?.[entry[1]] !== undefined) {
                allowedAccommodationDetails[entry[1]] = commonQueryCompositionSnapshot.accommodationDetails[entry[1]];
              }
            });

            const allowedCustomTypes = new Set(matchedAccommodationTypes.map(normalizeAccommodationType));
            const scopedComposition = {
              ...commonQueryCompositionSnapshot,
              accommodationBlocks: scopedAccommodationBlocks,
              accommodationDetails: allowedAccommodationDetails,
              otherAccommodationBaseDetails: matchedAccommodationTypes.some((type) => normalizeAccommodationType(type) === "otheraccommodation")
                ? commonQueryCompositionSnapshot.otherAccommodationBaseDetails
                : {},
              otherAccommodationTemplateValues: matchedAccommodationTypes.some((type) => normalizeAccommodationType(type) === "otheraccommodation")
                ? commonQueryCompositionSnapshot.otherAccommodationTemplateValues
                : {},
              otherAccommodationTemplates: (commonQueryCompositionSnapshot.otherAccommodationTemplates || [])
                .filter((template) => allowedCustomTypes.has(normalizeAccommodationType(template.accommodationType))),
              standaloneServices: Object.fromEntries(
                Object.entries(commonQueryCompositionSnapshot.standaloneServices || {})
                  .filter(([key]) => matchedServiceKeys.includes(key))
              ),
            };
            const scopedAccommodationTypes = accommodationMatch ? matchedAccommodationTypes : [];
            const scopedDraft = {
              ...newQueryDraft,
              services: matchedServiceKeys,
              accommodationTypes: scopedAccommodationTypes,
            };
            const scopedRequirements = {
              ...newQueryRequirements,
              accommodationTypes: scopedAccommodationTypes,
            };
            const supplierSnapshot = {
              supplierDocId: supplier.id,
              supplierId: supplier.supplierId || "",
              companyName: supplier.companyName || "",
              contactPerson: supplier.contactPerson || "",
              mobile: supplier.mobile || "",
              whatsapp: supplier.whatsapp || "",
              email: supplier.email || "",
              matchedServices: (matchedServices || []).map((service) => ({
                key: service.key,
                accommodationTypes: service.key === "Accommodation" ? matchedAccommodationTypes : [],
              })),
              generatedMessage: String(body || buildSupplierSourcingMessage(
                scopedDraft, scopedRequirements, matchedServices, supplier, scopedComposition
              )),
            };
            const saved = await createHotelSupplierQueryHistory({
              queryType: "COMMON",
              queryDraft: scopedDraft,
              requirements: scopedRequirements,
              composition: scopedComposition,
              supplierSnapshots: [supplierSnapshot],
              createdBy: auth.currentUser?.displayName || auth.currentUser?.email || auth.currentUser?.uid || null,
            });
            historyId = saved.id;
            setNewQueryHistoryId(historyId);
            setNewQueryHistorySupplierId(supplier.id);
          }

          if (channel) {
            await appendHotelSupplierQueryCommunication(historyId, supplier.id, {
              channel,
              status: "OPENED",
              message: body,
              actedBy: auth.currentUser?.displayName || auth.currentUser?.email || auth.currentUser?.uid || null,
            });
          }
          const refreshedHistory = await getHotelSupplierQueryHistory();
          setQueryHistoryRecords(refreshedHistory);
          return historyId;
        };
        const openWhatsApp = async (supplier, body, matchedServices) => {
          const rawPhone = String(supplier.whatsapp || supplier.mobile || "").replace(/\D/g, "");
          const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
          const whatsappMessage = formatWhatsAppSourcingMessage(body);
          let historyId = "";
          try {
            // Save first. Delivery automation must never determine whether the query is retained.
            historyId = await ensureCommonQueryHistory(supplier, body, matchedServices);
            await prepareWhatsAppWithOrbitzHelper(phone, whatsappMessage);
            await appendHotelSupplierQueryCommunication(historyId, supplier.id, {
              channel: "WHATSAPP",
              status: "OPENED",
              message: body,
              actedBy: auth.currentUser?.displayName || auth.currentUser?.email || auth.currentUser?.uid || null,
            });
            setQueryHistoryRecords(await getHotelSupplierQueryHistory());
            setNotice(`WhatsApp message prepared for ${supplier.companyName}. Review it and click Send manually.`);
          } catch (prepareError) {
            console.error("Unable to prepare supplier WhatsApp message:", prepareError);
            if (historyId) {
              try {
                await appendHotelSupplierQueryCommunication(historyId, supplier.id, {
                  channel: "WHATSAPP",
                  status: "FAILED",
                  message: body,
                  failureReason: String(prepareError?.message || "WhatsApp automation failed"),
                  actedBy: auth.currentUser?.displayName || auth.currentUser?.email || auth.currentUser?.uid || null,
                });
                setQueryHistoryRecords(await getHotelSupplierQueryHistory());
              } catch (historyError) {
                console.error("Unable to record WhatsApp failure in Query History:", historyError);
              }
              setNotice("WhatsApp automation failed. The query is saved in Query History as Failed. Copy the message and send it manually.");
            } else {
              setNotice(prepareError.message || "Unable to save the query to Query History. Delivery was not attempted.");
            }
          }
        };
        const openEmail = async (supplier, body, matchedServices) => {
          const recipient = String(supplier.email || "").trim();
          const subject = `Sourcing Enquiry – ${[newQueryDraft.city, newQueryDraft.stateProvince].filter(Boolean).join(", ") || "Travel Services"}`;
          const emailBody = formatWhatsAppSourcingMessage(body);
          const url = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipient)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody)}`;
          // Reserve the tab synchronously, save first, then navigate to Gmail.
          const emailWindow = window.open("about:blank", "_blank");
          let historyId = "";
          try {
            historyId = await ensureCommonQueryHistory(supplier, body, matchedServices);
            if (!emailWindow) throw new Error("Email composer popup was blocked. Please allow pop-ups for this site.");
            emailWindow.location.href = url;
            await appendHotelSupplierQueryCommunication(historyId, supplier.id, {
              channel: "EMAIL",
              status: "OPENED",
              message: body,
              actedBy: auth.currentUser?.displayName || auth.currentUser?.email || auth.currentUser?.uid || null,
            });
            setQueryHistoryRecords(await getHotelSupplierQueryHistory());
            setNotice(`Email prepared for ${supplier.companyName}. History status: Opened. Mark it Sent after sending manually.`);
          } catch (deliveryError) {
            console.error("Unable to open supplier email composer:", deliveryError);
            if (emailWindow && !emailWindow.closed) emailWindow.close();
            if (historyId) {
              try {
                await appendHotelSupplierQueryCommunication(historyId, supplier.id, {
                  channel: "EMAIL",
                  status: "FAILED",
                  message: body,
                  failureReason: String(deliveryError?.message || "Email automation failed"),
                  actedBy: auth.currentUser?.displayName || auth.currentUser?.email || auth.currentUser?.uid || null,
                });
                setQueryHistoryRecords(await getHotelSupplierQueryHistory());
              } catch (historyError) {
                console.error("Unable to record Email failure in Query History:", historyError);
              }
              setNotice("Email automation failed. The query is saved in Query History as Failed. Copy the message and send it manually.");
            } else {
              setNotice("Unable to save the query to Query History. Email delivery was not attempted.");
            }
          }
        };
        const field = (label, key, placeholder = "", type = "text") => (
          <label key={key} style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, minWidth: 0 }}>
            {label.toUpperCase()}
            <input type={type} value={newQueryRequirements[key]} onChange={(event) => updateRequirement(key, event.target.value)} placeholder={placeholder} style={{ ...styles.input, padding: "9px 10px", fontSize: 12 }} />
          </label>
        );
        const area = (label, key, placeholder = "") => (
          <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, minWidth: 0 }}>
            {label.toUpperCase()}
            <textarea rows={2} value={newQueryRequirements[key]} onChange={(event) => updateRequirement(key, event.target.value)} placeholder={placeholder} style={{ ...styles.input, resize: "vertical", padding: "9px 10px", fontSize: 12 }} />
          </label>
        );
        const sectionTitle = (text) => <div style={{ display: "flex", alignItems: "center", gap: 9, margin: "21px 0 13px", paddingBottom: 10, borderBottom: "2px solid #D9E2F2" }}><span style={{ width: 4, height: 22, borderRadius: 4, background: "linear-gradient(180deg,#263E78,#6557B7)" }} /><div style={{ color: "#173B70", fontSize: 13, fontWeight: 950, textAlign: "left" }}>{text}</div></div>;
        const grid = (children, cols = 4) => <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fit,minmax(min(100%, ${Math.floor(900/cols)}px),1fr))`, gap: 11 }}>{children}</div>;
        const services = ["Accommodation", "Transport / Transfers", "Activities / Sightseeing", "Other Ground Services"];
        return <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setNewQueryOpen(false); }} style={{ position: "fixed", inset: 0, zIndex: 1210, display: "flex", alignItems: "center", justifyContent: "center", padding: "2vh 2vw", background: "rgba(15,23,42,.66)", backdropFilter: "blur(4px)" }}>
          <section role="dialog" aria-modal="true" aria-labelledby="hotel-new-query-title" style={{ width: "96vw", maxWidth: 1500, height: "94vh", maxHeight: "94vh", overflowY: "auto", background: "#FFFFFF", border: "1px solid #C7D2FE", borderRadius: 13, boxShadow: "0 28px 90px rgba(15,23,42,.36)" }}>
            <div style={{ position: "sticky", top: 0, zIndex: 3, padding: "15px 25px", background: "linear-gradient(110deg,#172F5F 0%,#344A91 52%,#5B4BA6 100%)", color: "#FFFFFF", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
              <div><div style={{ fontSize: 10, fontWeight: 900, letterSpacing: "1.1px", color: "#DCE7FF" }}>ORBITZ HOLIDAYS · SUPPLIER SOURCING</div><div id="hotel-new-query-title" style={{ fontSize: 21, fontWeight: 950, marginTop: 3 }}>NEW SOURCING QUERY</div><div style={{ fontSize: 12, marginTop: 4, color: "#E4EAFE" }}>Enter the operating location, select services and complete the relevant requirements below.</div></div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                <button type="button" onClick={resetNewQuery} title="Clear all fields and start a fresh query" style={{ border: "1px solid rgba(255,255,255,.48)", background: "rgba(255,255,255,.12)", color: "#FFFFFF", borderRadius: 7, padding: "8px 11px", fontSize: 10, fontWeight: 900, cursor: "pointer" }}>↻ REFRESH / RESET</button>
                <button type="button" onClick={() => setNewQueryOpen(false)} aria-label="Close new query" style={{ border: "1px solid rgba(255,255,255,.35)", background: "rgba(255,255,255,.12)", color: "#FFFFFF", borderRadius: 7, padding: "7px 11px", fontWeight: 900, cursor: "pointer" }}>✕</button>
              </div>
            </div>
            <div style={{ padding: "18px 25px 25px" }}>
              {sectionTitle("01 · ENQUIRY SCOPE & OPERATING LOCATION")}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12 }}>
                <label style={{ display: "grid", gap: 6, color: "#34436A", fontSize: 10, fontWeight: 900 }}>MARKET<OrbitzSelect value={newQueryDraft.market} onChange={e => setNewQueryDraft(v => ({ ...v, market: e.target.value, country: e.target.value === "Domestic" ? "India" : "", stateProvince: "", city: "", destination: "" }))} style={styles.input}><option>Domestic</option><option>International</option></OrbitzSelect></label>
                <label style={{ display: "grid", gap: 6, color: "#34436A", fontSize: 10, fontWeight: 900 }}>COUNTRY<input list="orbitz-new-query-countries" value={newQueryDraft.country} readOnly={newQueryDraft.market === "Domestic"} onChange={e => setNewQueryDraft(v => ({ ...v, country: e.target.value, stateProvince: "", city: "" }))} placeholder="Select or enter country" style={{ ...styles.input, background: newQueryDraft.market === "Domestic" ? "#F1F5F9" : "#FFFFFF" }} /><datalist id="orbitz-new-query-countries">{[...new Set(suppliers.flatMap((supplier) => getSupplierCoverageEntries(supplier).map((entry) => entry.country)).filter(Boolean))].sort().map(country => <option key={country} value={country} />)}</datalist></label>
                <label style={{ display: "grid", gap: 6, color: "#34436A", fontSize: 10, fontWeight: 900 }}>STATE / PROVINCE<input list="orbitz-new-query-states" value={newQueryDraft.stateProvince} onChange={e => setNewQueryDraft(v => ({ ...v, stateProvince: e.target.value, city: "" }))} placeholder={newQueryLocationLoading ? "Loading suggestions..." : "Select or enter state / province"} style={styles.input} /><datalist id="orbitz-new-query-states">{newQueryStates.map(state => <option key={state} value={state} />)}</datalist></label>
                <label style={{ display: "grid", gap: 6, color: "#34436A", fontSize: 10, fontWeight: 900 }}>CITY / DESTINATION<input list="orbitz-new-query-cities" value={newQueryDraft.city} onChange={e => setNewQueryDraft(v => ({ ...v, city: e.target.value, destination: e.target.value }))} placeholder={newQueryLocationLoading ? "Loading suggestions..." : "Select or enter city / destination"} style={styles.input} /><datalist id="orbitz-new-query-cities">{newQueryCities.map(city => <option key={city} value={city} />)}</datalist></label>
              </div>
              <div style={{ marginTop: 13, padding: 11, border: "1px solid #B8D3E8", borderRadius: 8, background: "#F7FBFE" }}>
                <label style={{ display: "grid", gap: 7, color: "#174A78", fontSize: 10, fontWeight: 900, textAlign: "left", justifyItems: "start" }}>
                  CUSTOMER DESTINATIONS (INDEPENDENT OF SUPPLIER COVERAGE)
                  <CustomerDestinationChips value={newQueryDraft.destinations || []} onChange={destinations => setNewQueryDraft(current => ({ ...current, destinations }))} inputStyle={styles.input} />
                </label>
                <div style={{ color: "#64748B", fontSize: 10, marginTop: 5 }}>Add every destination requested by the customer. These destinations appear in the enquiry but do not affect supplier matching.</div>
              </div>
              <div style={{ color: "#64748B", fontSize: 10, marginTop: 7 }}>Suggestions use the existing Hotel Master location service. You can also type a custom country, state / province or destination. {newQueryLocationLoading ? "Loading location suggestions…" : ""}</div>
              {sectionTitle("02 · SELECT SERVICES REQUIRED")}
              <div style={{ color: "#64748B", fontSize: 11, margin: "-2px 0 13px" }}>Select every service required. Its dedicated requirement fields will appear below in this same form.</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 10 }}>
                {services.map(service => { const checked = newQueryDraft.services.includes(service); return <label key={service} style={{ display: "flex", alignItems: "center", gap: 11, minHeight: 48, padding: "10px 13px", border: `1px solid ${checked ? "#8B9CF2" : "#D8DFEA"}`, borderRadius: 7, background: checked ? "linear-gradient(110deg,#EEF2FF,#F4F0FF)" : "#FFFFFF", color: "#26345B", fontSize: 12, fontWeight: 850, cursor: "pointer", boxShadow: checked ? "inset 3px 0 0 #5B4BC4" : "none" }}><input type="checkbox" checked={checked} onChange={e => handleNewQueryServiceToggle(service, e.target.checked)} style={{ width: 17, height: 17, accentColor: "#5145A8" }} />{service}</label>; })}
              </div>
              {newQueryDraft.services.includes("Accommodation") && <>{sectionTitle("03 · ACCOMMODATION REQUIREMENTS")}<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 11, marginBottom: 12 }}>
                <div style={{ gridColumn: "1 / -1", color: "#34436A", fontSize: 10, fontWeight: 900, textAlign: "left", justifySelf: "stretch" }}>ACCOMMODATION TYPE(S)<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-start", alignItems: "flex-start", textAlign: "left", gap: 8, marginTop: 8 }}>{supplierTypes.map(type => <label key={type} style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 9px", border: "1px solid #D8DFEA", borderRadius: 6, fontSize: 11, color: "#26345B", fontWeight: 750 }}><input type="checkbox" checked={newQueryRequirements.accommodationTypes.includes(type)} onChange={e => updateRequirement("accommodationTypes", e.target.checked ? [...newQueryRequirements.accommodationTypes, type] : newQueryRequirements.accommodationTypes.filter(x => x !== type))} />{type}</label>)}</div></div>
                {newQueryRequirements.accommodationTypes.includes("Hotels") && <div style={{ gridColumn: "1 / -1" }}><HotelAccommodationQueryForm value={commonQueryHotelDetails} onChange={setCommonQueryHotelDetails} /></div>}</div></>}
                {newQueryRequirements.accommodationTypes.includes("Homestays") && <div style={{ gridColumn: "1 / -1" }}><HomestayAccommodationQueryForm value={commonQueryHomestayDetails} onChange={setCommonQueryHomestayDetails} /></div>}
                {newQueryRequirements.accommodationTypes.includes("Resorts") && <div style={{ gridColumn: "1 / -1" }}><ResortAccommodationQueryForm value={commonQueryResortDetails} onChange={setCommonQueryResortDetails} /></div>}
                {newQueryRequirements.accommodationTypes.includes("Villas") && <div style={{ gridColumn: "1 / -1" }}><VillaAccommodationQueryForm value={commonQueryVillaDetails} onChange={setCommonQueryVillaDetails} /></div>}
                {newQueryRequirements.accommodationTypes.includes("Safari Camps / Tented Camps") && <div style={{ gridColumn: "1 / -1" }}><SafariCampAccommodationQueryForm value={commonQuerySafariCampDetails} onChange={setCommonQuerySafariCampDetails} /></div>}
                {newQueryRequirements.accommodationTypes.includes("Safari Lodges") && <div style={{ gridColumn: "1 / -1" }}><SafariLodgeAccommodationQueryForm value={commonQuerySafariLodgeDetails} onChange={setCommonQuerySafariLodgeDetails} /></div>}
                {newQueryRequirements.accommodationTypes.includes("Guest Houses") && <div style={{ gridColumn: "1 / -1" }}><GuestHouseAccommodationQueryForm value={commonQueryGuestHouseDetails} onChange={setCommonQueryGuestHouseDetails} /></div>}
                {newQueryRequirements.accommodationTypes.includes("Serviced Apartments") && <div style={{ gridColumn: "1 / -1" }}><ServicedApartmentAccommodationQueryForm value={commonQueryServicedApartmentDetails} onChange={setCommonQueryServicedApartmentDetails} /></div>}
                {newQueryRequirements.accommodationTypes.includes("Boutique Stays") && <div style={{ gridColumn: "1 / -1" }}><BoutiqueStayAccommodationQueryForm value={commonQueryBoutiqueStayDetails} onChange={setCommonQueryBoutiqueStayDetails} /></div>}
                {newQueryRequirements.accommodationTypes.includes("Hostels") && <div style={{ gridColumn: "1 / -1" }}><HostelAccommodationQueryForm value={commonQueryHostelDetails} onChange={setCommonQueryHostelDetails} /></div>}
                {newQueryRequirements.accommodationTypes.some((type) => String(type || "").trim().toLocaleLowerCase() === "other accommodation") && (
                  <div style={{ gridColumn: "1 / -1", border: "1px solid #0369A1", marginBottom: 14, background: "#FFFFFF" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "#0369A1", borderBottom: "1px solid #075985", color: "#FFFFFF", fontSize: 13, fontWeight: 950 }}>
                      OTHER ACCOMMODATION · ACCOMMODATION REQUIREMENTS
                    </div>
                    <div style={{ padding: 15 }}>
                      <CommonOtherAccommodationBaseForm
                        value={commonQueryOtherAccommodationBaseDetails["Other Accommodation"] || {
                          itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
                          accommodationTypeCustom: "", unitConfiguration: "", unitConfigurationCustom: "",
                          units: "1", bedrooms: "", bathrooms: "", adults: "2", children: "0", childrenAges: "",
                          occupancy: "", mealArrangement: "", bathroomType: "", facilities: "", customRequirements: "", specialRequirements: "",
                        }}
                        onChange={(updater) => setCommonQueryOtherAccommodationBaseDetails((current) => {
                          const key = "Other Accommodation";
                          const previous = current[key] || {
                            itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
                            accommodationTypeCustom: "", unitConfiguration: "", unitConfigurationCustom: "",
                            units: "1", bedrooms: "", bathrooms: "", adults: "2", children: "0", childrenAges: "",
                            occupancy: "", mealArrangement: "", bathroomType: "", facilities: "", customRequirements: "", specialRequirements: "",
                          };
                          return { ...current, [key]: typeof updater === "function" ? updater(previous) : updater };
                        })}
                      />
                    </div>
                  </div>
                )}
                {(Array.isArray(accommodationTemplates) ? accommodationTemplates : [])
                  .filter((template) => template && template.isActive !== false
                    && (newQueryRequirements.accommodationTypes || []).some((type) => String(type).trim().toLocaleLowerCase() === String(template.accommodationType || "").trim().toLocaleLowerCase())
                    && !STANDARD_SUPPLIER_TYPES.some((standardType) => standardType.toLocaleLowerCase() === String(template.accommodationType || "").trim().toLocaleLowerCase()))
                  .map((template, templateIndex) => {
                    const customAccommodationPalette = [
                      ["#7C2D12", "#9A3412"], ["#365314", "#4D7C0F"], ["#164E63", "#0E7490"],
                      ["#581C87", "#7E22CE"], ["#713F12", "#A16207"], ["#1E3A8A", "#1D4ED8"],
                    ];
                    const customColor = customAccommodationPalette[templateIndex % customAccommodationPalette.length];
                    return (
                    <div key={template.templateId || template.accommodationType} style={{ gridColumn: "1 / -1", border: `1px solid ${customColor[1]}`, marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: customColor[0], borderBottom: `1px solid ${customColor[1]}`, color: "#FFFFFF", fontSize: 13, fontWeight: 950 }}>
                        {String(template.accommodationType || "OTHER ACCOMMODATION").toLocaleUpperCase()} · ACCOMMODATION REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        <CommonOtherAccommodationBaseForm
                          value={commonQueryOtherAccommodationBaseDetails[String(template.accommodationType || "").trim()] || {
                            itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
                            accommodationTypeCustom: "", unitConfiguration: "", unitConfigurationCustom: "",
                            units: "1", bedrooms: "", bathrooms: "", adults: "2", children: "0", childrenAges: "",
                            occupancy: "", mealArrangement: "", bathroomType: "", facilities: "", customRequirements: "", specialRequirements: "",
                          }}
                          onChange={(updater) => setCommonQueryOtherAccommodationBaseDetails((current) => {
                            const key = String(template.accommodationType || "").trim();
                            const previous = current[key] || {
                              itinerary: [{ destination: "", nights: "", checkIn: "", checkOut: "" }],
                              accommodationTypeCustom: "", unitConfiguration: "", unitConfigurationCustom: "",
                              units: "1", bedrooms: "", bathrooms: "", adults: "2", children: "0", childrenAges: "",
                              occupancy: "", mealArrangement: "", bathroomType: "", facilities: "", customRequirements: "", specialRequirements: "",
                            };
                            return { ...current, [key]: typeof updater === "function" ? updater(previous) : updater };
                          })}
                        />
                        {template.description ? <div style={{ marginBottom: 12, padding: 10, background: "#F7F8FF", border: "1px solid #DCE3F5", color: "#526184", fontSize: 12 }}>{template.description}</div> : null}
                        {(template.fields || []).length ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 11 }}>
                          {(template.fields || []).map((field) => {
                            const fieldKey = String(field.name || field.id || field.label || "").trim();
                            const valueKey = `${String(template.accommodationType || "").trim()}::${fieldKey}`;
                            const configuredDefault = field.defaultValue ?? field.default ?? field.initialValue ?? (field.type === "multiselect" ? [] : "");
                            const value = commonQueryOtherAccommodationTemplateValues[valueKey] ?? configuredDefault;
                            const commonStyle = { width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", borderRadius: 6, padding: "9px 10px", fontSize: 12, color: "#172554", background: "#FFFFFF" };
                            const setValue = (nextValue) => setCommonQueryOtherAccommodationTemplateValues((current) => ({ ...current, [valueKey]: nextValue }));
                            return <div key={field.id || valueKey} style={{ display: "grid", alignContent: "start", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, gridColumn: field.type === "textarea" || field.type === "multiselect" ? "span 2" : "span 1" }}>
                              <span>{String(field.label || fieldKey).toLocaleUpperCase()}{field.required ? " *" : ""}</span>
                              {field.type === "textarea" ? <textarea value={value} onChange={(e) => setValue(e.target.value)} rows={2} style={{ ...commonStyle, resize: "vertical" }} />
                                : field.type === "select" ? <OrbitzSelect value={value} onChange={(e) => setValue(e.target.value)} style={{ ...commonStyle, height: 38 }}><option value="">Select</option>{(field.options || []).map((option) => <option key={option} value={option}>{option}</option>)}</OrbitzSelect>
                                : field.type === "multiselect" ? <OrbitzSelect multiple value={Array.isArray(value) ? value : []} onChange={(e) => setValue(Array.from(e.target.selectedOptions, (option) => option.value))} style={{ ...commonStyle, minHeight: 84 }}>{(field.options || []).map((option) => <option key={option} value={option}>{option}</option>)}</OrbitzSelect>
                                : field.type === "checkbox" ? <OrbitzSelect value={value} onChange={(e) => setValue(e.target.value)} style={{ ...commonStyle, height: 38 }}><option value="">Select</option><option value="Yes">Yes</option><option value="No">No</option></OrbitzSelect>
                                : <input type={["number", "date", "time"].includes(field.type) ? field.type : "text"} value={value} onChange={(e) => setValue(e.target.value)} style={{ ...commonStyle, height: 38 }} />}
                            </div>;
                          })}
                        </div> : <div style={{ color: "#64748B", fontSize: 12 }}>No additional fields are configured for this accommodation type yet.</div>}
                      </div>
                    </div>
                  ); })}
              {newQueryDraft.services.includes("Transport / Transfers") && <>
                {sectionTitle("04 · TRANSPORT / TRANSFERS REQUIREMENTS")}
                {(() => {
                  const transportFields = [
                    ["TRAVEL DATE", "travelDate", "date", ""],
                    ["PICKUP TIME", "pickupTime", "time", ""],
                    ["PICKUP LOCATION", "pickupLocation", "text", "Enter pickup point"],
                    ["DROP LOCATION", "dropLocation", "text", "Enter drop point"],
                    ["VEHICLE CATEGORY", "vehicleCategory", "select", ""],
                    ["NO. OF VEHICLES", "vehicleQuantity", "number", ""],
                    ["PASSENGER COUNT", "passengerCount", "number", ""],
                    ["LUGGAGE", "luggage", "text", "e.g. 4 large + 2 small bags"],
                  ];
                  const renderTransportFields = (values, onChange, idPrefix) => <>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 10 }}>
                      {transportFields.map(([label, key, type, placeholder]) => <label key={`${idPrefix}-${key}`} style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                        {label}
                        {type === "select" ? <OrbitzSelect value={values[key] || ""} onChange={e => onChange(key, e.target.value)} style={{ ...styles.input, padding: "9px 10px", fontSize: 12 }}><option value="">Select vehicle</option><option>Hatchback</option><option>Sedan</option><option>SUV</option><option>MUV</option><option>Premium SUV</option><option>Tempo Traveller</option><option>Mini Bus</option><option>Coach / Bus</option><option>Any suitable vehicle</option></OrbitzSelect> : <input type={type} min={type === "number" ? "1" : undefined} value={values[key] || ""} placeholder={placeholder} onChange={e => onChange(key, e.target.value)} style={{ ...styles.input, padding: "9px 10px", fontSize: 12 }} />}
                      </label>)}
                    </div>
                    <label style={{ display: "grid", gap: 6, marginTop: 11, color: "#4C1D95", fontSize: 10, fontWeight: 900, textAlign: "left" }}><span style={{ display: "block", textAlign: "left", padding: "6px 9px", borderRadius: 5, background: "#EDE9FE", borderLeft: "3px solid #7C3AED", color: "#4C1D95" }}>ROUTE / DAY-WISE VEHICLE ITINERARY</span><textarea value={values.routeItinerary || ""} onChange={e => onChange("routeItinerary", e.target.value)} rows={3} placeholder="Enter route or day-wise itinerary, if multiple stops are required..." style={{ ...styles.input, resize: "vertical", padding: "9px 10px", fontSize: 12 }} /></label>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 10, marginTop: 10 }}>
                      <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>VEHICLE PREFERENCE / SPECIAL INSTRUCTIONS<textarea value={values.vehiclePreference || ""} onChange={e => onChange("vehiclePreference", e.target.value)} rows={2} placeholder="e.g. AC vehicle, carrier, luggage space..." style={{ ...styles.input, resize: "vertical", padding: "9px 10px", fontSize: 12 }} /></label>
                      <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>OTHER TRANSPORT REQUIREMENTS<textarea value={values.specialRequirements || ""} onChange={e => onChange("specialRequirements", e.target.value)} rows={2} placeholder="Any additional transfer or vehicle requirements..." style={{ ...styles.input, resize: "vertical", padding: "9px 10px", fontSize: 12 }} /></label>
                    </div>
                  </>;
                  const selectedAccommodationTypes = newQueryRequirements.accommodationTypes || [];
                  if (selectedAccommodationTypes.length) return <div style={{ display: "grid", gap: 12 }}>
                    {selectedAccommodationTypes.map(category => {
                      const block = commonQueryAccommodationBlocks.find(item => String(item.category).toLowerCase() === String(category).toLowerCase()) || createAccommodationEnquiryBlock(category);
                      const values = block.serviceRequirements?.["Transport / Transfers"] || {};
                      return <section key={category} style={{ border: "1px solid #C4B5FD", borderRadius: 8, padding: 12, background: "linear-gradient(180deg,#FAF7FF 0%,#FFFFFF 42%)", overflow: "hidden" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", margin: "-12px -12px 12px", padding: "9px 13px", background: "linear-gradient(90deg,#5B21B6,#8B5CF6)", color: "#FFFFFF", fontSize: 11, fontWeight: 950, letterSpacing: ".025em" }}>{category.toUpperCase()} · INDEPENDENT TRANSPORT REQUIREMENTS</div>
                        {renderTransportFields(values, (key, value) => setCommonQueryAccommodationBlocks(current => updateAccommodationEnquiryBlock(current, category, "Transport / Transfers", key, value)), category)}
                      </section>;
                    })}
                  </div>;
                  const values = commonQueryStandaloneServices["Transport / Transfers"] || {};
                  return <section style={{ border: "1px solid #C4B5FD", borderRadius: 8, padding: 12, background: "linear-gradient(180deg,#FAF7FF 0%,#FFFFFF 42%)", overflow: "hidden" }}>
                    <div style={{ margin: "-12px -12px 12px", padding: "9px 13px", background: "linear-gradient(90deg,#5B21B6,#8B5CF6)", color: "#FFFFFF", textAlign: "left", fontSize: 11, fontWeight: 950, letterSpacing: ".025em" }}>TRANSPORT / TRANSFERS ENQUIRY</div>
                    {renderTransportFields(values, (key, value) => setCommonQueryStandaloneServices(current => ({ ...createStandaloneServiceEnquiries(current), ["Transport / Transfers"]: { ...(current["Transport / Transfers"] || {}), [key]: value } })), "standalone-transport")}
                  </section>;
                })()}
              </>}
              {newQueryDraft.services.includes("Activities / Sightseeing") && <>{sectionTitle("05 · ACTIVITIES / SIGHTSEEING REQUIREMENTS")}{(() => {
                const activityFields = [
                  ["DESTINATION", "destination", "text", "Enter destination"],
                  ["SIGHTSEEING DATE", "sightseeingDate", "date", ""],
                  ["DURATION", "duration", "text", "Half day / Full day"],
                  ["ADULTS", "adults", "number", ""],
                  ["CHILDREN", "children", "number", ""],
                  ["CHILDREN AGES", "childrenAges", "text", "e.g. 5, 9"],
                  ["GUIDE REQUIRED", "guideRequired", "text", "Yes / No"],
                  ["TICKETS REQUIRED", "ticketsRequired", "text", "Yes / No"],
                  ["TRANSFERS REQUIRED", "transfersRequired", "text", "Yes / No"],
                ];
                const renderActivityFields = (values, onChange, prefix) => <>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 10 }}>
                    {activityFields.map(([label, key, type, placeholder]) => <label key={`${prefix}-${key}`} style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>{label}<input type={type} min={type === "number" ? "0" : undefined} value={values[key] || ""} placeholder={placeholder} onChange={e => onChange(key, e.target.value)} style={{ ...styles.input, padding: "9px 10px", fontSize: 12 }} /></label>)}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 10, marginTop: 11 }}>
                    <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>ACTIVITIES / PLACES<textarea rows={3} value={values.activities || ""} onChange={e => onChange("activities", e.target.value)} placeholder="Enter activities, sightseeing places or experiences" style={{ ...styles.input, resize: "vertical", padding: "9px 10px", fontSize: 12 }} /></label>
                    <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, textAlign: "left", justifyItems: "start"}}>SPECIAL ACTIVITY REQUIREMENTS<textarea rows={3} value={values.specialRequirements || ""} onChange={e => onChange("specialRequirements", e.target.value)} placeholder="Guide, tickets, timing or other preferences" style={{ ...styles.input, resize: "vertical", padding: "9px 10px", fontSize: 12 }} /></label>
                  </div>
                </>;
                const categories = newQueryRequirements.accommodationTypes || [];
                if (categories.length) return <div style={{ display: "grid", gap: 12 }}>{categories.map(category => {
                  const block = commonQueryAccommodationBlocks.find(item => String(item.category).toLowerCase() === String(category).toLowerCase()) || createAccommodationEnquiryBlock(category);
                  const values = block.serviceRequirements?.["Activities / Sightseeing"] || {};
                  return <section key={category} style={{ border: "1px solid #86C99A", borderRadius: 8, padding: 12, background: "linear-gradient(180deg,#F2FBF4 0%,#FFFFFF 42%)", overflow: "hidden" }}><div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", margin: "-12px -12px 12px", padding: "9px 13px", background: "linear-gradient(90deg,#166534,#22A05A)", color: "#FFFFFF", fontSize: 11, fontWeight: 950, letterSpacing: ".025em" }}>{category.toUpperCase()} · INDEPENDENT ACTIVITIES REQUIREMENTS</div>{renderActivityFields(values, (key, value) => setCommonQueryAccommodationBlocks(current => updateAccommodationEnquiryBlock(current, category, "Activities / Sightseeing", key, value)), `activities-${category}`)}</section>;
                })}</div>;
                const values = commonQueryStandaloneServices["Activities / Sightseeing"] || {};
                return <section style={{ border: "1px solid #86C99A", borderRadius: 8, padding: 12, background: "#F2FBF4", overflow: "hidden" }}><div style={{ margin: "-12px -12px 12px", padding: "9px 13px", background: "linear-gradient(90deg,#166534,#22A05A)", color: "#FFFFFF", textAlign: "left", fontSize: 11, fontWeight: 950 }}>STANDALONE ACTIVITIES ENQUIRY</div>{renderActivityFields(values, (key, value) => setCommonQueryStandaloneServices(current => updateStandaloneServiceEnquiry(current, "Activities / Sightseeing", key, value)), "standalone-activities")}</section>;
              })()}</>}
              {newQueryDraft.services.includes("Other Ground Services") && <>{sectionTitle("06 · OTHER GROUND SERVICES REQUIREMENTS")}{(() => {
                const otherGroundFields = [
                  ["SERVICE REQUIRED", "serviceName", "text", "e.g. porter, permits, local assistance"],
                  ["DESTINATION / SERVICE LOCATION", "destination", "text", "City, destination or exact location"],
                  ["SERVICE DATE", "serviceDate", "date", ""],
                  ["REPORTING / START TIME", "reportingTime", "time", ""],
                  ["DURATION", "duration", "text", "e.g. 3 hours / full day"],
                  ["QUANTITY", "quantity", "number", ""],
                  ["UNIT / BASIS", "unit", "text", "e.g. per person / per vehicle"],
                  ["PASSENGER / PARTICIPANT COUNT", "passengerCount", "number", "If applicable"],
                ];
                const renderOtherGroundFields = (values, onChange, prefix) => <>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 10 }}>
                    {otherGroundFields.map(([label, key, type, placeholder]) => <label key={`${prefix}-${key}`} style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>{label}<input type={type} min={type === "number" ? "0" : undefined} value={values[key] || ""} placeholder={placeholder} onChange={e => onChange(key, e.target.value)} style={{ ...styles.input, padding: "9px 10px", fontSize: 12 }} /></label>)}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 10, marginTop: 11 }}>
                    <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>SERVICE SPECIFICATIONS<textarea rows={3} value={values.serviceSpecifications || ""} onChange={e => onChange("serviceSpecifications", e.target.value)} placeholder="Describe exactly what service or arrangement is required, including scope and inclusions..." style={{ ...styles.input, resize: "vertical", padding: "9px 10px", fontSize: 12 }} /></label>
                    <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, textAlign: "left", justifyItems: "start"}}>SPECIAL REQUIREMENTS / INSTRUCTIONS<textarea rows={3} value={values.specialRequirements || ""} onChange={e => onChange("specialRequirements", e.target.value)} placeholder="Any timing, coordination, guest assistance or other special instructions..." style={{ ...styles.input, resize: "vertical", padding: "9px 10px", fontSize: 12 }} /></label>
                  </div>
                </>;
                const categories = newQueryRequirements.accommodationTypes || [];
                if (categories.length) return <div style={{ display: "grid", gap: 12 }}>{categories.map(category => {
                  const block = commonQueryAccommodationBlocks.find(item => String(item.category).toLowerCase() === String(category).toLowerCase()) || createAccommodationEnquiryBlock(category);
                  const values = block.serviceRequirements?.["Other Ground Services"] || {};
                  return <section key={category} style={{ border: "1px solid #FDBA74", borderRadius: 8, padding: 12, background: "linear-gradient(180deg,#FFF8F1 0%,#FFFFFF 42%)", overflow: "hidden" }}><div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", margin: "-12px -12px 12px", padding: "9px 13px", background: "linear-gradient(90deg,#9A3412,#EA7A24)", color: "#FFFFFF", fontSize: 11, fontWeight: 950, letterSpacing: ".025em" }}>{category.toUpperCase()} · INDEPENDENT OTHER GROUND SERVICES REQUIREMENTS</div>{renderOtherGroundFields(values, (key, value) => setCommonQueryAccommodationBlocks(current => updateAccommodationEnquiryBlock(current, category, "Other Ground Services", key, value)), `other-ground-${category}`)}</section>;
                })}</div>;
                const values = commonQueryStandaloneServices["Other Ground Services"] || {};
                return <section style={{ border: "1px solid #FDBA74", borderRadius: 8, padding: 12, background: "#FFF8F1", overflow: "hidden" }}><div style={{ margin: "-12px -12px 12px", padding: "9px 13px", background: "linear-gradient(90deg,#9A3412,#EA7A24)", color: "#FFFFFF", textAlign: "left", fontSize: 11, fontWeight: 950 }}>STANDALONE OTHER GROUND SERVICES ENQUIRY</div>{renderOtherGroundFields(values, (key, value) => setCommonQueryStandaloneServices(current => updateStandaloneServiceEnquiry(current, "Other Ground Services", key, value)), "standalone-other-ground")}</section>;
              })()}</>}
              {newQueryDraft.services.length > 0 && <>{sectionTitle("07 · GENERATED ENQUIRY MESSAGE")}<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,280px),1fr))", gap: 12, alignItems: "stretch" }}><div style={{ border: "1px solid #C7D9EE", borderLeft: "4px solid #6B91BD", borderRadius: 9, background: "linear-gradient(145deg,#EDF4FC 0%,#F5F8FD 58%,#F1F6FB 100%)", boxShadow: "inset 0 1px 3px rgba(36,75,120,.05)", padding: 17, whiteSpace: "pre-wrap", color: "#0B1F33", fontSize: 13, fontWeight: 550, lineHeight: 1.8, textAlign: "left", minHeight: 310, maxHeight: 430, overflowY: "auto" }}>{formatGeneratedMessageDates(message)}</div><aside style={{ border: "1px solid #CBD5E1", borderRadius: 10, background: "linear-gradient(155deg,#F8FAFF 0%,#FFFFFF 72%)", padding: 0, display: "flex", flexDirection: "column", gap: 0, overflow: "hidden", boxShadow: "0 3px 12px rgba(23,50,77,.06)" }}>
  <div style={{ padding: "13px 15px", background: "linear-gradient(100deg,#173B70,#245B91)", borderBottom: "3px solid #4F8DBD", color: "#FFFFFF", fontSize: 12, fontWeight: 950, letterSpacing: ".055em", textAlign: "left" }}>ENQUIRY SUMMARY</div>
  <div style={{ padding: 14, display: "grid", gap: 12 }}>
    <section style={{ border: "1px solid #B7E4E2", borderLeft: "4px solid #0F8B8D", borderRadius: 7, background: "#F0FAFA", padding: "10px 11px" }}>
      <div style={{ color: "#0F766E", fontSize: 10, fontWeight: 900, letterSpacing: ".045em", textAlign: "left" }}>DESTINATION</div>
      <div style={{ color: "#164E63", fontSize: 13, fontWeight: 850, marginTop: 5, textAlign: "left" }}>{(Array.isArray(newQueryDraft.destinations) && newQueryDraft.destinations.length ? newQueryDraft.destinations.join(" • ") : [newQueryDraft.city, newQueryDraft.stateProvince, newQueryDraft.country].filter(Boolean).join(", ")) || "Not specified"}</div>
    </section>
    <section style={{ border: "1px solid #D8CCF4", borderLeft: "4px solid #7652B5", borderRadius: 7, background: "#F7F4FD", padding: "10px 11px" }}>
      <div style={{ color: "#6841A5", fontSize: 10, fontWeight: 900, letterSpacing: ".045em", textAlign: "left" }}>SELECTED SERVICES</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8, justifyContent: "flex-start" }}>{newQueryDraft.services.map((service) => {
        const serviceStyle = service === "Accommodation" ? { background: "#DCEBFA", color: "#174A78", border: "1px solid #B7D2EE" } : service === "Transport / Transfers" ? { background: "#F0E5FF", color: "#6336A0", border: "1px solid #D7C0F5" } : service === "Activities / Sightseeing" ? { background: "#E1F4E8", color: "#17663B", border: "1px solid #B9E1C8" } : { background: "#FFF0D9", color: "#95520B", border: "1px solid #F2D4A5" };
        return <span key={service} style={{ borderRadius: 18, padding: "6px 9px", ...serviceStyle, fontSize: 10, fontWeight: 850, lineHeight: 1.2 }}>{service}</span>;
      })}</div>
    </section>
    <section style={{ border: "1px solid #C6E7D1", borderLeft: "4px solid #23834A", borderRadius: 7, background: "#F1FAF4", padding: "10px 11px" }}>
      <div style={{ color: "#237344", fontSize: 10, fontWeight: 900, letterSpacing: ".045em", textAlign: "left" }}>MATCHING SUPPLIERS</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 7, marginTop: 3 }}><span style={{ color: "#14532D", fontSize: 25, fontWeight: 950, lineHeight: 1.1 }}>{matchedSuppliers.length}</span><span style={{ color: "#47745A", fontSize: 10, fontWeight: 700 }}>supplier{matchedSuppliers.length === 1 ? "" : "s"} matched</span></div>
    </section>
    <div style={{ marginTop: 1, padding: "9px 10px", borderRadius: 6, background: "#F1F5F9", color: "#64748B", fontSize: 10, lineHeight: 1.55, textAlign: "left" }}>Supplier-specific messages address the registered contact person, or the company name when no contact person is available.</div>
  </div>
</aside></div><div style={{ display: "flex", justifyContent: "flex-start", alignItems: "center", gap: 12, flexWrap: "wrap", marginTop: 12 }}><span style={{ color: "#64748B", fontSize: 10 }}>Only selected service sections and completed fields are included. Review each supplier-specific message below before delivery.</span></div></>}
              {newQueryDraft.services.length > 0 && <>
                {sectionTitle("08 · MATCHING REGISTERED SUPPLIERS")}
                <div style={{ color: "#64748B", fontSize: 11, marginBottom: 12 }}>Matches are based on the selected market and country. State / province and city are optional filters you can select whenever you need to narrow the results. Supplier accommodation categories and service capabilities are also considered. Select the suppliers you want to contact.</div>
                {!newQueryDraft.country ? <div style={{ padding: 13, border: "1px solid #F3D49A", background: "#FFFBEB", borderRadius: 8, color: "#92400E", fontSize: 11 }}>Enter a country to find suppliers with matching registered coverage. State / province and city are optional filters.</div> : matchedSuppliers.length === 0 ? <div style={{ padding: 13, border: "1px solid #FECACA", background: "#FFF7F7", borderRadius: 8, color: "#991B1B", fontSize: 11 }}>No active suppliers match this location and the selected services. Check the location or selected service requirements.</div> : <div style={{ display: "grid", gap: 9 }}>
                  {matchedSuppliers.map(({ supplier, coverageEntries, matchedServices }) => {
                    const selectedForContact = newQuerySelectedSupplierIds.includes(supplier.id);
                    const matchedAccommodation = matchedServices.find((service) => service.key === "Accommodation");
                    const serviceNames = matchedServices.map((service) => service.key === "Accommodation" ? `Accommodation (${service.accommodationTypes.join(", ") || "registered types"})` : service.key);
                    const supplierMessage = buildSupplierSourcingMessage(newQueryDraft, newQueryRequirements, matchedServices, supplier, commonQueryCompositionSnapshot);
                    const rawPhone = String(supplier.whatsapp || supplier.mobile || "").replace(/\D/g, "");
                    const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
                    return <div key={supplier.id} style={{ border: `1px solid ${selectedForContact ? "#8295E8" : "#D8DFEA"}`, borderRadius: 8, padding: 12, background: selectedForContact ? "#F5F6FF" : "#FFFFFF", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                      <label style={{ display: "flex", alignItems: "flex-start", gap: 10, flex: "1 1 360px", cursor: "pointer" }}><input type="checkbox" checked={selectedForContact} onChange={(event) => setNewQuerySelectedSupplierIds((current) => event.target.checked ? [...current, supplier.id] : current.filter((id) => id !== supplier.id))} style={{ marginTop: 3, accentColor: "#344A91" }} /><span style={{ display: "grid", gap: 6 }}>
                        <strong style={{ color: "#173B70", fontSize: 13, fontWeight: 950 }}>{supplier.companyName}</strong>
                        <span style={{ display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: 5, width: "fit-content", maxWidth: "100%", padding: "6px 9px", borderRadius: 5, background: "#EAF2FC", border: "1px solid #BFD3EC", color: "#174A78", fontSize: 11, fontWeight: 900, lineHeight: 1.4 }}>
                          <span>{supplier.supplierId || "Supplier ID unavailable"}</span>
                          <span style={{ color: "#6B829B" }}>·</span>
                          <span>{coverageEntries.map(getCoverageLocationLabel).join(" / ") || "Location not specified"}</span>
                        </span>
                        <span style={{ display: "block", color: "#34436A", fontSize: 10, fontWeight: 800, marginTop: 1 }}>{serviceNames.join(" · ")}</span>
                      </span></label>
                      <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          disabled={!selectedForContact}
                          onClick={async () => {
                            try {
                              if (!navigator?.clipboard?.writeText) {
                                setNotice("Clipboard access is unavailable in this browser. Please copy the message from the preview.");
                                return;
                              }
                              await navigator.clipboard.writeText(supplierMessage);
                              setNotice(`Supplier-specific enquiry copied for ${supplier.companyName}.`);
                            } catch (copyError) {
                              console.error("Unable to copy supplier enquiry:", copyError);
                              setNotice("Unable to copy this message. Check browser clipboard permissions.");
                            }
                          }}
                          title={selectedForContact ? "Copy this supplier's individual enquiry message" : "Select this supplier first"}
                          style={{ ...styles.secondary, padding: "8px 11px", fontSize: 10, opacity: selectedForContact ? 1 : .45 }}
                        >⧉ COPY MESSAGE</button>
                        <button type="button" disabled={!selectedForContact} onClick={() => openWhatsApp(supplier, supplierMessage, matchedServices)} title={selectedForContact ? (phone ? "Open WhatsApp with supplier-specific enquiry" : "Open WhatsApp to choose or enter a recipient") : "Select this supplier first"} style={{ ...styles.primary, padding: "8px 11px", fontSize: 10, opacity: selectedForContact ? 1 : .45 }}>WHATSAPP</button>
                        <button type="button" disabled={!selectedForContact} onClick={() => openEmail(supplier, supplierMessage, matchedServices)} title={selectedForContact ? (supplier.email ? "Open Gmail composer" : "Open Gmail composer and enter recipient manually") : "Select this supplier first"} style={{ ...styles.secondary, padding: "8px 11px", fontSize: 10, opacity: selectedForContact ? 1 : .45 }}>EMAIL</button>
                      </div>
                    </div>;
                  })}
                </div>}
                {matchedSuppliers.length > 0 && <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 10, padding: 11, borderRadius: 7, background: "#F1F5FB" }}><span style={{ color: "#34436A", fontSize: 11, fontWeight: 850 }}>{newQuerySelectedSupplierIds.filter((id) => matchedSuppliers.some((match) => match.supplier.id === id)).length} SUPPLIER(S) SELECTED</span><span style={{ color: "#64748B", fontSize: 10 }}>Each supplier receives only the services matched to its registered coverage and capabilities.</span></div>}
              </>}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginTop: 22, paddingTop: 15, borderTop: "1px solid #E4E8F2" }}>
                <span style={{ color: "#52617F", fontSize: 11, fontWeight: 900 }}>{newQueryDraft.services.length} SERVICE(S) SELECTED</span>
                <button type="button" onClick={() => setNewQueryOpen(false)} style={styles.secondary}>CLOSE</button>
              </div>
            </div>
          </section>
        </div>;
      })()}


      {querySupplier && (
        <div role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            setQuerySupplier(null);
            setQuerySelectedServices([]);
            setQueryStage("services");
          }
        }} style={{ position: "fixed", inset: 0, zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", padding: 14, background: "rgba(15,23,42,.64)", backdropFilter: "blur(4px)" }}>
          <section role="dialog" aria-modal="true" aria-labelledby="hotel-supplier-query-title" style={{ width: "min(1120px, 100%)", maxHeight: "92vh", overflowY: "auto", background: "#FFFFFF", border: "1px solid #C7D2FE", borderRadius: 12, boxShadow: "0 28px 90px rgba(15,23,42,.34)" }}>
            <div style={{ padding: "18px 26px", background: "linear-gradient(110deg,#172F5F 0%,#344A91 52%,#5B4BA6 100%)", color: "#FFFFFF", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 18, flexWrap: "wrap", textAlign: "left" }}>
              <div style={{ minWidth: 0, flex: "1 1 420px", textAlign: "left" }}>
                <div style={{ fontSize: 10, fontWeight: 900, letterSpacing: "1.1px", color: "#DCE7FF", textAlign: "left" }}>ORBITZ HOLIDAYS · SUPPLIER SOURCING</div>
                <div id="hotel-supplier-query-title" style={{ fontSize: 21, fontWeight: 950, marginTop: 4, letterSpacing: ".2px", textAlign: "left" }}>CONSOLIDATED QUERY</div>
                <div style={{ fontSize: 12, marginTop: 5, color: "#E4EAFE", textAlign: "left" }}>{querySupplier.companyName} · {querySupplier.supplierId}</div>
                {queryCoverageEntries.length > 0 && (
                  <div style={{ fontSize: 10, lineHeight: 1.5, marginTop: 5, color: "#DCE7FF", textAlign: "left" }}>
                    <span style={{ fontWeight: 900 }}>REGISTERED OPERATING COVERAGE: </span>
                    {queryCoverageEntries.map((entry) => `${getCoverageLocationLabel(entry)} · ${String(entry.market || "Domestic")}`).join("  |  ")}
                  </div>
                )}
              </div>
              <div style={{ padding: "8px 13px", background: "rgba(255,255,255,.13)", border: "1px solid rgba(255,255,255,.25)", fontSize: 10, fontWeight: 900, letterSpacing: ".5px", textAlign: "center", flex: "0 0 auto" }}>
                {queryStage === "services" ? "STEP 1 · SERVICE SELECTION" : "STEP 2 · QUERY REQUIREMENTS"}
              </div>
            </div>
            <div style={{ padding: "20px 25px 24px" }}>
              {queryStage === "services" ? (
                <>

                  <div style={{ marginBottom: 15, padding: 12, border: "1px solid #B8D3E8", borderRadius: 8, background: "#F7FBFE" }}>
                    <label style={{ display: "grid", gap: 7, color: "#174A78", fontSize: 10, fontWeight: 900, textAlign: "left", justifyItems: "start" }}>
                      CUSTOMER DESTINATIONS (INDEPENDENT OF SUPPLIER COVERAGE)
                      <CustomerDestinationChips value={individualCustomerDestinations} onChange={setIndividualCustomerDestinations} inputStyle={styles.input} />
                    </label>
                  </div>
                  <div style={{ color: "#202B55", fontSize: 13, fontWeight: 950, marginBottom: 5, textAlign: "left", width: "100%" }}>SELECT SERVICES FOR THIS ENQUIRY</div>
                  <div style={{ color: "#64748B", fontSize: 11, marginBottom: 15 }}>Services are preloaded from this supplier's registered offering. Select or deselect according to the client's current requirement.</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 10 }}>
                    {getDirectoryServiceLabels(querySupplier, activeQueryCoverage).map((service) => {
                      const checked = querySelectedServices.includes(service);
                      return (
                        <label key={service} style={{ display: "flex", alignItems: "center", gap: 11, minHeight: 52, padding: "11px 14px", border: `1px solid ${checked ? "#8B9CF2" : "#D8DFEA"}`, background: checked ? "linear-gradient(110deg,#EEF2FF,#F4F0FF)" : "#FFFFFF", color: "#26345B", fontSize: 12, fontWeight: 850, cursor: "pointer", boxShadow: checked ? "inset 3px 0 0 #5B4BC4" : "none" }}>
                          <input type="checkbox" checked={checked} onChange={(event) => setQuerySelectedServices((current) => event.target.checked ? [...current, service] : current.filter((item) => item !== service))} style={{ width: 17, height: 17, accentColor: "#5145A8" }} />
                          {service}
                        </label>
                      );
                    })}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 20, paddingTop: 15, borderTop: "1px solid #E4E8F2", flexWrap: "wrap" }}>
                    <span style={{ color: "#52617F", fontSize: 11, fontWeight: 900 }}>{querySelectedServices.length} SERVICE(S) SELECTED</span>
                    <div style={{ display: "flex", gap: 9 }}>
                      <button type="button" onClick={() => { setQuerySupplier(null); setQuerySelectedServices([]); setQueryStage("services"); }} style={styles.secondary}>CANCEL</button>
                      <button type="button" disabled={querySelectedServices.length === 0} onClick={() => setQueryStage("requirements")} style={{ ...styles.primary, opacity: querySelectedServices.length === 0 ? .55 : 1 }}>CONTINUE&nbsp; →</button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
                    <div>
                      <div style={{ color: "#202B55", fontSize: 14, fontWeight: 950, textAlign: "left", width: "100%" }}>SERVICE-SPECIFIC REQUIREMENTS</div>
                      <div style={{ color: "#64748B", fontSize: 11, marginTop: 4 }}>Complete the relevant fields. Empty fields will be omitted from the supplier message.</div>
                    </div>
                    <button type="button" onClick={() => setQueryStage("services")} style={{ border: "1px solid #C7D2FE", background: "#F4F3FF", color: "#37308A", padding: "8px 12px", fontSize: 10, fontWeight: 900, cursor: "pointer" }}>← EDIT SERVICES</button>
                  </div>
                  {querySelectedServices.includes("Hotels") && (
                    <HotelAccommodationQueryForm value={hotelQuery} onChange={setHotelQuery} />
                  )}
                  {queryAccommodationTypes.some((type) => type.toLocaleLowerCase() === "homestays") && querySelectedServices.includes("Homestays") && (
                    <HomestayAccommodationQueryForm value={homestayQuery} onChange={setHomestayQuery} />
                  )}
                  {queryAccommodationTypes.some((type) => type.toLocaleLowerCase() === "resorts") && querySelectedServices.includes("Resorts") && (
                    <ResortAccommodationQueryForm value={resortQuery} onChange={setResortQuery} />
                  )}
                  {queryAccommodationTypes.some((type) => type.toLocaleLowerCase() === "villas") && querySelectedServices.includes("Villas") && (
                    <VillaAccommodationQueryForm value={villaQuery} onChange={setVillaQuery} />
                  )}
                  {queryAccommodationTypes.some((type) => type.toLocaleLowerCase() === "safari camps / tented camps") && querySelectedServices.includes("Safari Camps / Tented Camps") && (
                    <SafariCampAccommodationQueryForm value={safariCampQuery} onChange={setSafariCampQuery} />
                  )}
                  {queryAccommodationTypes.some((type) => type.toLocaleLowerCase() === "safari lodges") && querySelectedServices.includes("Safari Lodges") && (
                    <SafariLodgeAccommodationQueryForm value={safariLodgeQuery} onChange={setSafariLodgeQuery} />
                  )}
                  {queryAccommodationTypes.some((type) => type.toLocaleLowerCase() === "guest houses") && querySelectedServices.includes("Guest Houses") && (
                    <GuestHouseAccommodationQueryForm value={guestHouseQuery} onChange={setGuestHouseQuery} />
                  )}
                  {queryAccommodationTypes.some((type) => type.toLocaleLowerCase() === "serviced apartments") && querySelectedServices.includes("Serviced Apartments") && (
                    <ServicedApartmentAccommodationQueryForm value={servicedApartmentQuery} onChange={setServicedApartmentQuery} />
                  )}
                  {queryAccommodationTypes.some((type) => type.toLocaleLowerCase() === "boutique stays") && querySelectedServices.includes("Boutique Stays") && (
                    <BoutiqueStayAccommodationQueryForm value={boutiqueStayQuery} onChange={setBoutiqueStayQuery} />
                  )}
                  {queryAccommodationTypes.some((type) => type.toLocaleLowerCase() === "hostels") && querySelectedServices.includes("Hostels") && (
                    <HostelAccommodationQueryForm value={hostelQuery} onChange={setHostelQuery} />
                  )}
                  {selectedOtherAccommodationTemplates.filter((template) => template !== selectedOtherAccommodationTemplate && querySelectedServices.includes(String(template.accommodationType || "").trim())).map((template) => (
                    <div key={template.templateId || template.accommodationType} style={{ border: "1px solid #C8D4F3", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ padding: "11px 15px", background: "linear-gradient(90deg,#E9F0FF,#F1EEFF)", borderBottom: "1px solid #C8D4F3", color: "#25336A", fontSize: 13, fontWeight: 950 }}>
                        {String(template.accommodationType || "ACCOMMODATION").toLocaleUpperCase()} · ACCOMMODATION REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        {template.description ? <div style={{ marginBottom: 12, padding: 10, background: "#F7F8FF", border: "1px solid #DCE3F5", color: "#526184", fontSize: 12 }}>{template.description}</div> : null}
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 11 }}>
                          {(template.fields || []).map((field) => {
                            const fieldKey = String(field.name || field.id || field.label || "").trim();
                            const valueKey = `${template.accommodationType}::${fieldKey}`;
                            const value = otherAccommodationTemplateValues[valueKey] ?? (field.type === "multiselect" ? [] : "");
                            const commonStyle = { width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", borderRadius: 6, padding: "9px 10px", fontSize: 12, color: "#172554", background: "#FFFFFF" };
                            const setValue = (nextValue) => setOtherAccommodationTemplateValues((current) => ({ ...current, [valueKey]: nextValue }));
                            return <div key={field.id || valueKey} style={{ display: "grid", alignContent: "start", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, gridColumn: field.type === "textarea" || field.type === "multiselect" ? "span 2" : "span 1" }}>
                              <span>{String(field.label || fieldKey).toLocaleUpperCase()}{field.required ? " *" : ""}</span>
                              {field.type === "textarea" ? <textarea value={value} onChange={(e) => setValue(e.target.value)} rows={2} style={{ ...commonStyle, resize: "vertical" }} />
                                : field.type === "select" ? <OrbitzSelect value={value} onChange={(e) => setValue(e.target.value)} style={{ ...commonStyle, height: 38 }}><option value="">Select</option>{(field.options || []).map((option) => <option key={option} value={option}>{option}</option>)}</OrbitzSelect>
                                : field.type === "multiselect" ? <OrbitzSelect multiple value={Array.isArray(value) ? value : []} onChange={(e) => setValue(Array.from(e.target.selectedOptions, (option) => option.value))} style={{ ...commonStyle, minHeight: 84 }}>{(field.options || []).map((option) => <option key={option} value={option}>{option}</option>)}</OrbitzSelect>
                                : field.type === "checkbox" ? <OrbitzSelect value={value} onChange={(e) => setValue(e.target.value)} style={{ ...commonStyle, height: 38 }}><option value="">Select</option><option value="Yes">Yes</option><option value="No">No</option></OrbitzSelect>
                                : <input type={["number", "date", "time"].includes(field.type) ? field.type : "text"} value={value} onChange={(e) => setValue(e.target.value)} style={{ ...commonStyle, height: 38 }} />}
                            </div>;
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                  {(queryAccommodationTypes.some((type) => type.toLocaleLowerCase() === "other accommodation") || selectedOtherAccommodationTemplate) ? (
                    (querySelectedServices.includes("Other Accommodation") || (selectedOtherAccommodationTemplate && querySelectedServices.includes(String(querySupplier?.supplierType || "").trim()))) && (
                      <div style={{ border: "1px solid #C8D4F3", marginBottom: 14, background: "#FFFFFF" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "linear-gradient(90deg,#E9F0FF,#F1EEFF)", borderBottom: "1px solid #C8D4F3", color: "#25336A", fontSize: 13, fontWeight: 950 }}>
                          {String(querySupplier?.supplierType || "OTHER ACCOMMODATION").toLocaleUpperCase()} · ACCOMMODATION REQUIREMENTS
                        </div>
                        <div style={{ padding: 15 }}>
                          {selectedOtherAccommodationTemplate ? (
                            <>
                              {selectedOtherAccommodationTemplate.description ? (
                                <div style={{ marginBottom: 12, padding: 10, background: "#F7F8FF", border: "1px solid #DCE3F5", color: "#526184", fontSize: 12 }}>
                                  {selectedOtherAccommodationTemplate.description}
                                </div>
                              ) : null}
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 11 }}>
                                {(selectedOtherAccommodationTemplate.fields || []).map((field) => {
                                  const fieldKey = String(field.name || field.id || field.label || "").trim();
                                  const value = otherAccommodationTemplateValues[fieldKey] ?? (field.type === "multiselect" ? [] : "");
                                  const commonStyle = { width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", borderRadius: 6, padding: "9px 10px", fontSize: 12, color: "#172554", background: "#FFFFFF" };
                                  const setValue = (nextValue) => setOtherAccommodationTemplateValues((current) => ({ ...current, [fieldKey]: nextValue }));
                                  return (
                                    <div key={field.id || fieldKey} style={{ display: "grid", alignContent: "start", alignSelf: "start", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, gridColumn: field.type === "textarea" || field.type === "multiselect" ? "span 2" : "span 1" }}>
                                      <span>{String(field.label || fieldKey).toLocaleUpperCase()}{field.required ? " *" : ""}</span>
                                      {field.type === "textarea" ? (
                                        <textarea value={value} onChange={(e) => setValue(e.target.value)} rows={2} style={{ ...commonStyle, resize: "vertical" }} />
                                      ) : field.type === "select" ? (
                                        <OrbitzSelect value={value} onChange={(e) => setValue(e.target.value)} style={{ ...commonStyle, height: 38, minHeight: 38 }}>
                                          <option value="">Select</option>{(field.options || []).map((option) => <option key={option} value={option}>{option}</option>)}
                                        </OrbitzSelect>
                                      ) : field.type === "multiselect" ? (
                                        <OrbitzSelect multiple value={Array.isArray(value) ? value : []} onChange={(e) => setValue(Array.from(e.target.selectedOptions, (option) => option.value))} style={{ ...commonStyle, minHeight: 84 }}>
                                          {(field.options || []).map((option) => <option key={option} value={option}>{option}</option>)}
                                        </OrbitzSelect>
                                      ) : field.type === "checkbox" ? (
                                        <OrbitzSelect value={value} onChange={(e) => setValue(e.target.value)} style={{ ...commonStyle, height: 38, minHeight: 38 }}>
                                          <option value="">Select</option><option value="Yes">Yes</option><option value="No">No</option>
                                        </OrbitzSelect>
                                      ) : (
                                        <input type={["number", "date", "time"].includes(field.type) ? field.type : "text"} value={value} onChange={(e) => setValue(e.target.value)} style={{ ...commonStyle, height: 38, minHeight: 38 }} />
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                              {(!selectedOtherAccommodationTemplate.fields || selectedOtherAccommodationTemplate.fields.length === 0) && (
                                <div style={{ color: "#64748B", fontSize: 12, padding: "8px 0" }}>No additional fields are configured for this accommodation type yet.</div>
                              )}
                            </>
                          ) : (
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 11 }}>
                              <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                                ACCOMMODATION / PROPERTY TYPE
                                <input value={otherAccommodationQuery.accommodationTypeCustom} onChange={e=>setOtherAccommodationQuery(v=>({...v,accommodationTypeCustom:e.target.value}))} placeholder="Enter accommodation type" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12 }} />
                              </label>
                              {[
                                ["NUMBER OF UNITS / ROOMS","units"],
                                ["BEDROOMS","bedrooms"],
                                ["BATHROOMS","bathrooms"],
                                ["ADULTS","adults"],
                                ["CHILDREN","children"],
                              ].map(([label,key])=>(
                                <label key={key} style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                                  {label}
                                  <input type="number" min="0" value={otherAccommodationQuery[key]} onChange={e=>setOtherAccommodationQuery(v=>({...v,[key]:e.target.value}))} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12 }} />
                                </label>
                              ))}
                              <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                                CHILDREN'S AGES
                                <input value={otherAccommodationQuery.childrenAges} onChange={e=>setOtherAccommodationQuery(v=>({...v,childrenAges:e.target.value}))} placeholder="e.g. 5, 9" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12 }} />
                              </label>
                              <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900 }}>
                                MEAL ARRANGEMENT
                                <OrbitzSelect value={otherAccommodationQuery.mealArrangement} onChange={e=>setOtherAccommodationQuery(v=>({...v,mealArrangement:e.target.value}))} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12 }}>
                                  <option value="">No preference</option>{["Room Only","Breakfast","Breakfast & Dinner","Full Board","Self-catering / kitchen access","Meals on request"].map(option=><option key={option}>{option}</option>)}
                                </OrbitzSelect>
                              </label>
                              <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, textAlign: "left", justifyItems: "start"}}>
                                SPECIAL REQUIREMENTS
                                <textarea value={otherAccommodationQuery.specialRequirements} onChange={e=>setOtherAccommodationQuery(v=>({...v,specialRequirements:e.target.value}))} rows={2} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, resize: "vertical" }} />
                              </label>
                            </div>
                          )}
                          <div style={{ marginTop: 14, padding: 12, background: "#F7F8FF", border: "1px solid #DCE3F5" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
                              <div style={{ color: "#303B70", fontSize: 11, fontWeight: 950 }}>STAY ITINERARY</div>
                              <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setOtherAccommodationQuery(v=>({...v,itinerary:[...v.itinerary,{destination:"",nights:"",checkIn:"",checkOut:""}]}));}} style={{ border: "1px solid #B8C6EF", background: "#FFFFFF", color: "#37308A", padding: "6px 9px", fontSize: 10, fontWeight: 900, cursor: "pointer" }}>+ ADD DESTINATION</button>
                            </div>
                            <div style={{ display: "grid", gap: 8 }}>
                              {otherAccommodationQuery.itinerary.map((row,index)=>(
                                <div key={index} style={{ display: "grid", gridTemplateColumns: "minmax(180px,2fr) repeat(3,minmax(110px,1fr)) auto", gap: 8, alignItems: "end", padding: 9, background: "#FFFFFF", border: "1px solid #D8E0F0" }}>
                                  <label style={{ display: "grid", gap: 4, color: "#34436A", fontSize: 10, fontWeight: 900 }}>DESTINATION / LOCATION<input value={row.destination} onChange={e=>setOtherAccommodationQuery(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,destination:e.target.value}:item)}))} placeholder="Destination / property location" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: 8, fontSize: 12 }} /></label>
                                  <label style={{ display: "grid", gap: 4, color: "#34436A", fontSize: 10, fontWeight: 900 }}>NIGHTS<input type="number" min="1" value={row.nights} onChange={e=>setOtherAccommodationQuery(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,nights:e.target.value}:item)}))} placeholder="Nights" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: 8, fontSize: 12 }} /></label>
                                  <label style={{ display: "grid", gap: 4, color: "#34436A", fontSize: 10, fontWeight: 900 }}>CHECK-IN<input type="date" value={row.checkIn} onChange={e=>setOtherAccommodationQuery(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkIn:e.target.value}:item)}))} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: 8, fontSize: 12 }} /></label>
                                  <label style={{ display: "grid", gap: 4, color: "#34436A", fontSize: 10, fontWeight: 900 }}>CHECK-OUT<input type="date" value={row.checkOut} onChange={e=>setOtherAccommodationQuery(v=>({...v,itinerary:v.itinerary.map((item,i)=>i===index?{...item,checkOut:e.target.value}:item)}))} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: 8, fontSize: 12 }} /></label>
                                  <button type="button" onClick={(event)=>{event.preventDefault();event.stopPropagation();setOtherAccommodationQuery(v=>({...v,itinerary:v.itinerary.filter((_,i)=>i!==index)}));}} style={{ border: "1px solid #E5B9C0", background: "#FFF5F6", color: "#9F3446", padding: "8px 10px", fontSize: 10, fontWeight: 900, cursor: "pointer" }}>REMOVE</button>
                                </div>
                              ))}
                            </div>
                          </div>
                          {selectedOtherAccommodationTemplate && (
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 11, marginTop: 13 }}>
                              <label style={{ display: "grid", gap: 5, color: "#34436A", fontSize: 10, fontWeight: 900, gridColumn: "1 / -1", textAlign: "left", justifyItems: "start"}}>
                                ADDITIONAL SPECIAL REQUIREMENTS
                                <textarea value={otherAccommodationQuery.specialRequirements} onChange={e=>setOtherAccommodationQuery(v=>({...v,specialRequirements:e.target.value}))} rows={2} placeholder="Any additional guest, accessibility, privacy or stay preferences..." style={{ width: "100%", boxSizing: "border-box", border: "1px solid #CBD5E1", padding: "9px 10px", fontSize: 12, resize: "vertical" }} />
                              </label>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  ) : null}
                  {querySelectedServices.includes("Transport / Transfers") && (
                    <div style={{ border: "1px solid #BFD0EA", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "linear-gradient(90deg,#E8F0FF,#F0EEFF)", borderBottom: "1px solid #BFD0EA", color: "#25336A", fontSize: 13, fontWeight: 950 }}>
                        TRANSPORT / TRANSFERS · VEHICLE & ROUTE REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 11 }}>
                          {[
                            ["TRAVEL DATE","travelDate","date",""],
                            ["PICKUP TIME","pickupTime","time",""],
                            ["PICKUP LOCATION","pickupLocation","text","Enter pickup point"],
                            ["DROP LOCATION","dropLocation","text","Enter drop point"],
                            ["VEHICLE CATEGORY","vehicleCategory","select",""],
                            ["NO. OF VEHICLES","vehicleQuantity","number",""],
                            ["PASSENGER COUNT","passengerCount","number",""],
                            ["LUGGAGE","luggage","text","e.g. 4 large + 2 small bags"],
                          ].map(([label,key,type,placeholder]) => (
                            <label key={key} style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                              {label}
                              {type === "select" ? (
                                <OrbitzSelect value={transportQuery[key]} onChange={e=>setTransportQuery(v=>({...v,[key]:e.target.value}))} style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554", background:"#FFFFFF" }}>
                                  <option value="">Select vehicle</option>
                                  <option>Hatchback</option><option>Sedan</option><option>SUV</option><option>MUV</option><option>Premium SUV</option><option>Tempo Traveller</option><option>Mini Bus</option><option>Coach / Bus</option><option>Any suitable vehicle</option>
                                </OrbitzSelect>
                              ) : (
                                <input type={type} min={type==="number" ? "1" : undefined} value={transportQuery[key]} placeholder={placeholder} onChange={e=>setTransportQuery(v=>({...v,[key]:e.target.value}))} style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554", background:"#FFFFFF" }}/>
                              )}
                            </label>
                          ))}
                        </div>
                        <label style={{ display:"grid", gap:5, marginTop:13, color:"#34436A", fontSize:10, fontWeight:900 }}>
                          ROUTE / DAY-WISE VEHICLE ITINERARY
                          <textarea value={transportQuery.routeItinerary} onChange={e=>setTransportQuery(v=>({...v,routeItinerary:e.target.value}))} rows={3} placeholder={"Enter route or day-wise itinerary, if multiple stops are required..."} style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, resize:"vertical", color:"#172554" }}/>
                        </label>
                        <div style={{ display:"grid", gridTemplateColumns:"repeat(2,minmax(0,1fr))", gap:11, marginTop:12 }}>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                            VEHICLE PREFERENCE / SPECIAL INSTRUCTIONS
                            <textarea value={transportQuery.vehiclePreference} onChange={e=>setTransportQuery(v=>({...v,vehiclePreference:e.target.value}))} rows={2} placeholder="e.g. AC vehicle, carrier, luggage space..." style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, resize:"vertical", color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                            OTHER TRANSPORT REQUIREMENTS
                            <textarea value={transportQuery.specialRequirements} onChange={e=>setTransportQuery(v=>({...v,specialRequirements:e.target.value}))} rows={2} placeholder="Any additional transfer or vehicle requirements..." style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, resize:"vertical", color:"#172554" }}/>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}
                  {querySelectedServices.includes("Activities / Sightseeing") && (
                    <div style={{ border: "1px solid #BFD0EA", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "linear-gradient(90deg,#E8F0FF,#F0EEFF)", borderBottom: "1px solid #BFD0EA", color: "#25336A", fontSize: 13, fontWeight: 950 }}>
                        ACTIVITIES / SIGHTSEEING · EXPERIENCE REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 11 }}>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900, gridColumn:"span 2" }}>
                            DESTINATION
                            <input value={activitiesQuery.destination} onChange={e=>setActivitiesQuery(v=>({...v,destination:e.target.value}))} placeholder="Enter destination" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                            SIGHTSEEING / ACTIVITY DATE
                            <input type="date" value={activitiesQuery.sightseeingDate} onChange={e=>setActivitiesQuery(v=>({...v,sightseeingDate:e.target.value}))} style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                            DURATION
                            <input value={activitiesQuery.duration} onChange={e=>setActivitiesQuery(v=>({...v,duration:e.target.value}))} placeholder="e.g. Half day / Full day" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                            ADULTS
                            <input type="number" min="0" value={activitiesQuery.adults} onChange={e=>setActivitiesQuery(v=>({...v,adults:e.target.value}))} placeholder="Adults" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                            CHILDREN
                            <input type="number" min="0" value={activitiesQuery.children} onChange={e=>setActivitiesQuery(v=>({...v,children:e.target.value}))} placeholder="Children" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900, gridColumn:"span 2" }}>
                            CHILDREN'S AGES
                            <input value={activitiesQuery.childrenAges} onChange={e=>setActivitiesQuery(v=>({...v,childrenAges:e.target.value}))} placeholder="e.g. 5, 9 (if applicable)" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                        </div>

                        <div style={{ marginTop:14, padding:12, background:"#F7F8FF", border:"1px solid #DCE3F5" }}>
                          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:10, marginBottom:10, flexWrap:"wrap" }}>
                            <div style={{ color:"#303B70", fontSize:11, fontWeight:950 }}>SIGHTSEEING SPOTS / ACTIVITIES</div>
                            <button type="button" onClick={()=>setActivitiesQuery(v=>({...v,spots:[...v.spots,{name:"",details:""}]}))} style={{ border:"1px solid #B8C6EF", background:"#FFFFFF", color:"#37308A", padding:"6px 9px", fontSize:10, fontWeight:900, cursor:"pointer" }}>+ ADD SPOT / ACTIVITY</button>
                          </div>
                          <div style={{ display:"grid", gap:8 }}>
                            {activitiesQuery.spots.map((spot,index)=>(
                              <div key={index} style={{ display:"grid", gridTemplateColumns:"minmax(180px,1.2fr) minmax(220px,2fr) auto", gap:8, alignItems:"end", padding:9, background:"#FFFFFF", border:"1px solid #D8E0F0" }}>
                                <label style={{ display:"grid", gap:4, color:"#34436A", fontSize:10, fontWeight:900 }}>
                                  SPOT / ACTIVITY NAME
                                  <input value={spot.name} onChange={e=>setActivitiesQuery(v=>({...v,spots:v.spots.map((item,rowIndex)=>rowIndex===index?{...item,name:e.target.value}:item)}))} placeholder="Enter spot or activity" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"8px", fontSize:12, color:"#172554" }}/>
                                </label>
                                <label style={{ display:"grid", gap:4, color:"#34436A", fontSize:10, fontWeight:900 }}>
                                  SPECIFIC REQUIREMENT
                                  <input value={spot.details} onChange={e=>setActivitiesQuery(v=>({...v,spots:v.spots.map((item,rowIndex)=>rowIndex===index?{...item,details:e.target.value}:item)}))} placeholder="Optional details, ticket type or timing" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"8px", fontSize:12, color:"#172554" }}/>
                                </label>
                                <button type="button" onClick={(event)=>{ event.preventDefault(); event.stopPropagation(); setActivitiesQuery(v=>({...v,spots:v.spots.filter((_,rowIndex)=>rowIndex!==index)})); }} style={{ border:"1px solid #E5B9C0", background:"#FFF5F6", color:"#9F3446", padding:"8px", fontSize:10, fontWeight:900, cursor:"pointer" }}>REMOVE</button>
                              </div>
                            ))}
                          </div>
                          <div style={{ color:"#64748B", fontSize:10, marginTop:8 }}>Sightseeing spots are optional. Leave them blank if no specific spots or activities are required.</div>
                        </div>

                        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,minmax(0,1fr))", gap:11, marginTop:13 }}>
                          {[
                            ["GUIDE REQUIRED","guideRequired"],
                            ["TICKETS / ENTRY FEES REQUIRED","ticketsRequired"],
                            ["TRANSFERS REQUIRED","transfersRequired"],
                          ].map(([label,key])=>(
                            <label key={key} style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                              {label}
                              <OrbitzSelect value={activitiesQuery[key]} onChange={e=>setActivitiesQuery(v=>({...v,[key]:e.target.value}))} style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554", background:"#FFFFFF" }}>
                                <option value="">Not specified</option><option value="Yes">Yes</option><option value="No">No</option>
                              </OrbitzSelect>
                            </label>
                          ))}
                        </div>
                        <label style={{ display:"grid", gap:5, marginTop:13, color:"#34436A", fontSize:10, fontWeight:900 }}>
                          OTHER ACTIVITY / SIGHTSEEING REQUIREMENTS
                          <textarea value={activitiesQuery.specialRequirements} onChange={e=>setActivitiesQuery(v=>({...v,specialRequirements:e.target.value}))} rows={2} placeholder="Any additional activity, sightseeing, guide or ticket requirements..." style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, resize:"vertical", color:"#172554" }}/>
                        </label>
                      </div>
                    </div>
                  )}
                  {querySelectedServices.includes("Other Ground Services") && (
                    <div style={{ border: "1px solid #BFD0EA", marginBottom: 14, background: "#FFFFFF" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", textAlign: "left", padding: "11px 15px", background: "linear-gradient(90deg,#E8F0FF,#F0EEFF)", borderBottom: "1px solid #BFD0EA", color: "#25336A", fontSize: 13, fontWeight: 950 }}>
                        OTHER GROUND SERVICES · SERVICE REQUIREMENTS
                      </div>
                      <div style={{ padding: 15 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 11 }}>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900, gridColumn:"span 2" }}>
                            SERVICE REQUIRED
                            <input value={otherGroundQuery.serviceName} onChange={e=>setOtherGroundQuery(v=>({...v,serviceName:e.target.value}))} placeholder="e.g. porter, local assistance, permits, special arrangements" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900, gridColumn:"span 2" }}>
                            DESTINATION / SERVICE LOCATION
                            <input value={otherGroundQuery.destination} onChange={e=>setOtherGroundQuery(v=>({...v,destination:e.target.value}))} placeholder="Enter city, destination or exact service location" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                            SERVICE DATE
                            <input type="date" value={otherGroundQuery.serviceDate} onChange={e=>setOtherGroundQuery(v=>({...v,serviceDate:e.target.value}))} style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                            REPORTING / START TIME
                            <input type="time" value={otherGroundQuery.reportingTime} onChange={e=>setOtherGroundQuery(v=>({...v,reportingTime:e.target.value}))} style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                            DURATION
                            <input value={otherGroundQuery.duration} onChange={e=>setOtherGroundQuery(v=>({...v,duration:e.target.value}))} placeholder="e.g. 3 hours / full day" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                            QUANTITY
                            <input type="number" min="1" value={otherGroundQuery.quantity} onChange={e=>setOtherGroundQuery(v=>({...v,quantity:e.target.value}))} style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                            UNIT / BASIS
                            <input value={otherGroundQuery.unit} onChange={e=>setOtherGroundQuery(v=>({...v,unit:e.target.value}))} placeholder="e.g. per person / per vehicle" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                            PASSENGER / PARTICIPANT COUNT
                            <input type="number" min="0" value={otherGroundQuery.passengerCount} onChange={e=>setOtherGroundQuery(v=>({...v,passengerCount:e.target.value}))} placeholder="If applicable" style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, color:"#172554" }}/>
                          </label>
                        </div>
                        <div style={{ display:"grid", gridTemplateColumns:"repeat(2,minmax(0,1fr))", gap:11, marginTop:13 }}>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900 }}>
                            SERVICE SPECIFICATIONS
                            <textarea value={otherGroundQuery.serviceSpecifications} onChange={e=>setOtherGroundQuery(v=>({...v,serviceSpecifications:e.target.value}))} rows={3} placeholder="Describe exactly what service or arrangement is required, including scope and inclusions..." style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, resize:"vertical", color:"#172554" }}/>
                          </label>
                          <label style={{ display:"grid", gap:5, color:"#34436A", fontSize:10, fontWeight:900, textAlign: "left", justifyItems: "start"}}>
                            SPECIAL REQUIREMENTS / INSTRUCTIONS
                            <textarea value={otherGroundQuery.specialRequirements} onChange={e=>setOtherGroundQuery(v=>({...v,specialRequirements:e.target.value}))} rows={3} placeholder="Any timing, coordination, guest assistance or other special instructions..." style={{ width:"100%", boxSizing:"border-box", border:"1px solid #CBD5E1", padding:"9px 10px", fontSize:12, resize:"vertical", color:"#172554" }}/>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:10, borderTop:"1px solid #E4E8F2", paddingTop:14, flexWrap:"wrap" }}>
                    <div style={{fontSize:10,color:"#64748B",fontWeight:850}}>Selected: {querySelectedServices.join(" · ")}</div>
                    <div style={{display:"flex",gap:9}}>
                      <button type="button" onClick={()=>setQueryStage("services")} style={styles.secondary}>BACK</button>
                      <button type="button" disabled={individualQuerySaving} onClick={saveIndividualSupplierQuery} style={{ ...styles.primary, opacity: individualQuerySaving ? .6 : 1 }}>{individualQuerySaving ? "PREPARING…" : "PREVIEW MESSAGE"}</button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      )}

      {individualQueryPreview && (
        <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setIndividualQueryPreview(null); }} style={{ position: "fixed", inset: 0, zIndex: 1300, display: "flex", alignItems: "center", justifyContent: "center", padding: "3vh 3vw", background: "rgba(15,23,42,.62)" }}>
          <section style={{ width: "min(760px,96vw)", maxHeight: "88vh", overflow: "hidden", borderRadius: 13, background: "#FFFFFF", boxShadow: "0 24px 70px rgba(0,0,0,.28)" }}>
            <header style={{ padding: "15px 18px", color: "#FFFFFF", background: "linear-gradient(105deg,#172F59,#263E78 55%,#4B4695)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}><div><div style={{ fontSize: 14, fontWeight: 950 }}>SUPPLIER MESSAGE PREVIEW</div><div style={{ fontSize: 10, opacity: .85, marginTop: 3 }}>{individualQueryPreview.supplier.companyName} · Individual Query</div></div><button type="button" onClick={() => setIndividualQueryPreview(null)} style={{ border: "1px solid rgba(255,255,255,.45)", color: "#FFFFFF", background: "transparent", borderRadius: 6, padding: "6px 9px", cursor: "pointer" }}>✕</button></header>
            <div style={{ padding: 16 }}><textarea readOnly value={formatGeneratedMessageDates(individualQueryPreview.message)} rows={18} style={{ ...styles.input, width: "100%", minHeight: 280, resize: "vertical", whiteSpace: "pre-wrap", lineHeight: 1.55, fontSize: 12, textAlign: "left" }} /><div style={{ display: "flex", justifyContent: "space-between", gap: 9, flexWrap: "wrap", marginTop: 12 }}><span style={{ color: "#64748B", fontSize: 10, alignSelf: "center" }}>{individualQueryPreview.queryId ? `Saved in Query History · ID: ${individualQueryPreview.queryId}` : "Preview only · Query History is created when you open a delivery option."}</span><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button type="button" onClick={async () => { try { const copyText = formatGeneratedMessageDates(individualQueryPreview.message); if (!navigator?.clipboard?.writeText) throw new Error("Clipboard access is unavailable. Select the message text above and copy it manually."); await navigator.clipboard.writeText(copyText); setNotice("Supplier enquiry message copied. You can paste it into WhatsApp or Email and send manually."); } catch (copyError) { console.error("Unable to copy individual supplier enquiry:", copyError); setNotice(copyError?.message || "Unable to copy the message. Select the preview text and copy it manually."); } }} style={styles.secondary}>⧉ COPY MESSAGE</button><button type="button" onClick={() => openIndividualQueryComposer("WHATSAPP")} style={styles.primary}>WHATSAPP</button><button type="button" onClick={() => openIndividualQueryComposer("EMAIL")} style={styles.secondary}>EMAIL</button></div></div></div>
          </section>
        </div>
      )}

      {deleteModal && isAdmin && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deletingSupplier) {
              setDeleteModal(null);
              setDeleteTypedId("");
              setConfirmLinkedRemoval(false);
              setError("");
            }
          }}
          style={{
            position: "fixed", inset: 0, zIndex: 10000,
            background: "rgba(20, 19, 58, 0.58)",
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 20, backdropFilter: "blur(3px)",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="hotel-supplier-delete-title"
            style={{
              width: "min(540px, 100%)", background: "#FFFFFF",
              border: "1px solid #D9D4FF", borderRadius: 16,
              boxShadow: "0 24px 70px rgba(24, 20, 80, 0.28)",
              overflow: "hidden",
            }}
          >
            <div style={{
              padding: "18px 22px",
              background: "linear-gradient(110deg, #28235F, #5545B5)",
              color: "#FFFFFF",
            }}>
              <div id="hotel-supplier-delete-title" style={{
                fontSize: 16, fontWeight: 950, letterSpacing: ".04em",
              }}>PERMANENTLY DELETE SUPPLIER</div>
              <div style={{ fontSize: 11, opacity: .88, marginTop: 5 }}>
                This action cannot be undone.
              </div>
            </div>

            <div style={{ padding: 22, color: "#25215C" }}>
              <div style={{ fontSize: 15, fontWeight: 900, marginBottom: 5 }}>
                {deleteModal.supplier.companyName}
              </div>
              <div style={{
                display: "inline-block", padding: "6px 10px", borderRadius: 7,
                background: "#E9E6FF", color: "#30277E",
                fontSize: 12, fontWeight: 900,
              }}>{deleteModal.supplier.supplierId}</div>

              <div style={{
                marginTop: 16, padding: 13, borderRadius: 10,
                background: "#FFF5F5", border: "1px solid #F3C5CC",
                color: "#8E2638", fontSize: 12, lineHeight: 1.6,
              }}>
                This will permanently delete the supplier master record and remove
                <strong> {deleteModal.links.length} supplier-property link(s)</strong>.
                <strong> Hotel Property records will NOT be deleted.</strong>
              </div>

              {deleteModal.links.length > 0 && (
                <div style={{
                  marginTop: 13, padding: 12, borderRadius: 9,
                  background: "#F5F3FF", border: "1px solid #DDD8FF",
                }}>
                  <div style={{ fontSize: 11, fontWeight: 900, color: "#30277E", marginBottom: 8 }}>
                    LINKED PROPERTY RECORDS ({deleteModal.links.length})
                  </div>
                  <div style={{ maxHeight: 112, overflowY: "auto", display: "grid", gap: 5 }}>
                    {deleteModal.links.map((link, index) => (
                      <div key={link.id || index} style={{
                        fontSize: 11, color: "#343064", fontWeight: 750,
                        padding: "5px 7px", background: "#FFFFFF", borderRadius: 6,
                      }}>
                        {link.propertyId || link.displayPropertyId || link.propertyDocId || "Linked property"}
                        {link.propertyName ? ` — ${link.propertyName}` : ""}
                      </div>
                    ))}
                  </div>
                  <label style={{
                    display: "flex", alignItems: "flex-start", gap: 9,
                    marginTop: 11, fontSize: 11, fontWeight: 800, color: "#30277E",
                    lineHeight: 1.5, cursor: "pointer",
                  }}>
                    <input
                      type="checkbox"
                      checked={confirmLinkedRemoval}
                      onChange={(event) => setConfirmLinkedRemoval(event.target.checked)}
                      style={{ marginTop: 2, accentColor: "#5545B5" }}
                    />
                    I understand that these supplier-property links will be removed,
                    while the Hotel Property records themselves will remain.
                  </label>
                </div>
              )}

              <div style={{ marginTop: 17 }}>
                <label htmlFor="confirm-hotel-supplier-id" style={{
                  display: "block", fontSize: 11, fontWeight: 900,
                  color: "#30277E", marginBottom: 7,
                }}>
                  TYPE THE EXACT SUPPLIER ID TO CONFIRM
                </label>
                <input
                  id="confirm-hotel-supplier-id"
                  type="text"
                  autoComplete="off"
                  value={deleteTypedId}
                  onChange={(event) => {
                    setDeleteTypedId(event.target.value);
                    if (error) setError("");
                  }}
                  placeholder={deleteModal.supplier.supplierId}
                  disabled={deletingSupplier}
                  style={{
                    width: "100%", boxSizing: "border-box", padding: "11px 12px",
                    border: "1px solid #BDB5F5", borderRadius: 8,
                    color: "#25215C", background: "#FFFFFF",
                    fontSize: 13, fontWeight: 800, outlineColor: "#5545B5",
                  }}
                />
              </div>

              {error && (
                <div role="alert" style={{
                  marginTop: 11, padding: "9px 11px", borderRadius: 8,
                  background: "#FFF0F1", border: "1px solid #F2C2C8",
                  color: "#A12636", fontSize: 11, fontWeight: 800,
                }}>{error}</div>
              )}

              <div style={{
                display: "flex", justifyContent: "flex-end", gap: 9, marginTop: 20,
              }}>
                <button
                  type="button"
                  disabled={deletingSupplier}
                  onClick={() => {
                    setDeleteModal(null);
                    setDeleteTypedId("");
                    setConfirmLinkedRemoval(false);
                    setError("");
                  }}
                  style={{
                    border: "1px solid #CFCBEA", borderRadius: 8,
                    background: "#FFFFFF", color: "#403B72",
                    padding: "10px 16px", fontSize: 11, fontWeight: 900,
                    cursor: deletingSupplier ? "not-allowed" : "pointer",
                  }}
                >CANCEL</button>
                <button
                  type="button"
                  disabled={
                    deletingSupplier ||
                    deleteTypedId.trim() !== String(deleteModal.supplier.supplierId || "") ||
                    (deleteModal.links.length > 0 && !confirmLinkedRemoval)
                  }
                  onClick={confirmPermanentSupplierDeletion}
                  style={{
                    border: "1px solid #B42343", borderRadius: 8,
                    background: (deletingSupplier ||
                      deleteTypedId.trim() !== String(deleteModal.supplier.supplierId || "") ||
                      (deleteModal.links.length > 0 && !confirmLinkedRemoval))
                      ? "#E9D6DA" : "linear-gradient(110deg, #B42343, #D13D62)",
                    color: "#FFFFFF", padding: "10px 16px",
                    fontSize: 11, fontWeight: 950,
                    cursor: "pointer",
                  }}
                >{deletingSupplier ? "DELETING..." : "PERMANENTLY DELETE"}</button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
