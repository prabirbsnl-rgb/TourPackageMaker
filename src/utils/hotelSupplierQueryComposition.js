/**
 * Common Query composition helpers.
 * Each accommodation category owns an independent set of requirements for
 * Accommodation, Transport, Activities and Other Ground Services. Standalone
 * service enquiries are deliberately stored outside accommodation blocks.
 */
export const COMMON_QUERY_SERVICE_KEYS = [
  "Transport / Transfers",
  "Activities / Sightseeing",
  "Other Ground Services",
];

const cleanKey = (value) => String(value || "").trim().toLocaleLowerCase();
const makeId = (category) => `${String(category || "accommodation").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const cloneRecord = (value) => value && typeof value === "object" && !Array.isArray(value) ? { ...value } : {};

export function createAccommodationEnquiryBlock(category, seed = {}) {
  return {
    id: seed.id || makeId(category),
    category: String(category || "").trim(),
    accommodationRequirements: cloneRecord(seed.accommodationRequirements),
    serviceRequirements: Object.fromEntries(COMMON_QUERY_SERVICE_KEYS.map((key) => [
      key,
      cloneRecord(seed.serviceRequirements?.[key]),
    ])),
  };
}

export function createStandaloneServiceEnquiries(seed = {}) {
  return Object.fromEntries(COMMON_QUERY_SERVICE_KEYS.map((key) => [key, cloneRecord(seed[key])]));
}

/** Keep selected categories in the requested order, preserving their saved values. */
export function syncAccommodationEnquiryBlocks(blocks, selectedCategories = []) {
  const existing = new Map((Array.isArray(blocks) ? blocks : []).map((block) => [cleanKey(block.category), block]));
  const seen = new Set();
  return selectedCategories.map((category) => {
    const label = String(category || "").trim();
    const key = cleanKey(label);
    if (!key || seen.has(key)) return null;
    seen.add(key);
    return existing.has(key) ? existing.get(key) : createAccommodationEnquiryBlock(label);
  }).filter(Boolean);
}

/** Update a field without mutating another category or another service block. */
export function updateAccommodationEnquiryBlock(blocks, category, section, field, value) {
  const current = Array.isArray(blocks) ? blocks : [];
  const targetKey = cleanKey(category);
  const found = current.find((item) => cleanKey(item.category) === targetKey);
  const block = found || createAccommodationEnquiryBlock(category);
  let updated;
  if (section === "accommodation") {
    updated = { ...block, accommodationRequirements: { ...cloneRecord(block.accommodationRequirements), [field]: value } };
  } else if (COMMON_QUERY_SERVICE_KEYS.includes(section)) {
    updated = { ...block, serviceRequirements: {
      ...createStandaloneServiceEnquiries(block.serviceRequirements),
      [section]: { ...cloneRecord(block.serviceRequirements?.[section]), [field]: value },
    } };
  } else {
    throw new Error(`Unsupported Common Query requirement section: ${section}`);
  }
  return found ? current.map((item) => cleanKey(item.category) === targetKey ? updated : item) : [...current, updated];
}

export function updateStandaloneServiceEnquiry(standalone, serviceKey, field, value) {
  if (!COMMON_QUERY_SERVICE_KEYS.includes(serviceKey)) throw new Error(`Unsupported standalone service: ${serviceKey}`);
  return {
    ...createStandaloneServiceEnquiries(standalone),
    [serviceKey]: { ...cloneRecord(standalone?.[serviceKey]), [field]: value },
  };
}

/**
 * Return only blocks relevant to a supplier. For accommodation suppliers,
 * category matching is exact (case-insensitive). Non-accommodation services
 * are included only when explicitly listed in supplierMatchedServiceKeys.
 */
export function buildSupplierApplicableRequirementBlocks(
  blocks,
  supplierMatchedAccommodationTypes = [],
  supplierMatchedServiceKeys = [],
) {
  const matchedAccommodation = new Set((supplierMatchedAccommodationTypes || []).map(cleanKey));
  const matchedServices = new Set((supplierMatchedServiceKeys || []).map(cleanKey));
  return (Array.isArray(blocks) ? blocks : [])
    .filter((block) => matchedAccommodation.has(cleanKey(block.category)))
    .map((block) => ({
      ...block,
      serviceRequirements: Object.fromEntries(COMMON_QUERY_SERVICE_KEYS
        .filter((key) => matchedServices.has(cleanKey(key)))
        .map((key) => [key, cloneRecord(block.serviceRequirements?.[key])])),
    }));
}

/** Build an isolated snapshot for history/message generation; never return live state references. */
export function buildCommonQueryRequirementsSnapshot(blocks, standalone) {
  return {
    accommodationBlocks: (Array.isArray(blocks) ? blocks : []).map((block) => ({
      id: block.id,
      category: block.category,
      accommodationRequirements: cloneRecord(block.accommodationRequirements),
      serviceRequirements: createStandaloneServiceEnquiries(block.serviceRequirements),
    })),
    standaloneServices: createStandaloneServiceEnquiries(standalone),
  };
}
