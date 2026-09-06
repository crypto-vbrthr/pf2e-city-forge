import {
  RARITY_MODES,
  RELIGION_STATUSES,
  SETTLEMENT_TYPES,
  WEALTH_LEVELS,
  createAuthority,
  createDefaultSettlement,
  createId
} from "./settlement-schema.js";
import {
  ACCESS_GRANTS,
  FEATURE_TYPES,
  MARKET_RULE_EFFECT_TYPES,
  MARKET_SOURCE_KINDS,
  createAccessRule,
  createMarketRule,
  createMarketSelector,
  createSettlementFeature,
  createSpecialMarket
} from "./economy-rules.js";
import { SCHEMA_VERSION } from "../constants.js";
import {
  normalizeAncestrySlug,
  normalizeAncestrySource,
  parsePopulationPercentage
} from "./population-utils.js";
import {
  DISTRICT_TYPES,
  LOCATION_TYPES,
  NPC_IMPORTANCE,
  createDistrict,
  createLocation,
  createNpcLink
} from "./location-schema.js";
import { normalizeSettlementClimate } from "./climate-schema.js";
import {
  FACTION_INFLUENCE_SHIFTS,
  STATE_CONDITION_SEVERITIES,
  STATE_CONDITION_TYPES,
  STATE_DIMENSIONS,
  STATE_LEVELS,
  createDimensionEffects,
  createFactionStateModifier,
  createStateCondition
} from "./state-schema.js";
import {
  BUREAUCRACY_LEVELS,
  CORRUPTION_LEVELS,
  FACTION_INFLUENCE,
  FACTION_STANCES,
  FACTION_TYPES,
  FACTION_VISIBILITY,
  GOVERNANCE_LEGITIMACY,
  LAW_CATEGORIES,
  LAW_COMPLEXITY,
  LAW_DOCUMENTATION,
  LAW_STATUS,
  PUNISHMENT_SEVERITY,
  SECURITY_COMPETENCE,
  SECURITY_READINESS,
  SECURITY_TYPES,
  createFaction,
  createLaw,
  createPunishment
} from "./politics-schema.js";

const RARITIES = new Set(["common", "uncommon", "rare", "unique"]);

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
  const climate = normalizeSettlementClimate(geography.climate, geography.climateLegacy);
  geography.climate = climate.climate;
  geography.climateLegacy = climate.climateLegacy;
  geography.notes = string(geography.notes);

  const population = normalized.definition.population;
  population.total = Math.max(0, int(population.total, 0));
  population.languages = cleanStringArray(population.languages);
  population.religions = normalizeReligions(population.religions);
  population.ancestries = normalizeAncestries(population.ancestries);
  population.notes = string(population.notes);

  const governance = normalized.definition.governance;
  governance.form = string(governance.form).trim();
  governance.legitimacy = GOVERNANCE_LEGITIMACY.includes(governance.legitimacy) ? governance.legitimacy : "unknown";
  governance.bureaucracy = BUREAUCRACY_LEVELS.includes(governance.bureaucracy) ? governance.bureaucracy : "normal";
  governance.succession = string(governance.succession);
  governance.publicAuthority = normalizeAuthority(governance.publicAuthority);
  governance.hiddenAuthority = normalizeAuthority(governance.hiddenAuthority);
  governance.corruption = normalizeCorruption(governance.corruption);
  governance.description = string(governance.description);

  normalized.definition.threats = normalizeThreats(normalized.definition.threats);
  normalized.definition.features = normalizeFeatures(normalized.definition.features);
  normalized.definition.districts = normalizeDistricts(normalized.definition.districts);
  normalized.definition.locations = normalizeLocations(
    normalized.definition.locations,
    normalized.definition.districts
  );
  normalized.definition.npcs = normalizeNpcLinks(
    normalized.definition.npcs,
    normalized.definition.districts,
    normalized.definition.locations
  );
  normalized.definition.law = normalizeLaw(
    normalized.definition.law,
    normalized.definition.districts
  );
  normalized.definition.security = normalizeSecurity(
    normalized.definition.security,
    normalized.definition.npcs,
    normalized.definition.locations
  );
  normalized.definition.factions = normalizeFactions(
    normalized.definition.factions,
    normalized.definition.npcs,
    normalized.definition.districts,
    normalized.definition.locations
  );

  const economy = normalized.definition.economy;
  economy.baseLevel.mode = economy.baseLevel.mode === "fixed" ? "fixed" : "settlement";
  economy.baseLevel.value = economy.baseLevel.mode === "fixed" ? clampInt(economy.baseLevel.value, 0, 25) : null;
  economy.wealth = WEALTH_LEVELS.includes(economy.wealth) ? economy.wealth : "normal";
  economy.industries = cleanStringArray(economy.industries);
  economy.imports = cleanStringArray(economy.imports);
  economy.exports = cleanStringArray(economy.exports);
  economy.categoryRules = normalizeMarketRules(economy.categoryRules);
  economy.accessRules = normalizeAccessRules(economy.accessRules);
  economy.markets = normalizeMarkets(economy.markets);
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

  for (const key of STATE_DIMENSIONS) {
    normalized.state[key] = STATE_LEVELS.includes(normalized.state[key]) ? normalized.state[key] : "normal";
  }
  normalized.state.conditions = normalizeStateConditions(normalized.state.conditions);
  normalized.state.modifiers = normalizeMarketRules(normalized.state.modifiers);
  normalized.state.accessModifiers = normalizeAccessRules(normalized.state.accessModifiers);
  normalized.state.factionModifiers = normalizeFactionStateModifiers(
    normalized.state.factionModifiers,
    normalized.definition.factions
  );
  normalized.state.activeThreats = normalizeActiveThreats(
    normalized.state.activeThreats,
    normalized.definition.threats
  );
  normalized.state.notes = string(normalized.state.notes);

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

  for (const feature of settlement.definition.features) {
    if (!feature.enabled) continue;
    if (
      feature.type === "artisan-city" &&
      feature.parameters.itemTypes.length === 0 &&
      feature.parameters.categories.length === 0
    ) {
      warnings.push({
        path: `definition.features.${feature.id}`,
        code: "artisan-city-missing-category",
        featureId: feature.id
      });
    }
    if (feature.type === "magical-academy" && feature.parameters.traditions.length === 0) {
      warnings.push({
        path: `definition.features.${feature.id}`,
        code: "magical-academy-missing-tradition",
        featureId: feature.id
      });
    }
  }

  return { valid: errors.length === 0, errors, warnings, settlement };
}

