/**
 * Import reviewed airport gateway priorities into Firestore.
 * Run with GOOGLE_APPLICATION_CREDENTIALS and FIREBASE_PROJECT_ID set.
 * This is an administrative import; never expose service-account credentials
 * to the browser or commit them to the repository.
 */
import { readFile } from "node:fs/promises";
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || "orbitzquote";
const COLLECTION = "airportGatewayPriorities";
const BATCH_SIZE = 400;
const sourcePath = new URL("../data/airportGatewayPriorities.json", import.meta.url);

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  throw new Error("Set GOOGLE_APPLICATION_CREDENTIALS to a Firebase service-account JSON path before importing.");
}

initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
const db = getFirestore();
const rules = JSON.parse(await readFile(sourcePath, "utf8"));
if (!Array.isArray(rules)) throw new Error("Gateway priority data must be a JSON array.");

let batch = db.batch();
let pending = 0;
let imported = 0;
for (const rule of rules) {
  if (!rule.id || !rule.countryCode || !["country", "city", "metro"].includes(rule.scope)) {
    throw new Error(`Invalid gateway priority record: ${JSON.stringify(rule)}`);
  }
  if (!Array.isArray(rule.airportRanks) || !rule.airportRanks.length) {
    throw new Error(`Gateway priority ${rule.id} has no airportRanks.`);
  }
  const { id, ...data } = rule;
  batch.set(db.collection(COLLECTION).doc(id), {
    ...data,
    countryCode: String(data.countryCode).toLowerCase(),
    updatedAt: new Date().toISOString(),
    source: "Orbitz reviewed gateway priority"
  }, { merge: true });
  pending += 1;
  imported += 1;
  if (pending >= BATCH_SIZE) {
    await batch.commit();
    batch = db.batch();
    pending = 0;
  }
}
if (pending) await batch.commit();
console.log(`Complete. ${imported} gateway priority records imported to ${COLLECTION}.`);
