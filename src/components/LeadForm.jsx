import OrbitzSelect from "./OrbitzSelect.jsx";
import React from "react";
import { findNearestPassengerAirport } from "../utils/airportMaster.js";
import OrbitzDestinationMap from "./OrbitzDestinationMap.jsx";
import OrbitzRoadRouteMap from "./OrbitzRoadRouteMap.jsx";
import OrbitzTimeZoneInfo from "./OrbitzTimeZoneInfo.jsx";

const LEAD_SOURCES = [
  "Website", "Instagram", "Facebook", "WhatsApp", "Phone Call",
  "Referral", "Direct Office", "Existing Client", "Email", "Other"
];

const LEAD_STATUSES = [
  "New", "Contacted", "Requirement Received", "Supplier Enquiry",
  "Quotation Prepared", "Quotation Sent", "Follow-up", "Confirmed", "Lost"
];

function formatDisplayDate(value) {
  if (!value) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : value;
}



function OrbitzSnapshotIcon({ type }) {
  const paths = {
    destination: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    travellers: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    budget: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/></>,
    moon: <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z"/>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></>,
    globe: <><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/></>,
    progress: <><path d="M4 19V5m0 14h17"/><path d="m7 15 4-4 3 2 6-7"/></>
  };
  return <svg className="orbitz-snapshot-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[type] || paths.destination}</svg>;
}

