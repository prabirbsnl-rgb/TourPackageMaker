import { collection, doc, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";

const COLLECTION = "otherAccommodationTemplates";

export function subscribeOtherAccommodationTemplates(onRows, onError) {
  const q = query(collection(db, COLLECTION), orderBy("accommodationType"));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      onRows(rows);
    },
    (error) => onError?.(error)
  );
}

export async function saveOtherAccommodationTemplate(template, actor = "Unknown user") {
  const id = String(template?.id || "").trim();
  const accommodationType = String(template?.accommodationType || "").trim();
  if (!id || !accommodationType) throw new Error("Template ID and accommodation type are required.");

  const ref = doc(db, COLLECTION, id);
  const payload = {
    ...template,
    id,
    accommodationType, // Preserve the exact saved display spelling.
    fields: Array.isArray(template.fields) ? template.fields : [],
    isActive: template.isActive !== false,
    updatedAt: serverTimestamp(),
    updatedBy: actor,
  };
  delete payload.optionsText;

  // Merge preserves original creation metadata on edits.
  await setDoc(ref, {
    ...payload,
    createdAt: template.createdAt || serverTimestamp(),
    createdBy: template.createdBy || actor,
  }, { merge: true });
}

export async function setOtherAccommodationTemplateActiveStatus(id, isActive, actor = "Unknown user") {
  if (!id) throw new Error("Template ID is required.");
  await updateDoc(doc(db, COLLECTION, id), {
    isActive: !!isActive,
    updatedAt: serverTimestamp(),
    updatedBy: actor,
  });
}