export function normalizeMarketRules(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => {
    const base = createMarketRule(entry && typeof entry === "object" ? entry : {});
    const effectType = MARKET_RULE_EFFECT_TYPES.includes(base.effect?.type)
      ? base.effect.type
      : "levelModifier";

    return {
      ...base,
      id: string(base.id).trim() || createId("market-rule"),
      enabled: base.enabled !== false,
      label: string(base.label).trim(),
      selector: normalizeMarketSelector(base.selector),
      effect: normalizeRuleEffect(effectType, base.effect?.value),
      source: normalizeSource(base.source, "manual")
    };
  });
}

export function normalizeAccessRules(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => {
    const base = createAccessRule(entry && typeof entry === "object" ? entry : {});
    return {
      ...base,
      id: string(base.id).trim() || createId("access-rule"),
      enabled: base.enabled !== false,
      label: string(base.label).trim(),
      selector: normalizeMarketSelector(base.selector),
      grant: ACCESS_GRANTS.includes(base.grant) ? base.grant : "available",
      source: normalizeSource(base.source, "manual")
    };
  });
}

export function normalizeMarketSelector(selector = {}) {
  const base = createMarketSelector(selector && typeof selector === "object" ? selector : {});
  return {
    sourceKinds: cleanStringArray(base.sourceKinds).filter((entry) => MARKET_SOURCE_KINDS.includes(entry)),
    itemTypes: cleanStringArray(base.itemTypes),
    categories: cleanStringArray(base.categories),
    groups: cleanStringArray(base.groups),
    traitsAny: cleanStringArray(base.traitsAny),
    traitsAll: cleanStringArray(base.traitsAll),
    rarities: cleanStringArray(base.rarities).filter((entry) => RARITIES.has(entry)),
    itemUuids: cleanStringArray(base.itemUuids),
    traditions: cleanStringArray(base.traditions),
    slugs: cleanStringArray(base.slugs)
  };
}

export function normalizeFeatures(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => {
    const base = createSettlementFeature(entry && typeof entry === "object" ? entry : {});
    const type = FEATURE_TYPES.includes(base.type) ? base.type : "custom";
    return {
      ...base,
      id: string(base.id).trim() || createId("feature"),
      enabled: base.enabled !== false,
      type,
      name: string(base.name).trim(),
      description: string(base.description),
      parameters: {
        itemTypes: cleanStringArray(base.parameters?.itemTypes),
        categories: cleanStringArray(base.parameters?.categories),
        traditions: cleanStringArray(base.parameters?.traditions),
        religion: string(base.parameters?.religion).trim(),
        grantUncommonAccess: base.parameters?.grantUncommonAccess === true
      }
    };
  });
}

