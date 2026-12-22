/**
 * Import the public-domain OurAirports airports.csv into Firestore.
 *
 * Run with:
 *   GOOGLE_APPLICATION_CREDENTIALS="path/to/service-account.json" npm run import:airports
 *
 * The service-account file is never committed or included in the app ZIP.
 */
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || "orbitzquote";
const SOURCE_URL = "https://davidmegginson.github.io/ourairports-data/airports.csv";
const COLLECTION = "airportMaster";
const BATCH_SIZE = 400;

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  throw new Error("Set GOOGLE_APPLICATION_CREDENTIALS to a Firebase service-account JSON path before importing.");
}

initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
const db = getFirestore();

function parseCsvLine(line) {
  const values = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"' && quoted && line[i + 1] === '"') {
      value += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      values.push(value);
      value = "";
    } else {
      value += char;
    }
  }
  values.push(value);
  return values;
}

function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
  const headers = parseCsvLine(lines.shift());
  return lines.map(line => {
    const values = parseCsvLine(line);
    return Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]));
  });
}

const response = await fetch(SOURCE_URL);
if (!response.ok) throw new Error(`OurAirports download failed: HTTP ${response.status}`);
const csv = await response.text();
const rows = parseCsv(csv);
const importedAt = new Date().toISOString();

// Mark the existing master inactive first. Records present in the new feed are
// reactivated below, so airports removed/closed in the source do not linger.
const existingSnapshot = await db.collection(COLLECTION).get();
let inactiveBatch = db.batch();
let inactivePending = 0;
for (const existingDoc of existingSnapshot.docs) {
  inactiveBatch.set(existingDoc.ref, { active: false }, { merge: true });
  inactivePending += 1;
  if (inactivePending >= BATCH_SIZE) {
    await inactiveBatch.commit();
    inactiveBatch = db.batch();
    inactivePending = 0;
  }
}
if (inactivePending) await inactiveBatch.commit();

const eligible = rows.filter(row => {
  const type = String(row.type || "").toLowerCase();
  const countryCode = String(row.iso_country || "").trim().toLowerCase();
  const lat = Number(row.latitude_deg);
  const lon = Number(row.longitude_deg);
  return ["large_airport", "medium_airport", "small_airport"].includes(type) &&
    countryCode.length === 2 &&
    Number.isFinite(lat) && Number.isFinite(lon) &&
    (String(row.scheduled_service).toLowerCase() === "yes" || Boolean(row.iata_code));
});

console.log(`Downloaded ${rows.length.toLocaleString()} records; importing ${eligible.length.toLocaleString()} public airport records.`);

let batch = db.batch();
let pending = 0;
let imported = 0;

for (const row of eligible) {
  const docId = String(row.ident || row.id || "").trim();
  if (!docId) continue;
  const ref = db.collection(COLLECTION).doc(docId);
  batch.set(ref, {
    source: "OurAirports",
    sourceId: String(row.id || ""),
    ident: String(row.ident || ""),
    name: String(row.name || ""),
    type: String(row.type || ""),
    countryCode: String(row.iso_country || "").toLowerCase(),
    regionCode: String(row.iso_region || ""),
    municipality: String(row.municipality || ""),
    latitudeDeg: Number(row.latitude_deg),
    longitudeDeg: Number(row.longitude_deg),
    iataCode: String(row.iata_code || "").toUpperCase(),
    icaoCode: String(row.icao_code || "").toUpperCase(),
    scheduledService: String(row.scheduled_service || "").toLowerCase() === "yes",
    closed: false,
    active: true,
    importedAt
  }, { merge: true });
  pending += 1;
  imported += 1;
  if (pending >= BATCH_SIZE) {
    await batch.commit();
    batch = db.batch();
    pending = 0;
    console.log(`Imported ${imported.toLocaleString()}…`);
  }
}
if (pending) await batch.commit();

await db.collection("airportMasterMeta").doc("ourAirports").set({
  source: "OurAirports",
  sourceUrl: SOURCE_URL,
  importedAt,
  importedCount: imported,
  sourceRecordCount: rows.length,
  filter: "large/medium/small airports with scheduled service or IATA code"
}, { merge: true });

console.log(`Complete. ${imported.toLocaleString()} airport records imported to ${COLLECTION}.`);
