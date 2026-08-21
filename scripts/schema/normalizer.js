import { RARITY_MODES, SETTLEMENT_TYPES, createDefaultSettlement } from "./settlement-schema.js";
import { SCHEMA_VERSION } from "../constants.js";

const STATE_VALUES = new Set(["very-poor", "poor", "normal", "good", "very-good"]);
const SIMPLE_STATE_VALUES = new Set(["poor", "normal", "good"]);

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
  identity.image = string(identity.image);

  const population = normalized.definition.population;
  population.total = Math.max(0, int(population.total, 0));
  population.languages = cleanStringArray(population.languages);
  population.religions = normalizeNamedEntries(population.religions);
  population.ancestries = normalizeNamedEntries(population.ancestries);
  population.notes = string(population.notes);

  normalized.definition.governance.form = string(normalized.definition.governance.form).trim();
  normalized.definition.governance.description = string(normalized.definition.governance.description);

  normalized.definition.threats = normalizeThreats(normalized.definition.threats);

  const economy = normalized.definition.economy;
  economy.baseLevel.mode = economy.baseLevel.mode === "fixed" ? "fixed" : "settlement";
  economy.baseLevel.value = economy.baseLevel.mode === "fixed" ? clampInt(economy.baseLevel.value, 0, 25) : null;
  economy.wealth = string(economy.wealth || "normal");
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
    const value = normalized.state[key];
    normalized.state[key] = STATE_VALUES.has(value) ? value : SIMPLE_STATE_VALUES.has(value) ? value : "normal";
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

  return { valid: errors.length === 0, errors, warnings, settlement };
}

function normalizeNamedEntries(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => {
    if (typeof entry === "string") return { id: entry, name: entry };
    return { ...entry, id: string(entry?.id || entry?.name).trim(), name: string(entry?.name || entry?.id).trim() };
  }).filter((entry) => entry.id || entry.name);
}

function normalizeThreats(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => {
    if (typeof entry === "string") return { id: entry.toLowerCase().replace(/\s+/g, "-"), name: entry, description: "" };
    return {
      id: string(entry?.id || entry?.name).trim(),
      name: string(entry?.name || entry?.id).trim(),
      description: string(entry?.description)
    };
  }).filter((entry) => entry.id || entry.name);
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
