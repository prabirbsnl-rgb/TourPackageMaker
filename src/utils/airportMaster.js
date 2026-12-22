import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase";

const AIRPORTS_COLLECTION = "airportMaster";
const PRIORITIES_COLLECTION = "airportGatewayPriorities";
const airportCache = new Map();
const priorityCache = new Map();
const PRIORITY_CACHE_TTL_MS = 120000;

const toRadians = value => value * Math.PI / 180;

export function distanceKmBetween(lat1, lon1, lat2, lon2) {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getPlaceAddress(place) {
  return place?.address && typeof place.address === "object" ? place.address : {};
}

function getPlaceCountryCode(place) {
  const address = getPlaceAddress(place);
  return String(address.countryCode || address.country_code || place?.countryCode || "")
    .trim().toLowerCase();
}

function getLocalityTokens(place) {
  const address = getPlaceAddress(place);
  const keys = [
    "city", "town", "village", "municipality", "hamlet", "suburb",
    "city_district", "county", "state_district", "district", "borough",
    "neighbourhood", "neighborhood", "locality"
  ];
  const values = keys.map(key => address[key]).filter(Boolean);
  if (place?.name) values.push(place.name);
  if (place?.display_name) values.push(...String(place.display_name).split(",").slice(0, 4));
  if (place?.displayName) values.push(...String(place.displayName).split(",").slice(0, 4));
  return [...new Set(values.map(normalizeText).filter(Boolean))];
}

function localityMatchesRule(placeTokens, ruleTokens) {
  return ruleTokens.some(ruleToken => {
    const target = normalizeText(ruleToken);
    if (!target) return false;
    return placeTokens.some(token => token === target ||
      (target.length >= 5 && (` ${token} `).includes(` ${target} `)));
  });
}

function isCountryLevelPlace(place) {
  const address = getPlaceAddress(place);
  const localityKeys = [
    "city", "town", "village", "municipality", "hamlet", "suburb",
    "city_district", "locality", "neighbourhood", "neighborhood"
  ];
  const hasLocality = localityKeys.some(key => String(address[key] || "").trim());
  const firstName = normalizeText(place?.name || String(place?.display_name || place?.displayName || "").split(",")[0]);
  const countryName = normalizeText(address.country || "");
  return !hasLocality && (!firstName || firstName === countryName);
}

function normalizeAirport(record, place) {
  const lat = Number(record.latitudeDeg);
  const lon = Number(record.longitudeDeg);
  if (!record.name || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const type = String(record.type || "").toLowerCase();
  if (!["large_airport", "medium_airport", "small_airport"].includes(type)) return null;
  if (record.closed === true || record.active === false) return null;
  const iata = String(record.iataCode || "").toUpperCase();
  const km = distanceKmBetween(Number(place.lat), Number(place.lon), lat, lon);
  return {
    id: record.id || record.ident || "",
    name: record.name,
    municipality: String(record.municipality || ""),
    iata,
    icao: String(record.icaoCode || "").toUpperCase(),
    lat,
    lon,
    km: Math.round(km * 10) / 10,
    scheduledService: record.scheduledService === true,
    type,
    countryCode: String(record.countryCode || "").toLowerCase(),
    source: "OurAirports"
  };
}

function fallbackAirportScore(airport) {
  const typeScore = airport.type === "large_airport" ? 300 :
    airport.type === "medium_airport" ? 200 : 100;
  return (airport.scheduledService ? 10000 : 0) +
    (airport.iata ? 1500 : 0) + typeScore;
}

async function getCountryAirports(countryCode) {
  if (airportCache.has(countryCode)) return airportCache.get(countryCode);
  const airportQuery = query(
    collection(db, AIRPORTS_COLLECTION),
    where("countryCode", "==", countryCode)
  );
  const snapshot = await getDocs(airportQuery);
  const records = snapshot.docs
    .map(item => ({ id: item.id, ...item.data() }))
    .filter(item => item.active !== false);
  airportCache.set(countryCode, records);
  return records;
}

async function getCountryPriorities(countryCode) {
  const cached = priorityCache.get(countryCode);
  if (cached && Date.now() - cached.loadedAt < PRIORITY_CACHE_TTL_MS) return cached.records;
  const priorityQuery = query(
    collection(db, PRIORITIES_COLLECTION),
    where("countryCode", "==", countryCode)
  );
  const snapshot = await getDocs(priorityQuery);
  const records = snapshot.docs
    .map(item => ({ id: item.id, ...item.data() }))
    .filter(item => item.active !== false);
  priorityCache.set(countryCode, { records, loadedAt: Date.now() });
  return records;
}

function getPriorityRank(airport, priorities, place, countryLevel) {
  let bestRank = Number.POSITIVE_INFINITY;
  const localityTokens = getLocalityTokens(place);

  for (const rule of priorities) {
    const scope = String(rule.scope || "").toLowerCase();
    let matches = false;
    if (scope === "country") {
      matches = countryLevel;
    } else if (scope === "city" || scope === "metro") {
      const ruleTokens = Array.isArray(rule.localityTokens) ? rule.localityTokens : [];
      matches = !countryLevel && localityMatchesRule(localityTokens, ruleTokens);
    }
    if (!matches) continue;

    const airportRanks = Array.isArray(rule.airportRanks) ? rule.airportRanks : [];
    const entry = airportRanks.find(item =>
      String(item.iata || "").toUpperCase() === airport.iata && airport.iata
    );
    if (entry) {
      const rank = Number(entry.rank);
      if (Number.isFinite(rank)) bestRank = Math.min(bestRank, rank);
    }
  }
  return bestRank;
}

/**
 * Finds passenger-oriented airports from the Firestore OurAirports master.
 * Optional gateway priority documents in airportGatewayPriorities can promote
 * verified national gateways or city/metro airports without app-code changes.
 */
export async function findNearestPassengerAirports(place, { limit = 8 } = {}) {
  const lat = Number(place?.lat);
  const lon = Number(place?.lon);
  const countryCode = getPlaceCountryCode(place);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error("Valid location coordinates are required for airport lookup.");
  }
  if (!countryCode) {
    throw new Error("The location country could not be identified. Refresh the destination information and try again.");
  }

  const countryLevel = isCountryLevelPlace(place);
  const [records, priorities] = await Promise.all([
    getCountryAirports(countryCode),
    getCountryPriorities(countryCode)
  ]);

  const airports = records
    .map(record => normalizeAirport(record, { lat, lon }))
    .filter(airport => airport && airport.scheduledService)
    .map(airport => ({
      ...airport,
      gatewayRank: getPriorityRank(airport, priorities, place, countryLevel)
    }))
    .sort((a, b) => {
      const aHasPriority = Number.isFinite(a.gatewayRank);
      const bHasPriority = Number.isFinite(b.gatewayRank);
      if (aHasPriority !== bHasPriority) return Number(bHasPriority) - Number(aHasPriority);
      if (aHasPriority && a.gatewayRank !== b.gatewayRank) return a.gatewayRank - b.gatewayRank;
      if (Boolean(a.iata) !== Boolean(b.iata)) return Number(Boolean(b.iata)) - Number(Boolean(a.iata));
      if (Math.abs(a.km - b.km) > 1) return a.km - b.km;
      return fallbackAirportScore(b) - fallbackAirportScore(a);
    });

  if (!records.length) {
    throw new Error(`No airport records are available for ${countryCode.toUpperCase()}. Import or update the OurAirports master dataset first.`);
  }
  if (!airports.length) {
    throw new Error(`No scheduled-service airport records are available for ${countryCode.toUpperCase()}. The estimate is withheld rather than selecting a private or general-aviation airfield.`);
  }
  return airports.slice(0, Math.max(1, Number(limit) || 8));
}

export async function findNearestPassengerAirport(place) {
  const candidates = await findNearestPassengerAirports(place, { limit: 8 });
  return candidates[0] || null;
}

export function clearAirportMasterCache() {
  airportCache.clear();
  priorityCache.clear();
}
