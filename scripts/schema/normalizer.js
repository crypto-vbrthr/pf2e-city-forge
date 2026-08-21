import {
  RARITY_MODES,
  RELIGION_STATUSES,
  SETTLEMENT_TYPES,
  WEALTH_LEVELS,
  createAuthority,
  createDefaultSettlement,
  createId
} from "./settlement-schema.js";
import { SCHEMA_VERSION } from "../constants.js";

const STATE_VALUES = new Set(["very-poor", "poor", "normal", "good", "very-good"]);

export function normalizeSettlement(input = {}) {
  const normalized = createDefaultSettlement(input);
  normalized.schemaVersion = SCHEMA_VERSION;
  normalized.revision = positiveInt(normalized.revision, 1);

  const identity = normalized.definition.identity;
  identity.name = string(identity.name).trim();
  identity.level = clampInt(identity.level, 0, 25);
  identity.type = SETTLEMENT_TYPES[identity.type] ? identity.type : "hamlet";
  identity.traits = cleanStringArray(identity.traits);
  identity.aliases = cleanStringArray(identity.aliases);
  identity.description = string(identity.description);
  identity.image = string(identity.image).trim();

  const geography = normalized.definition.geography;
  geography.region = string(geography.region).trim();
  geography.terrain = string(geography.terrain).trim();
  geography.climate = string(geography.climate).trim();
  geography.notes = string(geography.notes);

  const population = normalized.definition.population;
  population.total = Math.max(0, int(population.total, 0));
  population.languages = cleanStringArray(population.languages);
  population.religions = normalizeReligions(population.religions);
  population.ancestries = normalizeAncestries(population.ancestries);
  population.notes = string(population.notes);

  const governance = normalized.definition.governance;
  governance.form = string(governance.form).trim();
  governance.publicAuthority = normalizeAuthority(governance.publicAuthority);
  governance.hiddenAuthority = normalizeAuthority(governance.hiddenAuthority);
  governance.description = string(governance.description);

  normalized.definition.threats = normalizeThreats(normalized.definition.threats);

  const economy = normalized.definition.economy;
  economy.baseLevel.mode = economy.baseLevel.mode === "fixed" ? "fixed" : "settlement";
  economy.baseLevel.value = economy.baseLevel.mode === "fixed" ? clampInt(economy.baseLevel.value, 0, 25) : null;
  economy.wealth = WEALTH_LEVELS.includes(economy.wealth) ? economy.wealth : "normal";
  economy.industries = cleanStringArray(economy.industries);
  economy.imports = cleanStringArray(economy.imports);
  economy.exports = cleanStringArray(economy.exports);
  economy.notes = string(economy.notes);

  for (const rarity of ["common", "uncommon", "rare", "unique"]) {
    economy.availability[rarity] = RARITY_MODES.includes(economy.availability[rarity])
      ? economy.availability[rarity]
      : rarity === "common" ? "available" : rarity === "uncommon" ? "restricted" : "unavailable";
  }

  const spellcasting = economy.services.spellcasting;
  spellcasting.mode = spellcasting.mode === "fixed" ? "fixed" : "derived";
  spellcasting.enabled = spellcasting.enabled !== false;
  spellcasting.maxRank = spellcasting.mode === "fixed" ? clampInt(spellcasting.maxRank, 0, 10) : null;

  for (const key of ["prosperity", "supply", "security", "order", "mood", "health"]) {
    normalized.state[key] = STATE_VALUES.has(normalized.state[key]) ? normalized.state[key] : "normal";
  }

  normalized.links.sceneUuids = cleanStringArray(normalized.links.sceneUuids);
  normalized.links.campaignIds = cleanStringArray(normalized.links.campaignIds);
  normalized.links.journalUuid = normalized.links.journalUuid ? string(normalized.links.journalUuid) : null;
  return normalized;
}

export function validateSettlement(input) {
  const settlement = normalizeSettlement(input);
  const errors = [];
  const warnings = [];

  if (!settlement.definition.identity.name) errors.push({ path: "definition.identity.name", code: "name-required" });

  const type = SETTLEMENT_TYPES[settlement.definition.identity.type];
  const level = settlement.definition.identity.level;
  if (level < type.min || (type.max !== null && level > type.max)) {
    warnings.push({
      path: "definition.identity.level",
      code: "unusual-level-for-type",
      expected: { min: type.min, max: type.max },
      actual: level
    });
  }

  const ancestryPercent = settlement.definition.population.ancestries
    .reduce((sum, entry) => sum + (entry.percentage ?? 0), 0);
  if (ancestryPercent > 100) {
    warnings.push({
      path: "definition.population.ancestries",
      code: "ancestry-percent-over-100",
      actual: ancestryPercent
    });
  }

  return { valid: errors.length === 0, errors, warnings, settlement };
}

function normalizeAuthority(value) {
  if (!value) return createAuthority();
  if (typeof value === "string") return createAuthority({ name: value.trim() });
  return createAuthority({
    name: string(value.name).trim(),
    title: string(value.title).trim(),
    uuid: value.uuid ? string(value.uuid).trim() : null
  });
}

function normalizeAncestries(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => {
    if (typeof entry === "string") {
      const name = entry.trim();
      return { id: slugOrId(name, "ancestry"), name, percentage: null };
    }
    const name = string(entry?.name || entry?.id).trim();
    const percentage = optionalClampInt(entry?.percentage, 0, 100);
    return {
      ...entry,
      id: string(entry?.id).trim() || slugOrId(name, "ancestry"),
      name,
      percentage
    };
  }).filter((entry) => entry.id || entry.name);
}

function normalizeReligions(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => {
    if (typeof entry === "string") {
      const name = entry.trim();
      return { id: slugOrId(name, "religion"), name, status: "common" };
    }
    const name = string(entry?.name || entry?.id).trim();
    return {
      ...entry,
      id: string(entry?.id).trim() || slugOrId(name, "religion"),
      name,
      status: RELIGION_STATUSES.includes(entry?.status) ? entry.status : "common"
    };
  }).filter((entry) => entry.id || entry.name);
}

function normalizeThreats(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => {
    if (typeof entry === "string") {
      const name = entry.trim();
      return { id: slugOrId(name, "threat"), name, description: "" };
    }
    const name = string(entry?.name || entry?.id).trim();
    return {
      ...entry,
      id: string(entry?.id).trim() || slugOrId(name, "threat"),
      name,
      description: string(entry?.description)
    };
  }).filter((entry) => entry.id || entry.name);
}

function slugOrId(value, prefix) {
  const slug = string(value).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug || createId(prefix);
}

function cleanStringArray(value) {
  const list = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  return [...new Set(list.map((item) => string(item).trim()).filter(Boolean))];
}

function string(value) {
  return value == null ? "" : String(value);
}

function int(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function positiveInt(value, fallback) {
  return Math.max(1, int(value, fallback));
}

function clampInt(value, min, max) {
  return Math.min(max, Math.max(min, int(value, min)));
}

function optionalClampInt(value, min, max) {
  if (value === "" || value == null) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : null;
}