export function normalizeMarkets(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => {
    const base = createSpecialMarket(entry && typeof entry === "object" ? entry : {});
    return {
      ...base,
      id: string(base.id).trim() || createId("market"),
      name: string(base.name).trim(),
      enabled: base.enabled !== false,
      inheritSettlementEconomy: base.inheritSettlementEconomy !== false,
      rules: normalizeMarketRules(base.rules),
      accessRules: normalizeAccessRules(base.accessRules)
    };
  }).filter((entry) => entry.name);
}

function normalizeRuleEffect(type, rawValue) {
  switch (type) {
    case "maxLevel":
      return { type, value: clampInt(rawValue, 0, 30) };
    case "availability":
      return { type, value: RARITY_MODES.includes(rawValue) ? rawValue : "available" };
    case "priceMultiplier":
      return { type, value: clampNumber(rawValue, 0, 10, 1) };
    case "levelModifier":
    default:
      return { type: "levelModifier", value: clampInt(rawValue, -25, 25) };
  }
}

function normalizeSource(value, fallbackType) {
  if (!value || typeof value !== "object") return { type: fallbackType, id: null };
  return {
    type: string(value.type).trim() || fallbackType,
    id: value.id == null ? null : string(value.id).trim() || null,
    ...(value.label == null ? {} : { label: string(value.label).trim() })
  };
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

  return entries
    .flatMap(expandAncestryEntry)
    .map((entry) => {
      if (typeof entry === "string") {
        const name = entry.trim();
        return {
          id: slugOrId(name, "ancestry"),
          name,
          percentage: null,
          source: "custom",
          slug: normalizeAncestrySlug(name),
          uuid: null
        };
      }

      const name = string(entry?.name || entry?.id).trim();
      const percentage = parsePopulationPercentage(entry?.percentage);
      const source = normalizeAncestrySource(entry?.source);
      const slug = source === "other"
        ? "other"
        : normalizeAncestrySlug(entry?.slug || name || entry?.id);
      const uuid = source === "pf2e" && entry?.uuid
        ? string(entry.uuid).trim() || null
        : null;

      return {
        ...entry,
        id: string(entry?.id).trim() || slugOrId(name || slug || source, "ancestry"),
        name,
        percentage,
        source,
        slug,
        uuid
      };
    })
    .filter((entry) => entry.id || entry.name);
}

function expandAncestryEntry(entry) {
  if (typeof entry === "string") {
    const parsed = parseJsonArray(entry);
    return parsed ?? [entry];
  }

  if (!entry || typeof entry !== "object") return [];

  const names = parseJsonArray(entry.name);
  const ids = parseJsonArray(entry.id);
  const percentages = parseJsonArray(entry.percentage);

  // Repair records produced by City Forge 0.3.1 when Foundry collapsed
  // repeated ancestry controls into JSON-encoded array strings.
  if (names) {
    return names.map((name, index) => ({
      ...entry,
      id: ids?.[index] ?? "",
      name,
      percentage: percentages?.[index] ?? null
    }));
  }

  return [entry];
}

function parseJsonArray(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) return null;

  try {
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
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

export function normalizeDistricts(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => {
    const base = createDistrict(entry && typeof entry === "object" ? entry : {});
    return {
      id: string(base.id).trim() || createId("district"),
      name: string(base.name).trim(),
      type: DISTRICT_TYPES.includes(base.type) ? base.type : "other",
      traits: cleanStringArray(base.traits),
      description: string(base.description),
      sceneUuid: nullableString(base.sceneUuid),
      journalUuid: nullableString(base.journalUuid),
      notes: string(base.notes)
    };
  }).filter((entry) => entry.name || entry.description || entry.sceneUuid || entry.journalUuid);
}

export function normalizeLocations(entries, districts = []) {
  if (!Array.isArray(entries)) return [];
  const districtIds = new Set(districts.map((entry) => entry.id));
  return entries.map((entry) => {
    const base = createLocation(entry && typeof entry === "object" ? entry : {});
    const districtId = nullableString(base.districtId);
    return {
      id: string(base.id).trim() || createId("location"),
      name: string(base.name).trim(),
      type: LOCATION_TYPES.includes(base.type) ? base.type : "other",
      districtId: districtId && districtIds.has(districtId) ? districtId : null,
      traits: cleanStringArray(base.traits),
      description: string(base.description),
      sceneUuid: nullableString(base.sceneUuid),
      journalUuid: nullableString(base.journalUuid),
      notes: string(base.notes)
    };
  }).filter((entry) => entry.name || entry.description || entry.sceneUuid || entry.journalUuid);
}

