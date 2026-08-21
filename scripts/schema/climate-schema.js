export const SETTLEMENT_CLIMATE_ZONES = Object.freeze([
  "temperate",
  "mediterranean",
  "coastal",
  "arctic",
  "desert",
  "tropical",
  "mountain",
  "swamp",
  "magical"
]);

const CLIMATE_ALIASES = Object.freeze({
  temperate: Object.freeze([
    "temperate", "temperiert", "gemassigt", "gemaessigt", "mild", "moderate climate"
  ]),
  mediterranean: Object.freeze([
    "mediterranean", "mediterran", "mediterranes klima", "mediterranean climate"
  ]),
  coastal: Object.freeze([
    "coastal", "coast", "coastline", "maritime", "maritim", "kuste", "kueste",
    "kustenklima", "kuestenklima", "seaside"
  ]),
  arctic: Object.freeze([
    "arctic", "arktisch", "polar", "subarctic", "subarktisch", "tundra"
  ]),
  desert: Object.freeze([
    "desert", "wuste", "wueste", "arid", "arid climate", "trockenwuste", "trocken"
  ]),
  tropical: Object.freeze([
    "tropical", "tropisch", "rainforest", "regenwald", "humid tropical", "feuchttropisch"
  ]),
  mountain: Object.freeze([
    "mountain", "mountains", "mountainous", "gebirge", "bergland", "alpine", "alpin",
    "highlands", "hochgebirge"
  ]),
  swamp: Object.freeze([
    "swamp", "swampy", "marsh", "marshland", "wetland", "sumpf", "moor", "feuchtgebiet"
  ]),
  magical: Object.freeze([
    "magical", "magic", "magisch", "unnatural", "unwirklich", "planar", "anomalous"
  ])
});

export function normalizeSettlementClimate(value, legacyValue = "") {
  const raw = String(value ?? "").trim();
  const existingLegacy = String(legacyValue ?? "").trim();

  if (!raw) {
    return {
      climate: "",
      climateLegacy: existingLegacy
    };
  }

  if (SETTLEMENT_CLIMATE_ZONES.includes(raw)) {
    return {
      climate: raw,
      climateLegacy: ""
    };
  }

  const normalized = normalizeText(raw);
  for (const [zone, aliases] of Object.entries(CLIMATE_ALIASES)) {
    if (aliases.some((alias) => normalizeText(alias) === normalized)) {
      return {
        climate: zone,
        climateLegacy: ""
      };
    }
  }

  return {
    climate: "",
    climateLegacy: raw || existingLegacy
  };
}

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("ß", "ss")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
