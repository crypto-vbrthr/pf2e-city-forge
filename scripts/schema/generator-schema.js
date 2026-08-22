import { SETTLEMENT_CLIMATE_ZONES } from "./climate-schema.js";

export const GENERATOR_TEMPLATE_IDS = Object.freeze([
  "balanced",
  "frontier",
  "agricultural",
  "trade",
  "fortified",
  "port",
  "religious",
  "arcane",
  "mining",
  "metropolis"
]);

export const GENERATOR_TERRAINS = Object.freeze([
  "plains",
  "forest",
  "hills",
  "mountain",
  "coast",
  "river",
  "swamp",
  "desert",
  "tundra",
  "urban",
  "other"
]);

export const GENERATOR_DEFAULTS = Object.freeze({
  templateId: "builtin:balanced",
  name: "",
  region: "",
  type: "village",
  level: 3,
  population: 240,
  climate: "temperate",
  terrain: "plains",
  seed: "city-forge",
  includePlaces: true,
  includePolitics: true,
  includeEconomy: true,
  includeFeatures: true
});

export const GENERATOR_TYPE_RANGES = Object.freeze({
  hamlet: Object.freeze({ level: [0, 1], population: [20, 90] }),
  village: Object.freeze({ level: [2, 4], population: [90, 650] }),
  town: Object.freeze({ level: [5, 7], population: [650, 6500] }),
  metropolis: Object.freeze({ level: [8, 15], population: [6500, 80000] })
});

export function normalizeGeneratorOptions(input = {}) {
  const source = input && typeof input === "object" ? input : {};
  const type = Object.hasOwn(GENERATOR_TYPE_RANGES, source.type)
    ? source.type
    : GENERATOR_DEFAULTS.type;

  const ranges = GENERATOR_TYPE_RANGES[type];
  return {
    templateId: String(source.templateId ?? GENERATOR_DEFAULTS.templateId).trim() || GENERATOR_DEFAULTS.templateId,
    name: String(source.name ?? "").trim(),
    region: String(source.region ?? "").trim(),
    type,
    level: clampInt(source.level, 0, 25, midpoint(ranges.level)),
    population: clampInt(source.population, 0, 10_000_000, midpoint(ranges.population)),
    climate: SETTLEMENT_CLIMATE_ZONES.includes(source.climate) ? source.climate : "",
    terrain: String(source.terrain ?? GENERATOR_DEFAULTS.terrain).trim() || "other",
    seed: String(source.seed ?? GENERATOR_DEFAULTS.seed).trim() || GENERATOR_DEFAULTS.seed,
    includePlaces: source.includePlaces !== false,
    includePolitics: source.includePolitics !== false,
    includeEconomy: source.includeEconomy !== false,
    includeFeatures: source.includeFeatures !== false
  };
}

export function suggestGeneratorValues({
  type = "village",
  seed = "city-forge",
  levelRange = null,
  populationRange = null
} = {}) {
  const ranges = GENERATOR_TYPE_RANGES[type] ?? GENERATOR_TYPE_RANGES.village;
  const random = seededRandom(seed);
  const levels = levelRange ?? ranges.level;
  const populations = populationRange ?? ranges.population;

  return {
    level: randomInt(random, levels[0], levels[1]),
    population: randomInt(random, populations[0], populations[1])
  };
}

export function seededRandom(seed) {
  let h = 2166136261 >>> 0;
  for (const char of String(seed ?? "")) {
    h ^= char.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6D2B79F5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInt(random, min, max) {
  const low = Math.min(min, max);
  const high = Math.max(min, max);
  return low + Math.floor(random() * (high - low + 1));
}

function midpoint(range) {
  return Math.round((range[0] + range[1]) / 2);
}

function clampInt(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, Math.round(number)));
}