function LiveDestinationExplorer({ destination, formData, onDestinationSnapshotChange, bottomActions }) {
  const [destinationResults, setDestinationResults] = React.useState([]);
  const [selectedPlace, setSelectedPlace] = React.useState(null);
  const [destinationSearching, setDestinationSearching] = React.useState(false);
  const [destinationError, setDestinationError] = React.useState("");
  const [origin, setOrigin] = React.useState("");
  const [originResults, setOriginResults] = React.useState([]);
  const [originPlace, setOriginPlace] = React.useState(null);
  const [originSearching, setOriginSearching] = React.useState(false);
  const [originError, setOriginError] = React.useState("");
  const [route, setRoute] = React.useState(null);
  const [routeLoading, setRouteLoading] = React.useState(false);
  const [routeError, setRouteError] = React.useState("");
  const [airportDistance, setAirportDistance] = React.useState(null);
  const [airportLoading, setAirportLoading] = React.useState(false);
  const [airportError, setAirportError] = React.useState("");
  const lastGeocodeAt = React.useRef(0);
  // Explorer search is deliberately independent from the customer's lead destination.

  const [explorerDestination, setExplorerDestination] = React.useState(destination || "");

  const dateState = React.useMemo(() => {
    const from = formData.travelFrom || "";
    const to = formData.travelTo || "";
    if (!from && !to) return { status: "missing", nights: null, days: null, label: "Awaiting dates" };
    if (!from || !to) return { status: "partial", nights: null, days: null, label: "Complete both dates" };
    const parseDate = value => {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      if (!match) return null;
      const timestamp = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
      const check = new Date(timestamp);
      if (check.getUTCFullYear() !== Number(match[1]) || check.getUTCMonth() !== Number(match[2]) - 1 || check.getUTCDate() !== Number(match[3])) return null;
      return timestamp;
    };
    const start = parseDate(from);
    const end = parseDate(to);
    if (start === null || end === null || end < start) return { status: "invalid", nights: null, days: null, label: "Check travel dates" };
    const nights = Math.round((end - start) / 86400000);
    return { status: "valid", nights, days: nights + 1, label: `${nights + 1} Days / ${nights} Nights` };
  }, [formData.travelFrom, formData.travelTo]);

  const leadCountryCode = (() => {
    const lead = (destination || "").trim().toLowerCase();
    if (!lead || !selectedPlace) return "";
    const placeName = (selectedPlace.name || "").toLowerCase();
    const displayName = (selectedPlace.display_name || "").toLowerCase();
    return (placeName.includes(lead) || displayName.includes(lead))
      ? (selectedPlace.address?.country_code || "").toLowerCase()
      : "";
  })();
  const journeyType = leadCountryCode
    ? (leadCountryCode === "in" ? "Domestic" : "International")
    : "Awaiting location";

  const adultsValue = Number(formData.adults);
  const childrenValue = Number(formData.children);
  const travellerCountValid = Number.isFinite(adultsValue) && adultsValue > 0 &&
    Number.isFinite(childrenValue) && childrenValue >= 0;
  const hasTravelWindow = dateState.status === "valid" || !!(formData.preferredMonth || "").trim();
  const completenessChecks = [
    !!(formData.source || "").trim(),
    !!(formData.name || "").trim(),
    !!(formData.mobile || "").trim(),
    !!(destination || "").trim(),
    hasTravelWindow,
    travellerCountValid
  ];
  const completenessPercent = Math.round((completenessChecks.filter(Boolean).length / completenessChecks.length) * 100);
  const budgetSpecified = !!(formData.budget || "").trim();
  const tripDatesText = dateState.status === "valid"
    ? `${dateState.days} Days · ${dateState.nights} Nights`
    : dateState.label;


  React.useEffect(() => {
    setExplorerDestination(destination || "");
    setSelectedPlace(null);
    setDestinationResults([]);
    setRoute(null);
    setRouteError("");
  }, [destination]);

  const geocode = async (query) => {
    const wait = 1100 - (Date.now() - lastGeocodeAt.current);
    if (wait > 0) throw new Error("Please wait a moment before searching again.");
    lastGeocodeAt.current = Date.now();
    const normalizedQuery = String(query || "").trim();
    const isKashmirSearch = /^kashmir$/i.test(normalizedQuery);
    const params = new URLSearchParams({
      format: "jsonv2",
      q: isKashmirSearch ? "Kashmir, Jammu and Kashmir, India" : normalizedQuery,
      limit: "8",
      addressdetails: "1",
      ...(isKashmirSearch ? { countrycodes: "in", namedetails: "1" } : {})
    });
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Location search returned ${response.status}. Please try again.`);
    return response.json();
  };

  const searchDestination = async () => {
    if (!explorerDestination.trim()) { setDestinationError("Enter a destination to explore."); return; }
    setDestinationSearching(true); setDestinationError(""); setDestinationResults([]);
    try {
      const isKashmirSearch = /^kashmir$/i.test(explorerDestination.trim());
      const data = await geocode(explorerDestination.trim());
      const results = isKashmirSearch
        ? data.filter(place => {
            const address = place.address || {};
            const regionText = `${address.state || ""} ${address.state_district || ""} ${address.region || ""} ${place.display_name || ""}`.toLowerCase();
            return String(address.country_code || "").toLowerCase() === "in" &&
              (regionText.includes("jammu") || regionText.includes("kashmir"));
          })
        : data;
      if (!Array.isArray(results) || !results.length) setDestinationError("No matching destination found. Try adding a city or country.");
      else setDestinationResults(results);
    } catch (error) { setDestinationError(error.message || "Unable to search destinations right now."); }
    finally { setDestinationSearching(false); }
  };

  const chooseDestination = (place) => {
    setSelectedPlace(place);
    setExplorerDestination(place.display_name);
    setDestinationResults([]);
    setDestinationError("");
    setRoute(null);
    setRouteError("");
  };

  const searchOrigin = async () => {
    if (!origin.trim()) { setOriginError("Enter a starting city or location."); return; }
    setOriginSearching(true); setOriginError(""); setOriginResults([]); setOriginPlace(null); setRoute(null);
    try {
      const data = await geocode(origin.trim());
      if (!Array.isArray(data) || !data.length) setOriginError("No matching starting location found. Try adding a state or country.");
      else setOriginResults(data);
    } catch (error) { setOriginError(error.message || "Unable to search the starting location."); }
    finally { setOriginSearching(false); }
  };

  const chooseOrigin = (place) => {
    setOriginPlace(place); setOrigin(place.display_name); setOriginResults([]); setOriginError(""); setRoute(null); setRouteError("");
  };

  const useCurrentLocation = () => {
    setOriginError(""); setRoute(null);
    if (!navigator.geolocation) { setOriginError("This browser does not support location access. Please select a starting location manually."); return; }
    setOriginSearching(true);
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const params = new URLSearchParams({ format: "jsonv2", lat: String(latitude), lon: String(longitude) });
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, { headers: { Accept: "application/json" } });
        if (!response.ok) throw new Error("Could not identify your current location. Please select it manually.");
        const place = await response.json();
        const normalized = { ...place, lat: String(latitude), lon: String(longitude), display_name: place.display_name || "Current location" };
        setOriginPlace(normalized); setOrigin(normalized.display_name); setOriginResults([]);
      } catch (error) { setOriginError(error.message || "Unable to read your current location."); }
      finally { setOriginSearching(false); }
    }, (error) => {
      setOriginSearching(false);
      setOriginError(error.code === 1 ? "Location permission was not granted. You can select a starting city manually." : "Unable to get your location. Please select a starting city manually.");
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 });
  };

  const calculateRoute = async () => {
    if (!originPlace || !selectedPlace) { setRouteError("Select both a starting location and a destination first."); return; }
    const originCountryCode = originPlace.address?.country_code || "";
    const destinationCountryCode = selectedPlace.address?.country_code || "";
    if (originCountryCode && destinationCountryCode && originCountryCode.toLowerCase() !== destinationCountryCode.toLowerCase()) {
      const toRadians = value => value * Math.PI / 180;
      const lat1 = toRadians(Number(originPlace.lat));
      const lat2 = toRadians(Number(selectedPlace.lat));
      const deltaLat = lat2 - lat1;
      const deltaLon = toRadians(Number(selectedPlace.lon) - Number(originPlace.lon));
      const haversine = Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
      const airDistanceKm = 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
      setRoute({ airDistanceKm, straightLineKm: airDistanceKm, isInternational: true, origin: originPlace, destination: selectedPlace });
      setRouteError("");
      return;
    }
    setRouteLoading(true); setRouteError(""); setRoute(null);
    try {
      const coords = `${Number(originPlace.lon)},${Number(originPlace.lat)};${Number(selectedPlace.lon)},${Number(selectedPlace.lat)}`;
      const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=false&steps=false`);
      if (!response.ok) throw new Error("The public road-routing service is temporarily unavailable.");
      const data = await response.json();
      if (data.code !== "Ok" || !data.routes?.length) throw new Error("No driving route was found between these locations.");
      const best = data.routes[0];
      const toRadians = value => value * Math.PI / 180;
      const lat1 = toRadians(Number(originPlace.lat));
      const lat2 = toRadians(Number(selectedPlace.lat));
      const deltaLat = lat2 - lat1;
      const deltaLon = toRadians(Number(selectedPlace.lon) - Number(originPlace.lon));
      const haversine = Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
      const straightLineKm = 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
      const originCountry = originPlace.address?.country_code || "";
      const destinationCountry = selectedPlace.address?.country_code || "";
      const isInternational = !!(originCountry && destinationCountry && originCountry.toLowerCase() !== destinationCountry.toLowerCase());
      setRoute({ distanceKm: best.distance / 1000, durationHours: best.duration / 3600, straightLineKm, isInternational, origin: originPlace, destination: selectedPlace });
    } catch (error) { setRouteError(error.message || "Unable to calculate this route."); }
    finally { setRouteLoading(false); }
  };

  React.useEffect(() => {
    let cancelled = false;
    if (!originPlace || !selectedPlace) {
      setAirportDistance(null);
      setAirportError("");
      setAirportLoading(false);
      return () => { cancelled = true; };
    }
    setAirportLoading(true);
    setAirportDistance(null);
    setAirportError("");
    Promise.all([
      findNearestPassengerAirport(compactPlace(originPlace)),
      findNearestPassengerAirport(compactPlace(selectedPlace))
    ])
      .then(([fromAirport, toAirport]) => {
        if (cancelled) return;
        if (!fromAirport || !toAirport) {
          setAirportError("Airport-to-airport estimate is unavailable for one or both locations.");
          return;
        }
        const dLat = (toAirport.lat - fromAirport.lat) * Math.PI / 180;
        const dLon = (toAirport.lon - fromAirport.lon) * Math.PI / 180;
        const a = Math.sin(dLat / 2) ** 2 +
          Math.cos(fromAirport.lat * Math.PI / 180) *
          Math.cos(toAirport.lat * Math.PI / 180) *
          Math.sin(dLon / 2) ** 2;
        const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        setAirportDistance({ fromAirport, toAirport, km: Math.round(km) });
      })
      .catch(error => {
        if (!cancelled) {
          console.error("OurAirports lookup failed:", error);
          setAirportError(error.message || "Airport lookup is temporarily unavailable.");
        }
      })
      .finally(() => {
        if (!cancelled) setAirportLoading(false);
      });
    return () => { cancelled = true; };
  }, [originPlace, selectedPlace]);

  const compactPlace = (place) => place ? ({
    name: place.name || place.display_name?.split(",")[0] || "",
    displayName: place.display_name || place.name || "",
    lat: Number(place.lat),
    lon: Number(place.lon),
    address: {
      country: place.address?.country || "",
      countryCode: place.address?.country_code || "",
      state: place.address?.state || place.address?.state_district || place.address?.region || "",
      city: place.address?.city || place.address?.town || place.address?.municipality || "",
      suburb: place.address?.suburb || ""
    }
  }) : null;

  React.useEffect(() => {
    if (typeof onDestinationSnapshotChange !== "function") return;
    onDestinationSnapshotChange({
      destinationQuery: (destination || "").trim(),
      explorerDestination: (explorerDestination || "").trim(),
      selectedDestination: compactPlace(selectedPlace),
      selectedOrigin: compactPlace(originPlace),
      route: route ? {
        distanceKm: Number.isFinite(Number(route.distanceKm)) ? Number(route.distanceKm) : null,
        straightLineKm: Number.isFinite(Number(route.straightLineKm ?? route.airDistanceKm)) ? Number(route.straightLineKm ?? route.airDistanceKm) : null,
        durationHours: Number.isFinite(Number(route.durationHours)) ? Number(route.durationHours) : null,
        isInternational: !!route.isInternational
      } : null,
      airportDistance: airportDistance ? {
        fromAirport: airportDistance.fromAirport,
        toAirport: airportDistance.toAirport,
        km: Number(airportDistance.km)
      } : null
    });
  }, [destination, explorerDestination, selectedPlace, originPlace, route, airportDistance, onDestinationSnapshotChange]);

  return (
    <>
    <aside className="orbitz-lead-right-rail">
      <div className="orbitz-lead-visual-panel">
        <img className="orbitz-lead-visual-image" src="/lead-form-assets/new-lead-tropical.jpg" alt="Tropical island resort with turquoise ocean" onError={(e) => { e.currentTarget.style.display = "none"; }} />
        <div className="orbitz-lead-visual-overlay"><span className="orbitz-lead-visual-kicker">ORBITZ HOLIDAYS</span><h3>Your next journey starts here.</h3><p>Every memorable journey begins with a conversation.</p></div>
      </div>

      <section className="orbitz-live-travel-summary">
        <div className="orbitz-live-travel-summary-title">
          <span>YOUR ENQUIRY SNAPSHOT</span><span className="orbitz-live-summary-dot">LIVE</span>
        </div>
        <div className="orbitz-live-summary-grid">
          <div className="orbitz-summary-tile">
            <div className="orbitz-summary-label"><OrbitzSnapshotIcon type="destination"/><span className="orbitz-summary-label-text" style={{ color: "#263A8B" }}>DESTINATION</span></div>
            <strong>{destination?.trim() || "Not selected"}</strong>
          </div>
          <div className="orbitz-summary-tile">
            <div className="orbitz-summary-label"><OrbitzSnapshotIcon type="calendar"/><span className="orbitz-summary-label-text" style={{ color: "#263A8B" }}>TRAVEL DATES</span></div>
            <strong>{formData.travelFrom || formData.travelTo ? `${formatDisplayDate(formData.travelFrom)} to ${formatDisplayDate(formData.travelTo)}` : "Not selected"}</strong>
          </div>
          <div className="orbitz-summary-tile">
            <div className="orbitz-summary-label"><OrbitzSnapshotIcon type="travellers"/><span className="orbitz-summary-label-text" style={{ color: "#263A8B" }}>TRAVELLERS</span></div>
            <strong>{Number(formData.adults || 0)} Adults · {Number(formData.children || 0)} Children</strong>
          </div>
          <div className="orbitz-summary-tile">
            <div className="orbitz-summary-label"><OrbitzSnapshotIcon type="budget"/><span className="orbitz-summary-label-text" style={{ color: "#263A8B" }}>ESTIMATED BUDGET</span></div>
            <strong>{budgetSpecified ? formData.budget : "Not specified"}</strong>
          </div>
        </div>

        <div className="orbitz-trip-glance">
          <div className="orbitz-trip-glance-heading"><span>TRIP AT A GLANCE</span><small>LIVE OVERVIEW</small></div>
          <div className="orbitz-trip-glance-grid">
            <div className="orbitz-trip-stat">
              <div className="orbitz-trip-stat-label"><OrbitzSnapshotIcon type="moon"/>TOTAL NIGHTS</div>
              <strong>{dateState.status === "valid" ? dateState.nights : "—"}</strong>
            </div>
            <div className="orbitz-trip-stat">
              <div className="orbitz-trip-stat-label"><OrbitzSnapshotIcon type="sun"/>TOTAL DAYS</div>
              <strong>{dateState.status === "valid" ? dateState.days : "—"}</strong>
            </div>
            <div className="orbitz-trip-stat">
              <div className="orbitz-trip-stat-label"><OrbitzSnapshotIcon type="globe"/>JOURNEY TYPE</div>
              <strong className="orbitz-trip-stat-text">{journeyType}</strong>
            </div>
            <div className="orbitz-trip-stat">
              <div className="orbitz-trip-stat-label"><OrbitzSnapshotIcon type="calendar"/>PREFERRED TRAVEL MONTH</div>
              <strong className="orbitz-trip-stat-text">{(formData.preferredMonth || "").trim() || "Not specified"}</strong>
            </div>
            <div className="orbitz-trip-stat">
              <div className="orbitz-trip-stat-label"><OrbitzSnapshotIcon type="travellers"/>TRAVELLERS</div>
              <strong className="orbitz-trip-stat-text">{Number(formData.adults || 0)} Adults · {Number(formData.children || 0)} Children</strong>
            </div>
            <div className="orbitz-trip-stat">
              <div className="orbitz-trip-stat-label"><OrbitzSnapshotIcon type="budget"/>BUDGET STATUS</div>
              <strong className="orbitz-trip-stat-text">{budgetSpecified ? "Specified" : "Awaiting budget"}</strong>
            </div>
          </div>
          <div className="orbitz-enquiry-progress">
            <div className="orbitz-enquiry-progress-heading">
              <span><OrbitzSnapshotIcon type="progress"/>ENQUIRY COMPLETENESS</span>
              <strong>{completenessPercent}%</strong>
            </div>
            <div className="orbitz-enquiry-progress-track" role="progressbar" aria-valuenow={completenessPercent} aria-valuemin="0" aria-valuemax="100" aria-label="Enquiry completeness">
              <span style={{ width: `${completenessPercent}%` }} />
            </div>
            <small>{completenessChecks.filter(Boolean).length} of {completenessChecks.length} essential information groups completed</small>
          </div>
        </div>
      </section>
      <section className="orbitz-destination-explorer">
        <div className="orbitz-destination-explorer-heading"><div><span className="orbitz-destination-kicker">LIVE DESTINATION EXPLORER</span><h3>Live Destination Explorer</h3></div><span className="orbitz-destination-free-tag">OPEN MAP</span></div>
        <div className="orbitz-destination-search-row"><input className="orbitz-explorer-destination-input" value={explorerDestination} onChange={event => { setExplorerDestination(event.target.value); setSelectedPlace(null); setDestinationResults([]); setRoute(null); setRouteError(""); }} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); searchDestination(); } }} placeholder="Search a destination to explore" aria-label="Explorer destination"/><button type="button" onClick={searchDestination} disabled={destinationSearching || !explorerDestination.trim()}>{destinationSearching ? "Searching…" : "Find"}</button></div>
        {destinationError && <p className="orbitz-destination-search-message" role="status">{destinationError}</p>}
        {destinationResults.length > 0 && <div className="orbitz-destination-results" role="listbox" aria-label="Destination search results">{destinationResults.map((place,index)=><button type="button" key={`${place.place_id}-${index}`} onClick={()=>chooseDestination(place)} role="option"><span>⌖</span><span>{place.display_name}</span></button>)}</div>}

        <div className="orbitz-route-planner">
          <div className="orbitz-route-planner-title"><strong>ROUTE & DISTANCE</strong><span>DRIVING</span></div>
          <div className="orbitz-route-origin-row"><input value={origin} onChange={e=>{setOrigin(e.target.value);setOriginPlace(null);setRoute(null);}} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();searchOrigin();}}} placeholder="Starting city / location" aria-label="Starting location"/><button type="button" onClick={searchOrigin} disabled={originSearching || !origin.trim()}>{originSearching ? "…" : "Find"}</button></div>
          <div className="orbitz-route-origin-actions"><button type="button" onClick={useCurrentLocation} disabled={originSearching}>◎ Use Current Location</button><span>{originPlace ? "Origin selected" : "Manual selection by default"}</span></div>
          {originError && <p className="orbitz-destination-search-message" role="status">{originError}</p>}
          {originResults.length > 0 && <div className="orbitz-destination-results orbitz-origin-results" role="listbox" aria-label="Starting location results">{originResults.map((place,index)=><button type="button" key={`${place.place_id}-${index}`} onClick={()=>chooseOrigin(place)} role="option"><span>⌖</span><span>{place.display_name}</span></button>)}</div>}
          <button className="orbitz-route-calculate" type="button" onClick={calculateRoute} disabled={routeLoading || !originPlace || !selectedPlace}>{routeLoading ? "Calculating route…" : "Calculate Distance / Route"}</button>
          {routeError && <p className="orbitz-destination-search-message" role="status">{routeError}</p>}
          {route && <div className="orbitz-route-result">
            <div className="orbitz-route-metric orbitz-route-metric-air"><small>{route.isInternational ? "AIR / STRAIGHT-LINE DISTANCE" : "STRAIGHT-LINE DISTANCE"}</small><strong>{(route.straightLineKm ?? route.airDistanceKm).toFixed(1)} km</strong></div>
            {route.isInternational ? <div><small>ROUTE TYPE</small><strong>International · Air travel</strong></div> : <>
              <div className="orbitz-route-metric orbitz-route-metric-road"><small>ROAD DISTANCE</small><strong>{route.distanceKm.toFixed(1)} km</strong></div>
              <div className="orbitz-route-metric orbitz-route-metric-time"><small>ESTIMATED DRIVING TIME</small><strong>{Math.floor(route.durationHours)}h {Math.round((route.durationHours%1)*60)}m</strong></div>
              <details className="orbitz-road-route-details" style={{ gridColumn: "1 / -1", marginTop: 5 }}><summary style={{ cursor: "pointer", color: "#087f78", fontWeight: 800, fontSize: 12 }}>View road route map</summary><div style={{ marginTop: 9 }}><OrbitzRoadRouteMap origin={{ lat: route.origin.lat, lon: route.origin.lon, name: route.origin.name || "Starting location" }} destination={{ lat: route.destination.lat, lon: route.destination.lon, name: route.destination.name || "Destination" }} height={300} /></div></details>
            </>}
            <small className="orbitz-route-disclaimer">{route.isInternational ? "Air distance is a great-circle estimate; actual flight routes, connections and schedules vary." : "Estimated road route via public OSRM demo service; actual travel time may vary."}</small>
          </div>}
          <div className="orbitz-airport-distance">
            <div className="orbitz-airport-distance-title"><span>✈ AIRPORT-TO-AIRPORT FLIGHT DISTANCE</span><small>APPROX. DIRECT DISTANCE</small></div>
            {!originPlace || !selectedPlace ? (
              <p>Select both a starting location and a destination to check nearby airports.</p>
            ) : airportLoading ? (
              <p>Checking nearby airports…</p>
            ) : airportDistance ? (
              <div className="orbitz-airport-distance-result">
                <div><small>ORIGIN AIRPORT</small><strong>{airportDistance.fromAirport.name}{airportDistance.fromAirport.iata ? ` (${airportDistance.fromAirport.iata})` : ""}</strong></div>
                <span className="orbitz-airport-distance-km">{airportDistance.km.toLocaleString("en-IN")} km</span>
                <div><small>DESTINATION AIRPORT</small><strong>{airportDistance.toAirport.name}{airportDistance.toAirport.iata ? ` (${airportDistance.toAirport.iata})` : ""}</strong></div>
              </div>
            ) : (
              <p>{airportError || "Airport distance not available."}</p>
            )}
          </div>
        </div>


      </section>

    </aside>
      <div className="orbitz-lead-left-bottom-stack">
      <section className="orbitz-destination-intelligence">
        <div className="orbitz-destination-intelligence-heading">
          <span>DESTINATION INTELLIGENCE</span>
          <span>LOCATION INSIGHTS</span>
        </div>
        <div className="orbitz-destination-intelligence-grid">
          <div><small>Selected place</small><strong>{selectedPlace ? (selectedPlace.name || selectedPlace.display_name.split(",")[0]) : "Not selected"}</strong></div>
          <div><small>Country / Region</small><strong>{selectedPlace ? ([selectedPlace.address?.state || selectedPlace.address?.state_district || selectedPlace.address?.region, selectedPlace.address?.country].filter(Boolean).join(", ") || "Not available") : "Awaiting destination"}</strong></div>
          <div><small>Coordinates</small><strong>{selectedPlace ? `${Number(selectedPlace.lat).toFixed(4)}, ${Number(selectedPlace.lon).toFixed(4)}` : "Awaiting destination"}</strong></div>
          <div><small>Time zone</small><strong>{selectedPlace ? <OrbitzTimeZoneInfo latitude={selectedPlace.lat} longitude={selectedPlace.lon} /> : "Awaiting location"}</strong></div>
        </div>
      </section>
      </div>
      <section className="orbitz-destination-map-wide">
        <div className="orbitz-destination-map-wide-heading">
          <span>DESTINATION MAP</span>
          <span>INTERACTIVE LOCATION VIEW</span>
        </div>
                <div className="orbitz-destination-map-frame orbitz-map-fullscreen-shell">
          {selectedPlace && <button type="button" className="orbitz-map-fullscreen-button" aria-label="Toggle full-screen map" title="Toggle full-screen map" onClick={event => { const shell = event.currentTarget.parentElement; if (document.fullscreenElement === shell) document.exitFullscreen?.(); else shell.requestFullscreen?.(); }}>⛶ Full screen</button>}
          {selectedPlace ? <OrbitzDestinationMap
            latitude={Number(selectedPlace.lat)}
            longitude={Number(selectedPlace.lon)}
            label={selectedPlace.name || selectedPlace.display_name}
            title={`Map of ${selectedPlace.display_name}`}
            className="orbitz-destination-map-canvas"
            style={{ width: "100%", height: "100%", minHeight: "inherit" }}
          /> : <div className="orbitz-destination-map-placeholder"><div className="orbitz-destination-map-placeholder-icon">⌖</div><strong>Explore your destination</strong><span>Search and select a destination to view its location here.</span></div>}
        </div>
        <div className="orbitz-destination-map-attribution">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a><span>Search: Nominatim · Road routing: OSRM</span></div>
      </section>
    </>
  );
}