export function normalizeNpcLinks(entries, districts = [], locations = []) {
  if (!Array.isArray(entries)) return [];
  const districtIds = new Set(districts.map((entry) => entry.id));
  const locationById = new Map(locations.map((entry) => [entry.id, entry]));
  return entries.map((entry) => {
    const base = createNpcLink(entry && typeof entry === "object" ? entry : {});
    let locationId = nullableString(base.locationId);
    if (locationId && !locationById.has(locationId)) locationId = null;
    let districtId = nullableString(base.districtId);
    if (locationId) districtId = locationById.get(locationId)?.districtId ?? districtId;
    if (districtId && !districtIds.has(districtId)) districtId = null;
    return {
      id: string(base.id).trim() || createId("npc"),
      actorUuid: nullableString(base.actorUuid),
      role: string(base.role).trim(),
      importance: NPC_IMPORTANCE.includes(base.importance) ? base.importance : "supporting",
      districtId,
      locationId,
      notes: string(base.notes)
    };
  }).filter((entry) => entry.actorUuid || entry.role || entry.notes);
}

export function normalizeLaw(value = {}, districts = []) {
  const source = value && typeof value === "object" ? value : {};
  const districtIds = new Set(districts.map((entry) => entry.id));
  const punishments = normalizePunishments(source.punishments);
  const punishmentIds = new Set(punishments.map((entry) => entry.id));

  return {
    complexity: LAW_COMPLEXITY.includes(source.complexity) ? source.complexity : "normal",
    documentation: LAW_DOCUMENTATION.includes(source.documentation) ? source.documentation : "mixed",
    laws: normalizeLaws(source.laws, districtIds, punishmentIds),
    punishments,
    notes: string(source.notes)
  };
}

export function normalizeSecurity(value = {}, npcLinks = [], locations = []) {
  const source = value && typeof value === "object" ? value : {};
  const npcIds = new Set(npcLinks.map((entry) => entry.id));
  const locationIds = new Set(locations.map((entry) => entry.id));
  const commanderNpcId = nullableString(source.commanderNpcId);
  const headquartersLocationId = nullableString(source.headquartersLocationId);

  return {
    type: SECURITY_TYPES.includes(source.type) ? source.type : "other",
    watchSize: Math.max(0, int(source.watchSize, 0)),
    militiaSize: Math.max(0, int(source.militiaSize, 0)),
    readiness: SECURITY_READINESS.includes(source.readiness) ? source.readiness : "normal",
    competence: SECURITY_COMPETENCE.includes(source.competence) ? source.competence : "ordinary",
    commanderNpcId: commanderNpcId && npcIds.has(commanderNpcId) ? commanderNpcId : null,
    headquartersLocationId: headquartersLocationId && locationIds.has(headquartersLocationId)
      ? headquartersLocationId
      : null,
    fortifications: cleanStringArray(source.fortifications),
    notes: string(source.notes)
  };
}

export function normalizeFactions(entries, npcLinks = [], districts = [], locations = []) {
  if (!Array.isArray(entries)) return [];
  const npcIds = new Set(npcLinks.map((entry) => entry.id));
  const districtIds = new Set(districts.map((entry) => entry.id));
  const locationById = new Map(locations.map((entry) => [entry.id, entry]));

  return entries.map((entry) => {
    if (typeof entry === "string") entry = { name: entry };
    const base = createFaction(entry && typeof entry === "object" ? entry : {});
    let locationId = nullableString(base.locationId);
    if (locationId && !locationById.has(locationId)) locationId = null;

    let districtId = nullableString(base.districtId);
    if (locationId) districtId = locationById.get(locationId)?.districtId ?? districtId;
    if (districtId && !districtIds.has(districtId)) districtId = null;

    const leaderNpcId = nullableString(base.leaderNpcId);

    return {
      id: string(base.id).trim() || createId("faction"),
      name: string(base.name).trim(),
      type: FACTION_TYPES.includes(base.type) ? base.type : "other",
      influence: FACTION_INFLUENCE.includes(base.influence) ? base.influence : "local",
      visibility: FACTION_VISIBILITY.includes(base.visibility) ? base.visibility : "public",
      governmentStance: FACTION_STANCES.includes(base.governmentStance) ? base.governmentStance : "neutral",
      leaderNpcId: leaderNpcId && npcIds.has(leaderNpcId) ? leaderNpcId : null,
      districtId,
      locationId,
      journalUuid: nullableString(base.journalUuid),
      goals: string(base.goals),
      methods: string(base.methods),
      resources: string(base.resources),
      territory: string(base.territory),
      notes: string(base.notes)
    };
  }).filter((entry) =>
    entry.name || entry.journalUuid || entry.goals || entry.methods || entry.notes
  );
}

function normalizeCorruption(value) {
  if (typeof value === "string") {
    return {
      level: CORRUPTION_LEVELS.includes(value) ? value : "unknown",
      notes: ""
    };
  }
  const source = value && typeof value === "object" ? value : {};
  return {
    level: CORRUPTION_LEVELS.includes(source.level) ? source.level : "unknown",
    notes: string(source.notes)
  };
}

function normalizePunishments(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => {
    if (typeof entry === "string") entry = { name: entry };
    const base = createPunishment(entry && typeof entry === "object" ? entry : {});
    return {
      id: string(base.id).trim() || createId("punishment"),
      name: string(base.name).trim(),
      severity: PUNISHMENT_SEVERITY.includes(base.severity) ? base.severity : "moderate",
      description: string(base.description)
    };
  }).filter((entry) => entry.name || entry.description);
}

function normalizeLaws(entries, districtIds, punishmentIds) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => {
    if (typeof entry === "string") entry = { name: entry };
    const base = createLaw(entry && typeof entry === "object" ? entry : {});
    const districtId = nullableString(base.districtId);
    const punishmentId = nullableString(base.punishmentId);
    return {
      id: string(base.id).trim() || createId("law"),
      name: string(base.name).trim(),
      category: LAW_CATEGORIES.includes(base.category) ? base.category : "other",
      status: LAW_STATUS.includes(base.status) ? base.status : "enforced",
      districtId: districtId && districtIds.has(districtId) ? districtId : null,
      punishmentId: punishmentId && punishmentIds.has(punishmentId) ? punishmentId : null,
      description: string(base.description),
      notes: string(base.notes)
    };
  }).filter((entry) => entry.name || entry.description || entry.notes);
}

export function normalizeStateConditions(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => {
    const base = createStateCondition(entry && typeof entry === "object" ? entry : {});
    return {
      id: string(base.id).trim() || createId("state-condition"),
      enabled: base.enabled !== false,
      type: STATE_CONDITION_TYPES.includes(base.type) ? base.type : "custom",
      severity: STATE_CONDITION_SEVERITIES.includes(base.severity) ? base.severity : "moderate",
      label: string(base.label).trim(),
      effects: createDimensionEffects(base.effects),
      source: normalizeSource(base.source, "manual"),
      notes: string(base.notes)
    };
  }).filter((entry) =>
    entry.label
    || entry.type !== "custom"
    || entry.notes
    || Object.values(entry.effects).some((value) => value !== 0)
  );
}

export function normalizeFactionStateModifiers(entries, factions = []) {
  if (!Array.isArray(entries)) return [];
  const factionIds = new Set(factions.map((entry) => entry.id));

  return entries.map((entry) => {
    const base = createFactionStateModifier(entry && typeof entry === "object" ? entry : {});
    const factionId = nullableString(base.factionId);
    const influenceShift = Math.min(
      4,
      Math.max(-4, int(base.influenceShift, 0))
    );
    const stanceOverride = [
      "loyal", "supportive", "neutral", "opposed", "hostile"
    ].includes(base.stanceOverride) ? base.stanceOverride : null;

    return {
      id: string(base.id).trim() || createId("faction-state"),
      enabled: base.enabled !== false,
      factionId: factionId && factionIds.has(factionId) ? factionId : null,
      influenceShift: FACTION_INFLUENCE_SHIFTS.includes(influenceShift) ? influenceShift : 0,
      stanceOverride,
      label: string(base.label).trim(),
      source: normalizeSource(base.source, "manual"),
      notes: string(base.notes)
    };
  }).filter((entry) => entry.factionId || entry.label || entry.notes);
}

export function normalizeActiveThreats(entries, threats = []) {
  const validIds = new Set(threats.map((entry) => entry.id));
  return cleanStringArray(entries).filter((id) => validIds.has(id));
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

function nullableString(value) {
  const result = string(value).trim();
  return result || null;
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

function clampNumber(value, min, max, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function optionalClampInt(value, min, max) {
  if (value === "" || value == null) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : null;
}

function optionalClampNumber(value, min, max) {
  if (value === "" || value == null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : null;
}