export default function LeadForm({
  formData,
  setFormData,
  handleChange,
  handleCreateLead,
  saving,
  onClose,
  cardStyle,
  onDestinationSnapshotChange
}) {
  const updateField = (event) => {
    const { name, value } = event.target;
    setFormData(previous => ({ ...previous, [name]: value }));
  };

  const fieldClass = "orbitz-lead-field";
  const labelClass = "orbitz-lead-label";

  return (
    <section className="orbitz-lead-form-shell" style={cardStyle}>
      <style>{`
        .orbitz-lead-form-shell {
          width: 100%;
          box-sizing: border-box;
          padding: 0 !important;
          margin: 0 0 20px;
          overflow: hidden;
          border: 1px solid #c6dfe6;
          border-radius: 16px;
          background: linear-gradient(135deg,#ffffff 0%,#f7fcfd 55%,#eaf8f8 100%);
          box-shadow: 0 10px 28px rgba(9,65,82,.10), 0 2px 6px rgba(9,65,82,.05);
        }
        .orbitz-lead-form-heading {
          display:flex; align-items:center; justify-content:space-between;
          gap:16px; padding:17px 22px;
          color:#fff;
          background:linear-gradient(105deg,#073b55 0%,#087b82 54%,#35c4b7 100%);
          border-bottom:1px solid rgba(255,255,255,.22);
        }
        .orbitz-lead-form-title {
          margin:0; color:#fff; font-size:18px; line-height:1.25;
          font-weight:850; letter-spacing:.15px;
        }
        .orbitz-lead-form-subtitle {
          margin:4px 0 0; color:#d9ffff; font-size:11px;
          font-weight:600; letter-spacing:.25px;
        }
        .orbitz-lead-close {
          display:grid;
          place-items:center;
          flex:0 0 38px;
          width:38px;
          height:38px;
          padding:0;
          border:2px solid rgba(255,255,255,.95);
          border-radius:11px;
          background:linear-gradient(135deg,#2864A5 0%,#173653 100%);
          color:#ffffff;
          font-size:25px;
          font-weight:900;
          line-height:1;
          cursor:pointer;
          box-shadow:0 3px 9px rgba(10,35,65,.28), inset 0 1px 0 rgba(255,255,255,.22);
          transition:background .18s ease, transform .18s ease, box-shadow .18s ease;
        }
        .orbitz-lead-close:hover {
          background:linear-gradient(135deg,#3479bd 0%,#0f2942 100%);
          transform:translateY(-1px);
          box-shadow:0 5px 12px rgba(10,35,65,.34);
        }
        .orbitz-lead-close:focus-visible {
          outline:3px solid #facc15;
          outline-offset:2px;
        }
        .orbitz-lead-form-body { padding:22px; }
        .orbitz-lead-form-grid {
          display:grid; grid-template-columns:repeat(4,minmax(0,1fr));
          gap:17px 16px; align-items:start;
        }
        .orbitz-lead-field-wrap { min-width:0; }
        .orbitz-lead-label {
          display:block; margin:0 0 7px; color:#17465b;
          font-size:11px; font-weight:800; letter-spacing:.25px;
        }
        .orbitz-lead-field {
          display:block; width:100%; min-width:0; box-sizing:border-box;
          min-height:40px; padding:9px 12px;
          border:1px solid #c5d8e4; border-radius:9px;
          background:#fff; color:#17364a; font:500 13px/1.4 inherit;
          outline:none; box-shadow:inset 0 1px 2px rgba(14,57,77,.035);
          transition:border-color .16s ease, box-shadow .16s ease, background .16s ease;
        }
        .orbitz-lead-field::placeholder { color:#8297a6; opacity:1; }
        .orbitz-lead-field:hover { border-color:#82b8c5; }
        .orbitz-lead-field:focus {
          border-color:#078b91; background:#fff;
          box-shadow:0 0 0 3px rgba(8,145,145,.13);
        }
        .orbitz-lead-field[type="date"] { color-scheme:light; }
        textarea.orbitz-lead-field { min-height:86px; resize:vertical; }
        .orbitz-lead-form-actions {
          display:flex; justify-content:flex-end; align-items:center; gap:10px;
          margin-top:22px; padding-top:17px; border-top:1px solid #dcebef;
        }
        .orbitz-lead-btn {
          min-height:40px; padding:9px 19px; border-radius:9px;
          font-size:12px; font-weight:800; cursor:pointer;
          transition:transform .16s ease, box-shadow .16s ease, background .16s ease;
        }
        .orbitz-lead-btn:hover:not(:disabled) { transform:translateY(-1px); }
        .orbitz-lead-btn-cancel {
          border:1px solid #cbd9e2; background:#f1f6f8; color:#35566a;
        }
        .orbitz-lead-btn-cancel:hover { background:#e5eff3; }
        .orbitz-lead-btn-save {
          border:1px solid #087d79; color:#fff;
          background:linear-gradient(105deg,#08766f,#0c9990);
          box-shadow:0 4px 10px rgba(8,118,111,.18);
        }
        .orbitz-lead-btn-save:hover:not(:disabled) {
          background:linear-gradient(105deg,#06665f,#07877f);
          box-shadow:0 6px 14px rgba(8,118,111,.24);
        }
        .orbitz-lead-btn:disabled { cursor:default; opacity:.62; }
        @media (max-width:1050px) {
          .orbitz-lead-form-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
        }
        @media (max-width:620px) {
          .orbitz-lead-form-heading { padding:15px 16px; }
          .orbitz-lead-form-body { padding:16px; }
          .orbitz-lead-form-grid { grid-template-columns:minmax(0,1fr); gap:14px; }
          .orbitz-lead-form-actions { flex-wrap:wrap; }
          .orbitz-lead-btn { flex:1; }
        }

        .orbitz-lead-form-shell{width:100%;max-width:none;margin:0;border:0;border-radius:0;background:transparent;box-shadow:none;overflow:visible}
        .orbitz-lead-form-body{padding:0;background:transparent}
        .orbitz-lead-dashboard-layout{display:grid;grid-template-columns:minmax(0,65fr) minmax(300px,35fr);grid-template-rows:auto auto auto auto auto auto;gap:14px 18px;align-items:stretch}
        .orbitz-lead-dashboard-sections,.orbitz-lead-right-rail{display:contents}
        .orbitz-lead-section-lead{grid-column:1;grid-row:1}
        .orbitz-lead-section-client{grid-column:1;grid-row:2}
        .orbitz-lead-section-travel{grid-column:1;grid-row:3}
        .orbitz-lead-section-follow{grid-column:1;grid-row:4}
        .orbitz-destination-intelligence{grid-column:1!important;grid-row:5!important;align-self:start!important;width:100%;box-sizing:border-box}
        .orbitz-lead-merged-notes-heading{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:15px 0 9px;padding-top:12px;border-top:1px solid rgba(87,76,145,.18);color:#51417f;font-size:10px;font-weight:900;letter-spacing:.65px}
        .orbitz-lead-merged-notes-heading small{color:#756b91;font-size:9px;font-weight:650;letter-spacing:0}
        .orbitz-lead-merged-notes-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
        .orbitz-lead-visual-panel{grid-column:2;grid-row:1 / span 2;align-self:stretch;min-height:0;height:100%}
        .orbitz-destination-explorer{grid-column:2;grid-row:4 / span 2;align-self:stretch;display:flex;flex-direction:column;min-height:0}
        .orbitz-live-travel-summary{grid-column:2;grid-row:3;align-self:start}
        .orbitz-lead-section-card{min-width:0;padding:16px 18px 18px;border:1px solid rgba(255,255,255,.72);border-radius:15px;box-shadow:0 7px 20px rgba(17,54,76,.10),inset 0 1px 0 rgba(255,255,255,.7)}
        .orbitz-lead-section-lead{background:linear-gradient(135deg,#e8f1ff 0%,#dceaff 100%)}
        .orbitz-lead-section-client{background:linear-gradient(135deg,#e3f6f1 0%,#d5f0e9 100%)}
        .orbitz-lead-section-travel{background:linear-gradient(135deg,#f0eafe 0%,#e8e0fb 100%)}
        .orbitz-lead-section-follow{background:linear-gradient(135deg,#fff1e2 0%,#ffead5 100%)}
        .orbitz-lead-section-heading{display:flex;align-items:center;gap:9px;margin:0 0 14px;color:#173e54}
        .orbitz-lead-section-heading h3{margin:0;font-size:13px;font-weight:850;letter-spacing:.15px}
        .orbitz-lead-section-number{display:grid;place-items:center;width:25px;height:25px;border-radius:8px;background:rgba(255,255,255,.78);color:#087e8b;font-size:10px;font-weight:900;box-shadow:0 1px 4px rgba(20,60,80,.08)}
        .orbitz-lead-section-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px 15px;align-items:start}
        .orbitz-lead-section-grid .orbitz-lead-field-wrap[style*="grid-column"]{grid-column:1/-1!important}
        .orbitz-lead-section-grid .orbitz-lead-field-wrap{min-width:0}
        .orbitz-lead-right-rail{display:contents}
        .orbitz-lead-visual-panel{grid-column:2;grid-row:1 / span 2;min-width:0;position:relative;align-self:stretch;height:100%;min-height:0;border-radius:19px;overflow:hidden;background:#0b536b;box-shadow:0 14px 34px rgba(10,48,67,.20);display:flex;align-items:flex-end;isolation:isolate}
        .orbitz-lead-visual-image{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:0;display:block}
        .orbitz-lead-visual-panel::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,48,67,.02) 18%,rgba(5,42,60,.76) 100%);z-index:1;pointer-events:none}
        .orbitz-lead-visual-overlay{position:relative;z-index:2;padding:24px;color:#fff;text-shadow:0 2px 12px rgba(0,0,0,.35)}
        .orbitz-lead-visual-kicker{font-size:10px;font-weight:900;letter-spacing:2px;color:#d8fff8}
        .orbitz-lead-visual-overlay h3{font-size:clamp(22px,2.2vw,34px);line-height:1.12;margin:10px 0;font-weight:900}
        .orbitz-lead-visual-overlay p{font-size:13px;line-height:1.5;margin:0;color:#f0fbff}
        .orbitz-destination-explorer{grid-column:2;grid-row:4 / span 2;align-self:stretch;display:flex;flex-direction:column;min-height:0;padding:15px;border:1px solid rgba(255,255,255,.8);border-radius:16px;background:linear-gradient(145deg,rgba(239,249,250,.97),rgba(224,242,242,.96));box-shadow:0 8px 22px rgba(17,54,76,.10)}
        .orbitz-destination-explorer-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:11px}
        .orbitz-destination-kicker{display:block;color:#07827d;font-size:9px;font-weight:900;letter-spacing:1.2px;margin-bottom:3px}
        .orbitz-destination-explorer-heading h3{margin:0;color:#17465b;font-size:14px;font-weight:850}
        .orbitz-destination-free-tag{padding:5px 8px;border-radius:7px;background:#d8f2e9;color:#08765f;font-size:9px;font-weight:900;white-space:nowrap}
        .orbitz-destination-search-row{display:flex;gap:7px;align-items:center;margin-bottom:8px}
        .orbitz-destination-search-value{display:flex;align-items:center;gap:8px;min-width:0;flex:1;height:36px;padding:0 10px;border:1px solid #cbdde2;border-radius:8px;background:#fff;color:#536c78;font-size:11px;overflow:hidden}
        .orbitz-destination-search-value span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .orbitz-destination-search-row button{height:36px;padding:0 13px;border:0;border-radius:8px;background:linear-gradient(110deg,#087c78,#0b9b8c);color:#fff;font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap}
        .orbitz-destination-search-row button:disabled{opacity:.5;cursor:not-allowed}
        .orbitz-destination-search-message{margin:0 0 8px;color:#9b4b36;font-size:10px;line-height:1.4}
        .orbitz-destination-results{display:flex;flex-direction:column;gap:3px;max-height:132px;overflow:auto;margin-bottom:8px;padding:4px;border:1px solid #d9e7e9;border-radius:8px;background:#fff}
        .orbitz-destination-results button{display:flex;align-items:flex-start;gap:7px;padding:7px;border:0;border-radius:6px;background:#fff;color:#24485a;text-align:left;font-size:10px;line-height:1.35;cursor:pointer}
        .orbitz-destination-results button:hover{background:#edf7f5}
        .orbitz-destination-result-pin{color:#07877d;font-size:15px;line-height:1}
        .orbitz-map-fullscreen-shell{position:relative}
        .orbitz-map-fullscreen-button{position:absolute;z-index:5;top:10px;right:10px;border:1px solid rgba(255,255,255,.8);border-radius:8px;padding:7px 10px;background:rgba(7,42,54,.88);color:#fff;font-size:11px;font-weight:800;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.2)}
        .orbitz-map-fullscreen-shell:fullscreen{width:100vw;height:100vh;max-width:none;margin:0;padding:0;border:0;border-radius:0;background:#f5faf9;z-index:2147483000}
        .orbitz-map-fullscreen-shell:fullscreen iframe{width:100%;height:100%;border:0}
        .orbitz-map-fullscreen-shell:fullscreen .orbitz-map-fullscreen-button{top:16px;right:16px}
        .orbitz-destination-map-frame{height:auto;min-height:260px;flex:1 1 auto;overflow:hidden;border:1px solid #cbdde2;border-radius:10px;background:linear-gradient(135deg,#e6f1ed,#d8e9e7)}
        .orbitz-destination-map-frame iframe{display:block;width:100%;height:100%;border:0}
        .orbitz-destination-map-placeholder{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;padding:18px;text-align:center;color:#456675;background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.85),rgba(220,238,235,.95))}
        .orbitz-destination-map-placeholder-icon{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:#fff;color:#07877d;font-size:25px;box-shadow:0 3px 10px rgba(20,75,80,.12)}
        .orbitz-destination-map-placeholder strong{font-size:12px;color:#1c4d5e}
        .orbitz-destination-map-placeholder span{max-width:240px;font-size:10px;line-height:1.4}

        .orbitz-route-planner{padding:10px 11px;margin:0 0 9px;border:1px solid #d2e5e7;border-radius:10px;background:rgba(255,255,255,.82)}
        .orbitz-route-planner-title{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;color:#1d5961;font-size:9px;letter-spacing:.8px;font-weight:900}
        .orbitz-route-planner-title span{color:#087e70;font-size:8px}
        .orbitz-route-origin-row{display:flex;gap:6px}
        .orbitz-route-origin-row input{min-width:0;flex:1;height:34px;padding:0 9px;border:1px solid #cbdde2;border-radius:7px;background:#fff;color:#25495b;font-size:10px;outline:none}
        .orbitz-route-origin-row input:focus{border-color:#078b91;box-shadow:0 0 0 2px rgba(8,145,145,.12)}
        .orbitz-route-origin-row button{border:0;border-radius:7px;padding:0 10px;background:#e3f1f2;color:#17606a;font-size:10px;font-weight:800}
        .orbitz-route-origin-actions{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:6px;flex-wrap:wrap}
        .orbitz-route-origin-actions button{padding:0;border:0;background:transparent;color:#087e8b;font-size:9px;font-weight:800;cursor:pointer}
        .orbitz-route-origin-actions span{color:#718892;font-size:8px}
        .orbitz-route-calculate{width:100%;height:32px;margin-top:8px;border:0;border-radius:7px;background:linear-gradient(100deg,#08766f,#0c9990);color:#fff;font-size:10px;font-weight:850;cursor:pointer}
        .orbitz-route-calculate:disabled{opacity:.45;cursor:not-allowed}
        .orbitz-route-result{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:9px;padding:9px;border-radius:10px;background:#e9f6f1}
        .orbitz-route-result .orbitz-route-metric{min-width:0;padding:10px 11px;border-radius:9px;border:0;box-shadow:none}
        .orbitz-route-result .orbitz-route-metric-air{background:linear-gradient(135deg,#e1f1fb,#cfe7f7);border:0}
        .orbitz-route-result .orbitz-route-metric-road{background:linear-gradient(135deg,#dff4eb,#c9eadc);border:0}
        .orbitz-route-result .orbitz-route-metric-time{background:linear-gradient(135deg,#eee6fb,#dfd2f3);border:0}
        .orbitz-route-result .orbitz-route-metric small{display:block;color:#385b6c;font-size:8.5px;font-weight:950;letter-spacing:.2px;text-shadow:none;filter:none;-webkit-font-smoothing:antialiased}
        .orbitz-route-result .orbitz-route-metric strong{display:block;margin-top:4px;color:#123e57;font-size:16px;font-weight:950;line-height:1.2;overflow-wrap:anywhere}
        .orbitz-route-result .orbitz-route-metric-road strong{color:#155a43}
        .orbitz-route-result .orbitz-route-metric-time strong{color:#563b78}
        .orbitz-route-result a{grid-column:1/-1;color:#087e8b;font-size:9px;font-weight:800;text-decoration:underline}
        .orbitz-route-disclaimer{grid-column:1/-1;color:#718892;font-size:8px;line-height:1.35}
        .orbitz-origin-results{max-height:90px}
        @media(max-width:760px){.orbitz-lead-dashboard-layout{display:flex;flex-direction:column}.orbitz-lead-dashboard-sections,.orbitz-lead-right-rail{display:flex;flex-direction:column}.orbitz-lead-visual-panel{height:280px;min-height:280px}.orbitz-destination-map-frame{height:280px;flex:none}}

        .orbitz-destination-map-attribution{display:flex;justify-content:space-between;gap:5px;margin-top:6px;color:#68808a;font-size:8px;flex-wrap:wrap}
        .orbitz-destination-map-attribution a{color:#087e8b;text-decoration:underline}
        .orbitz-live-travel-summary{grid-column:2;grid-row:3;align-self:start;padding:13px 15px;border:1px solid rgba(255,255,255,.85);border-radius:15px;background:linear-gradient(135deg,#e3f6f1,#d7efe8);box-shadow:0 7px 18px rgba(17,54,76,.08)}
        .orbitz-live-travel-summary-title{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;color:#176052;font-size:10px;font-weight:900;letter-spacing:.8px}
        .orbitz-live-summary-dot{color:#087e70;font-size:8px}
        .orbitz-live-summary-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
        .orbitz-live-summary-grid div{min-width:0}
        .orbitz-live-summary-grid small{display:block;margin-bottom:3px;color:#648178;font-size:9px}
        .orbitz-live-summary-grid strong{display:block;color:#214f48;font-size:10px;line-height:1.35;overflow-wrap:anywhere}
        .orbitz-lead-form-actions{grid-column:1;grid-row:6;align-self:start;position:static;z-index:auto;width:100%;box-sizing:border-box;margin:0 0 10px;padding:12px 16px;background:rgba(255,255,255,.94);border:1px solid rgba(255,255,255,.95);border-radius:13px;box-shadow:0 5px 16px rgba(14,48,65,.10)}
        @media(max-width:1050px){.orbitz-lead-dashboard-layout{grid-template-columns:minmax(0,60fr) minmax(280px,40fr)}.orbitz-lead-section-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.orbitz-lead-dashboard-sections{gap:12px}}
        @media(max-width:760px){.orbitz-lead-dashboard-layout{display:flex;flex-direction:column}.orbitz-lead-right-rail{display:flex;flex-direction:column;order:-1}.orbitz-lead-dashboard-sections{display:flex;flex-direction:column;gap:14px}.orbitz-lead-visual-panel{height:260px;min-height:260px}.orbitz-lead-section-grid,.orbitz-lead-merged-notes-grid{grid-template-columns:minmax(0,1fr)}.orbitz-lead-section-grid .orbitz-lead-field-wrap[style*="grid-column"]{grid-column:1!important}.orbitz-lead-merged-notes-heading{align-items:flex-start;flex-direction:column;gap:3px}.orbitz-lead-form-actions{width:100%;margin-top:0}}


        /* v2 refinement: enquiry snapshot before independent destination explorer */
        .orbitz-live-travel-summary{grid-column:2!important;grid-row:3!important;align-self:stretch!important;padding:16px!important;border:1px solid rgba(255,255,255,.9)!important;border-radius:17px!important;background:linear-gradient(145deg,#e9f8f3 0%,#d8f1e9 100%)!important;box-shadow:0 9px 24px rgba(17,74,69,.10)!important}
        .orbitz-live-travel-summary-title{font-size:11px!important;letter-spacing:1px!important;color:#145d52!important}
        .orbitz-live-summary-dot{padding:4px 8px;border-radius:20px;background:#c8eee1;color:#08765f!important;font-size:8px!important;font-weight:900}
        .orbitz-live-summary-grid{gap:12px!important}
        .orbitz-live-summary-grid div{padding:9px 10px;border:1px solid rgba(255,255,255,.72);border-radius:10px;background:rgba(255,255,255,.62)}
        .orbitz-live-summary-grid small{font-size:9px!important;color:#63847a!important}
        .orbitz-live-summary-grid strong{font-size:11px!important;color:#174f46!important}
        .orbitz-destination-explorer{grid-column:2!important;grid-row:4 / span 2!important;min-height:0!important}
        .orbitz-destination-map-frame{height:auto!important;min-height:340px!important;flex:1 1 340px!important}
        .orbitz-destination-intelligence{grid-column:2;grid-row:6;align-self:start;padding:14px 15px;border:1px solid rgba(255,255,255,.85);border-radius:15px;background:linear-gradient(145deg,#fff3e5,#ffead8);box-shadow:0 7px 18px rgba(17,54,76,.08)}
        .orbitz-destination-intelligence-heading{display:flex;justify-content:space-between;gap:8px;margin-bottom:10px;color:#85501e;font-size:9px;font-weight:900;letter-spacing:.8px}
        .orbitz-destination-intelligence-heading span:last-child{color:#b47a3b;font-size:8px}
        .orbitz-destination-intelligence-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
        .orbitz-destination-intelligence-grid div{min-width:0;padding:8px;border-radius:9px;background:rgba(255,255,255,.66)}
        .orbitz-destination-intelligence-grid small{display:block;margin-bottom:3px;color:#98734c;font-size:8px}
        .orbitz-destination-intelligence-grid strong{display:block;color:#69451f;font-size:9px;overflow-wrap:anywhere}
        .orbitz-destination-intelligence-empty{padding:10px;border-radius:9px;background:rgba(255,255,255,.6);color:#8b704f;font-size:10px;line-height:1.45}
        .orbitz-explorer-destination-input{min-width:0;flex:1;height:36px;padding:0 10px;border:1px solid #cbdde2;border-radius:8px;background:#fff;color:#294d5a;font-size:11px;outline:none}
        .orbitz-explorer-destination-input:focus{border-color:#078b83;box-shadow:0 0 0 3px rgba(8,139,131,.10)}
        @media(max-width:760px){
          .orbitz-lead-dashboard-layout{display:flex;flex-direction:column}
          .orbitz-lead-dashboard-sections,.orbitz-lead-right-rail{display:flex;flex-direction:column}
          .orbitz-lead-right-rail{order:-1}
          .orbitz-destination-explorer{order:2}
          .orbitz-live-travel-summary{order:1}
          .orbitz-destination-intelligence{order:3}
          .orbitz-destination-map-frame{height:300px!important;min-height:300px!important;flex:none!important}
        }
        .orbitz-live-travel-summary{padding:16px!important;border:1px solid rgba(255,255,255,.92)!important;border-radius:17px!important;background:linear-gradient(145deg,#e9f8f3 0%,#d8f1e9 100%)!important;box-shadow:0 9px 24px rgba(17,74,69,.10)!important}
        .orbitz-live-travel-summary-title{font-size:11px!important;letter-spacing:1.05px!important;color:#145d52!important}
        .orbitz-live-summary-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:9px!important}
        .orbitz-summary-tile{min-width:0;padding:11px 12px;border:1px solid rgba(255,255,255,.9);border-radius:11px;background:rgba(255,255,255,.72)}
        .orbitz-summary-label,.orbitz-trip-stat-label{display:flex;align-items:center;gap:6px;margin-bottom:6px;color:#315e59;font-size:9px;font-weight:950;letter-spacing:.55px;line-height:1.25}
        .orbitz-snapshot-icon{width:15px;height:15px;flex:0 0 15px;color:#087e8b}
        .orbitz-summary-tile strong{display:block;color:#174c43;font-size:11px;font-weight:900;line-height:1.4;overflow-wrap:anywhere}
        .orbitz-trip-glance{margin-top:13px;padding:13px;border:1px solid rgba(255,255,255,.92);border-radius:13px;background:linear-gradient(135deg,rgba(255,255,255,.72),rgba(229,247,241,.88))}
        .orbitz-trip-glance-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;color:#145d52;font-size:10px;font-weight:950;letter-spacing:.85px}
        .orbitz-trip-glance-heading small{color:#168777;font-size:8px;font-weight:900;letter-spacing:.6px}
        .orbitz-trip-glance-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
        .orbitz-trip-stat{min-width:0;padding:9px 10px;border-radius:9px;background:rgba(255,255,255,.88);border:1px solid rgba(218,239,231,.95)}
        .orbitz-trip-stat-label{margin-bottom:5px;color:#52766e;font-size:8px;letter-spacing:.45px}
        .orbitz-trip-stat-label .orbitz-snapshot-icon{width:13px;height:13px;flex-basis:13px}
        .orbitz-trip-stat strong{display:block;color:#174f45;font-size:17px;font-weight:950;line-height:1.2;overflow-wrap:anywhere}
        .orbitz-trip-stat strong.orbitz-trip-stat-text{font-size:10px;line-height:1.35}
        .orbitz-enquiry-progress{margin-top:10px;padding:10px 11px;border-radius:10px;background:#e1f1ed;border:1px solid #cce6dc}
        .orbitz-enquiry-progress-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px}
        .orbitz-enquiry-progress-heading span{display:flex;align-items:center;gap:6px;color:#315e59;font-size:8px;font-weight:950;letter-spacing:.55px}
        .orbitz-enquiry-progress-heading strong{color:#087e70;font-size:13px;font-weight:950}
        .orbitz-enquiry-progress-track{height:7px;overflow:hidden;border-radius:20px;background:#c9ded7}
        .orbitz-enquiry-progress-track span{display:block;height:100%;border-radius:20px;background:linear-gradient(90deg,#087e8b,#23b99f);transition:width .25s ease}
        .orbitz-enquiry-progress>small{display:block;margin-top:6px;color:#638078;font-size:8px}
        .orbitz-destination-kicker{font-size:9px!important;font-weight:950!important;letter-spacing:1px!important}
        @media(max-width:760px){.orbitz-live-summary-grid,.orbitz-trip-glance-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
            



        /* v2.1 visual corrections */
        .orbitz-summary-label{color:#285b52!important;font-size:9px!important;font-weight:950!important;letter-spacing:.45px!important}
        .orbitz-summary-label .orbitz-snapshot-icon{color:#087e8b!important}
        .orbitz-trip-stat-label{color:#426d64!important;font-weight:950!important}
        .orbitz-trip-stat-label .orbitz-snapshot-icon{color:#087e8b!important}
        .orbitz-trip-stat strong.orbitz-trip-stat-text{color:#174f45!important}
        .orbitz-destination-intelligence{grid-column:1 / -1!important;grid-row:6!important;align-self:stretch!important;display:flex;flex-direction:column;min-width:0;padding:17px 19px!important;border:1px solid #b9d5e0!important;border-radius:16px!important;background:linear-gradient(135deg,#e5f2fb 0%,#dcecf6 52%,#e8f5f3 100%)!important;box-shadow:0 8px 22px rgba(16,66,91,.10)!important}
        .orbitz-destination-intelligence-heading{color:#164d69!important;font-size:10px!important;letter-spacing:1px!important}
        .orbitz-destination-intelligence-heading span:last-child{color:#087e8b!important}
        .orbitz-destination-intelligence-grid{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:11px!important}
        .orbitz-destination-intelligence-grid div{padding:13px 14px!important;border:1px solid rgba(255,255,255,.95)!important;background:rgba(255,255,255,.78)!important;border-radius:11px!important;min-height:68px}
        .orbitz-destination-intelligence-grid small{color:#42677b!important;font-size:9px!important;font-weight:850!important;letter-spacing:.25px}
        .orbitz-destination-intelligence-grid strong{color:#173f57!important;font-size:11px!important;font-weight:850!important;line-height:1.4}
        .orbitz-destination-intelligence-empty{color:#315b70!important;background:rgba(255,255,255,.72)!important;font-size:11px!important}
        .orbitz-airport-distance{margin-top:10px;padding:10px 12px;border:1px solid #d4e8e3;border-radius:10px;background:#f0faf7}
        .orbitz-airport-distance-title{display:flex;justify-content:space-between;gap:8px;color:#176256;font-size:9px;font-weight:950;letter-spacing:.5px}
        .orbitz-airport-distance-title small{color:#668b82;font-size:8px;font-weight:850}
        .orbitz-airport-distance p{margin:7px 0 0;color:#58766f;font-size:9px;line-height:1.4}
        .orbitz-airport-distance-result{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:10px;margin-top:8px}
        .orbitz-airport-distance-result div{min-width:0}
        .orbitz-airport-distance-result small{display:block;margin-bottom:3px;color:#64877f;font-size:7px;font-weight:900;letter-spacing:.5px}
        .orbitz-airport-distance-result strong{display:block;color:#194d43;font-size:9px;line-height:1.35;overflow-wrap:anywhere}
        .orbitz-airport-distance-km{padding:7px 9px;border-radius:8px;background:#d8f0e8;border:0;box-shadow:none;color:#087e70;font-size:12px;font-weight:950;white-space:nowrap;text-shadow:none;filter:none;-webkit-font-smoothing:antialiased}
        @media(max-width:760px){.orbitz-destination-intelligence-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}.orbitz-airport-distance-result{grid-template-columns:1fr}.orbitz-airport-distance-km{justify-self:start}}
        /* Orbitz New Lead: force rich deep-indigo labels in both live summary sections. */
        .orbitz-live-travel-summary .orbitz-summary-label,
        .orbitz-live-travel-summary .orbitz-summary-label .orbitz-summary-label-text,
        .orbitz-live-travel-summary .orbitz-trip-stat-label,
        .orbitz-live-travel-summary .orbitz-trip-stat-label *{
          color:#263a8b!important;
          -webkit-text-fill-color:#263a8b!important;
          text-shadow:none!important;
        }
        .orbitz-live-travel-summary .orbitz-summary-label .orbitz-snapshot-icon,
        .orbitz-live-travel-summary .orbitz-trip-stat-label .orbitz-snapshot-icon{
          color:#087e8b!important;
          -webkit-text-fill-color:#087e8b!important;
        }

        /* Final layout correction: keep Destination Intelligence and actions in the left column, in separate rows. */
        .orbitz-lead-dashboard-layout > .orbitz-destination-intelligence{
          grid-column:1!important;
          grid-row:5!important;
          align-self:start!important;
          width:100%!important;
          min-width:0!important;
          box-sizing:border-box!important;
        }
        .orbitz-lead-dashboard-layout > .orbitz-lead-form-actions{
          grid-column:1!important;
          grid-row:6!important;
          align-self:start!important;
          width:100%!important;
          margin:0 0 10px!important;
          box-sizing:border-box!important;
        }
        @media(max-width:760px){
          .orbitz-lead-dashboard-layout > .orbitz-destination-intelligence,
          .orbitz-lead-dashboard-layout > .orbitz-lead-form-actions{
            grid-column:auto!important;
            grid-row:auto!important;
            width:100%!important;
          }
        }
        /* Bottom alignment: pair the left intelligence/actions stack with the right map card. */
        .orbitz-lead-dashboard-layout > .orbitz-lead-right-rail,
        .orbitz-lead-dashboard-layout > .orbitz-lead-right-rail + .orbitz-lead-left-bottom-stack{
          min-width:0;
        }
        .orbitz-lead-left-bottom-stack{
          grid-column:1!important;
          grid-row:4 / span 2!important;
          align-self:stretch!important;
          min-width:0;
          min-height:100%;
          height:100%;
          box-sizing:border-box;
          display:flex;
          flex-direction:column;
          gap:12px;
        }
        .orbitz-lead-left-bottom-stack .orbitz-destination-intelligence{
          grid-column:auto!important;
          grid-row:auto!important;
          width:100%!important;
          align-self:stretch!important;
          flex:0 0 auto;
          box-sizing:border-box;
        }
        .orbitz-lead-left-bottom-stack .orbitz-lead-form-actions{
          grid-column:auto!important;
          grid-row:auto!important;
          width:100%!important;
          margin: auto 0 0!important;
          align-self:stretch!important;
          box-sizing:border-box!important;
        }
        @media(max-width:760px){
          .orbitz-lead-left-bottom-stack{
            display:flex!important;
            flex-direction:column!important;
            height:auto!important;
            min-height:0!important;
            grid-column:auto!important;
            grid-row:auto!important;
          }
          .orbitz-lead-left-bottom-stack .orbitz-lead-form-actions{margin-top:0!important}
        }
        /* Final New Lead layout: compact follow-up, four-tile intelligence, bottom-aligned actions. */
        .orbitz-lead-dashboard-layout .orbitz-lead-section-follow{
          grid-column:1!important;grid-row:4!important;align-self:start!important;height:auto!important;min-height:0!important;
        }
        .orbitz-lead-dashboard-layout .orbitz-lead-left-bottom-stack{
          grid-column:1!important;grid-row:5!important;align-self:stretch!important;min-width:0!important;min-height:100%!important;height:100%!important;display:flex!important;flex-direction:column!important;gap:12px!important;box-sizing:border-box!important;
        }
        .orbitz-lead-left-bottom-stack .orbitz-destination-intelligence{
          grid-column:auto!important;grid-row:auto!important;align-self:stretch!important;width:100%!important;flex:0 0 auto!important;box-sizing:border-box!important;
        }
        .orbitz-lead-left-bottom-stack .orbitz-destination-intelligence-grid{
          display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-template-rows:repeat(2,minmax(64px,auto))!important;gap:9px!important;
        }
        .orbitz-lead-left-bottom-stack .orbitz-destination-intelligence-grid > div{
          min-height:64px!important;display:flex!important;flex-direction:column!important;justify-content:center!important;
        }
        .orbitz-lead-left-bottom-stack .orbitz-lead-form-actions{
          grid-column:auto!important;grid-row:auto!important;width:100%!important;margin:auto 0 0!important;align-self:stretch!important;flex:0 0 auto!important;box-sizing:border-box!important;
        }
        @media(max-width:760px){
          .orbitz-lead-dashboard-layout .orbitz-lead-section-follow{grid-column:auto!important;grid-row:auto!important}
          .orbitz-lead-dashboard-layout .orbitz-lead-left-bottom-stack{grid-column:auto!important;grid-row:auto!important;height:auto!important;min-height:0!important}
          .orbitz-lead-left-bottom-stack .orbitz-destination-intelligence-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-template-rows:auto!important}
          .orbitz-lead-left-bottom-stack .orbitz-lead-form-actions{margin-top:0!important}
        }
        /* Final two-level New Lead layout: preserve explorer controls, move only the interactive map full-width. */
        .orbitz-lead-dashboard-layout{
          display:grid!important;
          grid-template-columns:minmax(0,65fr) minmax(300px,35fr)!important;
          grid-template-rows:auto auto auto auto auto auto auto!important;
          align-items:start!important;
          gap:14px 18px!important;
        }
        .orbitz-lead-dashboard-layout > .orbitz-lead-dashboard-sections,
        .orbitz-lead-dashboard-layout > .orbitz-lead-right-rail{display:contents!important}
        .orbitz-lead-dashboard-layout .orbitz-lead-section-lead{grid-column:1!important;grid-row:1!important}
        .orbitz-lead-dashboard-layout .orbitz-lead-section-client{grid-column:1!important;grid-row:2!important}
        .orbitz-lead-dashboard-layout .orbitz-lead-section-travel{grid-column:1!important;grid-row:3!important}
        .orbitz-lead-dashboard-layout .orbitz-lead-section-follow{grid-column:1!important;grid-row:4!important;align-self:start!important;height:auto!important;min-height:0!important}
        .orbitz-lead-dashboard-layout .orbitz-lead-visual-panel{grid-column:2!important;grid-row:1 / span 2!important;align-self:stretch!important;height:100%!important}
        .orbitz-lead-dashboard-layout .orbitz-live-travel-summary{grid-column:2!important;grid-row:3!important;align-self:start!important}
        .orbitz-lead-dashboard-layout .orbitz-destination-explorer{grid-column:2!important;grid-row:4 / span 2!important;align-self:start!important;height:auto!important;min-height:0!important}
        .orbitz-lead-dashboard-layout .orbitz-lead-left-bottom-stack{
          grid-column:1!important;grid-row:5!important;align-self:stretch!important;
          display:block!important;width:100%!important;height:auto!important;min-height:0!important;
          margin:0!important;box-sizing:border-box!important;
        }
        .orbitz-lead-left-bottom-stack .orbitz-destination-intelligence{
          width:100%!important;min-width:0!important;box-sizing:border-box!important;
          grid-column:auto!important;grid-row:auto!important;align-self:stretch!important;
        }
        .orbitz-lead-left-bottom-stack .orbitz-destination-intelligence-grid{
          grid-template-columns:repeat(2,minmax(0,1fr))!important;
          grid-template-rows:repeat(2,minmax(76px,auto))!important;gap:11px!important;
        }
        .orbitz-lead-left-bottom-stack .orbitz-destination-intelligence-grid > div{
          min-height:76px!important;display:flex!important;flex-direction:column!important;justify-content:center!important;
        }
        .orbitz-lead-dashboard-layout > .orbitz-destination-map-wide{
          grid-column:1 / -1!important;grid-row:6!important;align-self:stretch!important;
          width:100%!important;min-width:0!important;box-sizing:border-box!important;
          padding:14px!important;border:1px solid rgba(255,255,255,.86)!important;
          border-radius:16px!important;background:linear-gradient(145deg,rgba(239,249,250,.96),rgba(224,242,242,.94))!important;
          box-shadow:0 8px 22px rgba(17,54,76,.10)!important;
        }
        .orbitz-destination-map-wide-heading{
          display:flex;justify-content:space-between;align-items:center;gap:10px;
          margin:0 0 10px;color:#164d69;font-size:10px;font-weight:950;letter-spacing:.9px;
        }
        .orbitz-destination-map-wide-heading span:last-child{color:#087e8b;font-size:8px}
        .orbitz-destination-map-wide .orbitz-destination-map-frame{
          width:100%!important;height:390px!important;min-height:390px!important;max-height:none!important;
          flex:none!important;position:relative!important;
        }
        .orbitz-destination-map-wide .orbitz-destination-map-canvas{width:100%!important;height:100%!important}
        .orbitz-lead-dashboard-layout > .orbitz-lead-form-actions-wide{
          grid-column:1 / -1!important;grid-row:7!important;justify-self:end!important;
          align-self:start!important;width:min(420px,100%)!important;margin:0 0 10px!important;
          display:flex!important;justify-content:flex-end!important;gap:10px!important;
          box-sizing:border-box!important;
        }
        @media(max-width:760px){
          .orbitz-lead-dashboard-layout{display:flex!important;flex-direction:column!important;gap:14px!important}
          .orbitz-lead-dashboard-layout .orbitz-lead-section-lead,
          .orbitz-lead-dashboard-layout .orbitz-lead-section-client,
          .orbitz-lead-dashboard-layout .orbitz-lead-section-travel,
          .orbitz-lead-dashboard-layout .orbitz-lead-section-follow,
          .orbitz-lead-dashboard-layout .orbitz-lead-visual-panel,
          .orbitz-lead-dashboard-layout .orbitz-live-travel-summary,
          .orbitz-lead-dashboard-layout .orbitz-destination-explorer,
          .orbitz-lead-dashboard-layout .orbitz-lead-left-bottom-stack,
          .orbitz-lead-dashboard-layout > .orbitz-destination-map-wide,
          .orbitz-lead-dashboard-layout > .orbitz-lead-form-actions-wide{
            grid-column:auto!important;grid-row:auto!important;width:100%!important;
          }
          .orbitz-lead-dashboard-layout .orbitz-lead-left-bottom-stack{display:block!important;height:auto!important;min-height:0!important}
          .orbitz-destination-map-wide .orbitz-destination-map-frame{height:300px!important;min-height:300px!important}
          .orbitz-lead-dashboard-layout > .orbitz-lead-form-actions-wide{justify-self:stretch!important}
        }
        /* Bottom actions: light mint-to-aqua filled gradient, not a plain white panel. */
        .orbitz-lead-dashboard-layout > .orbitz-lead-form-actions-wide{
          background:linear-gradient(120deg,#e5f7f2 0%,#d8f0f0 52%,#dcecf8 100%)!important;
          border:1px solid rgba(111,178,183,.42)!important;
          border-radius:15px!important;
          padding:12px 14px!important;
          box-shadow:0 6px 18px rgba(32,91,105,.10),inset 0 1px 0 rgba(255,255,255,.85)!important;
        }
      `}</style>

      <div className="orbitz-lead-form-heading">
        <div>
          <h2 className="orbitz-lead-form-title">New Lead</h2>
          <p className="orbitz-lead-form-subtitle">Capture a new business enquiry for Orbitz Holidays</p>
        </div>
        <button type="button" onClick={onClose} className="orbitz-lead-close" aria-label="Close new lead form">×</button>
      </div>

      <div className="orbitz-lead-form-body">
        <div className="orbitz-lead-dashboard-layout">
          <div className="orbitz-lead-dashboard-sections"><section className={`orbitz-lead-section-card orbitz-lead-section-lead`}>
          <div className="orbitz-lead-section-heading"><span className="orbitz-lead-section-number">01</span><h3>Lead Information</h3></div>
          <div className="orbitz-lead-section-grid"><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Lead Source</label>
            <OrbitzSelect className={fieldClass} name="source" value={formData.source} onChange={updateField}>
              {LEAD_SOURCES.map(source => <option key={source} value={source}>{source}</option>)}
            </OrbitzSelect>
          </div><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Source Detail</label>
            <input className={fieldClass} name="sourceDetail" value={formData.sourceDetail} onChange={updateField} placeholder="Optional" />
          </div><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Campaign</label>
            <input className={fieldClass} name="campaign" value={formData.campaign} onChange={updateField} placeholder="Marketing campaign (optional)" />
          </div><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Lead Title</label>
            <input className={fieldClass} value={formData.leadTitle || ""} onChange={e => setFormData({ ...formData, leadTitle: e.target.value })} placeholder="e.g. Kerala Family Holiday" />
          </div><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Status</label>
            <OrbitzSelect className={fieldClass} name="status" value={formData.status} onChange={updateField}>
              {LEAD_STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
            </OrbitzSelect>
          </div></div>
        </section><section className={`orbitz-lead-section-card orbitz-lead-section-client`}>
          <div className="orbitz-lead-section-heading"><span className="orbitz-lead-section-number">02</span><h3>Client Details</h3></div>
          <div className="orbitz-lead-section-grid"><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Client Name <span style={{color:"#d04444"}}>*</span></label>
            <input className={fieldClass} name="name" value={formData.name} onChange={updateField} placeholder="Client / Agency name" />
          </div><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Mobile <span style={{color:"#d04444"}}>*</span></label>
            <input className={fieldClass} name="mobile" value={formData.mobile} onChange={updateField} placeholder="Mobile number" />
          </div><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Email</label>
            <input className={fieldClass} name="email" type="email" value={formData.email} onChange={updateField} placeholder="Email address" />
          </div></div>
        </section><section className={`orbitz-lead-section-card orbitz-lead-section-travel`}>
          <div className="orbitz-lead-section-heading"><span className="orbitz-lead-section-number">03</span><h3>Travel Requirements</h3></div>
          <div className="orbitz-lead-section-grid"><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Destination</label>
            <input className={fieldClass} name="destination" value={formData.destination} onChange={updateField} placeholder="e.g. Bali" />
          </div><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Preferred Month</label>
            <input className={fieldClass} type="text" name="preferredMonth" value={formData.preferredMonth || ""} onChange={updateField} placeholder="e.g. October 2026" />
          </div><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Travel From</label>
            <input className={fieldClass} type="date" name="travelFrom" value={formData.travelFrom} onChange={updateField} />
          </div><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Travel To</label>
            <input className={fieldClass} type="date" name="travelTo" value={formData.travelTo} onChange={updateField} />
          </div><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Adults</label>
            <input className={fieldClass} type="number" name="adults" value={formData.adults} onChange={updateField} />
          </div><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Children</label>
            <input className={fieldClass} type="number" name="children" value={formData.children} onChange={updateField} />
          </div><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Estimated Budget</label>
            <input className={fieldClass} name="budget" value={formData.budget} onChange={updateField} placeholder="Optional" />
          </div></div>
          <div className="orbitz-lead-merged-notes-heading"><span>REQUIREMENTS &amp; NOTES</span><small>Additional preferences and internal remarks</small></div>
          <div className="orbitz-lead-section-grid orbitz-lead-merged-notes-grid">
            <div className="orbitz-lead-field-wrap">
              <label className={labelClass}>Requirement</label>
              <textarea className={fieldClass} name="requirement" value={formData.requirement} onChange={updateField} placeholder="Travel requirement" rows={3} />
            </div>
            <div className="orbitz-lead-field-wrap">
              <label className={labelClass}>Notes</label>
              <textarea className={fieldClass} name="notes" value={formData.notes} onChange={updateField} placeholder="Internal notes" rows={3} />
            </div>
          </div>
        </section><section className={`orbitz-lead-section-card orbitz-lead-section-follow`}>
          <div className="orbitz-lead-section-heading"><span className="orbitz-lead-section-number">04</span><h3>Follow-up & Assignment</h3></div>
          <div className="orbitz-lead-section-grid"><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Assigned To</label>
            <input className={fieldClass} name="assignedTo" value={formData.assignedTo} onChange={updateField} placeholder="Orbitz staff" />
          </div><div className="orbitz-lead-field-wrap">
            <label className={labelClass}>Next Follow-up</label>
            <input className={fieldClass} type="date" name="nextFollowUp" value={formData.nextFollowUp} onChange={updateField} />
          </div></div>
        </section></div>
          <LiveDestinationExplorer
            destination={formData.destination}
            formData={formData}
            onDestinationSnapshotChange={onDestinationSnapshotChange}
          />
          <div className="orbitz-lead-form-actions orbitz-lead-form-actions-wide">
            <button type="button" onClick={onClose} className="orbitz-lead-btn orbitz-lead-btn-cancel">Cancel</button>
            <button type="button" disabled={saving} onClick={handleCreateLead} className="orbitz-lead-btn orbitz-lead-btn-save">
              {saving ? "Saving..." : "Save Lead"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
