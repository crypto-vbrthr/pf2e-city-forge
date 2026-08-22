import { createId, createDefaultSettlement, structuredCloneSafe } from "../schema/settlement-schema.js";
import { PUBLIC_HOOKS } from "../constants.js";
import { normalizeSettlement } from "../schema/normalizer.js";
import {
  GENERATOR_TEMPLATE_IDS,
  GENERATOR_TYPE_RANGES,
  suggestGeneratorValues
} from "../schema/generator-schema.js";

const MODULE_ID = "pf2e-city-forge";
const SETTING_KEY = "customTemplates";

export class SettlementTemplateService {
  static registerSettings() {
    const fullKey = `${MODULE_ID}.${SETTING_KEY}`;
    if (globalThis.game?.settings?.settings?.has?.(fullKey)) return;
    globalThis.game?.settings?.register?.(MODULE_ID, SETTING_KEY, {
      name: "CITYFORGE.Settings.CustomTemplates.Name",
      hint: "CITYFORGE.Settings.CustomTemplates.Hint",
      scope: "world",
      config: false,
      type: Object,
      default: []
    });
  }

  static async list() {
    const builtIns = GENERATOR_TEMPLATE_IDS.map((id) => builtInDescriptor(id));
    const custom = this.#readCustom().map((entry) => ({
      id: entry.id,
      kind: "custom",
      icon: "fa-solid fa-bookmark",
      label: entry.label,
      description: entry.description || format("CITYFORGE.Generator.CustomDescription", { name: entry.sourceName || entry.label }),
      defaults: structuredCloneSafe(entry.defaults ?? {}),
      canDelete: true
    }));
    return [...builtIns, ...custom];
  }

  static async get(templateId) {
    const id = String(templateId ?? "").trim();
    if (id.startsWith("builtin:")) {
      const key = id.slice("builtin:".length);
      return GENERATOR_TEMPLATE_IDS.includes(key) ? builtInTemplate(key) : null;
    }

    const custom = this.#readCustom().find((entry) => entry.id === id);
    return custom ? structuredCloneSafe(custom) : null;
  }

  static async saveFromSettlement(settlement, label = "") {
    if (!settlement) throw new Error(localize("CITYFORGE.Errors.NotFound", "Settlement not found."));
    const normalized = normalizeSettlement(settlement);
    const name = String(label || normalized.definition.identity.name || localize("CITYFORGE.Generator.CustomTemplate", "Custom template")).trim();

    const template = {
      id: `custom:${createId("template")}`,
      kind: "custom",
      label: name,
      description: "",
      sourceName: normalized.definition.identity.name,
      createdAt: Date.now(),
      defaults: {
        type: normalized.definition.identity.type,
        level: normalized.definition.identity.level,
        population: normalized.definition.population.total,
        climate: normalized.definition.geography.climate,
        terrain: normalized.definition.geography.terrain || "other"
      },
      definition: sanitizeDefinitionForTemplate(normalized.definition)
    };

    const templates = this.#readCustom();
    templates.push(template);
    await this.#writeCustom(templates);
    globalThis.Hooks?.callAll?.(PUBLIC_HOOKS.templateChanged, { action: "created", id: template.id });
    return structuredCloneSafe(template);
  }

  static async delete(templateId) {
    const id = String(templateId ?? "").trim();
    if (!id.startsWith("custom:")) return false;

    const templates = this.#readCustom();
    const next = templates.filter((entry) => entry.id !== id);
    if (next.length === templates.length) return false;

    await this.#writeCustom(next);
    globalThis.Hooks?.callAll?.(PUBLIC_HOOKS.templateChanged, { action: "deleted", id });
    return true;
  }

  static async instantiate(templateId, options = {}) {
    const template = await this.get(templateId) ?? builtInTemplate("balanced");
    if (template.kind === "custom") {
      return instantiateCustom(template, options);
    }
    return instantiateBuiltIn(template.id.slice("builtin:".length), options);
  }

  static #readCustom() {
    try {
      const value = globalThis.game?.settings?.get?.(MODULE_ID, SETTING_KEY);
      return Array.isArray(value) ? structuredCloneSafe(value) : [];
    } catch (_) {
      return [];
    }
  }

  static async #writeCustom(entries) {
    if (!globalThis.game?.user?.isGM) {
      throw new Error(localize("CITYFORGE.Errors.GMOnly", "Only a GM can change City Forge templates."));
    }
    await globalThis.game?.settings?.set?.(MODULE_ID, SETTING_KEY, structuredCloneSafe(entries));
  }
}

function builtInDescriptor(id) {
  const template = builtInTemplate(id);
  return {
    id: template.id,
    kind: "builtin",
    icon: template.icon,
    label: localize(`CITYFORGE.Generator.Templates.${id}.Label`, id),
    description: localize(`CITYFORGE.Generator.Templates.${id}.Description`, ""),
    defaults: structuredCloneSafe(template.defaults),
    canDelete: false
  };
}

function builtInTemplate(id) {
  const typeDefaults = {
    balanced: ["village", "temperate", "plains", [2, 4], [160, 520], "fa-solid fa-scale-balanced"],
    frontier: ["hamlet", "temperate", "forest", [0, 1], [35, 90], "fa-solid fa-campground"],
    agricultural: ["village", "temperate", "plains", [2, 4], [180, 650], "fa-solid fa-wheat-awn"],
    trade: ["town", "temperate", "river", [5, 7], [1200, 6200], "fa-solid fa-coins"],
    fortified: ["town", "temperate", "hills", [5, 7], [900, 5000], "fa-solid fa-shield-halved"],
    port: ["town", "coastal", "coast", [5, 7], [1200, 6500], "fa-solid fa-anchor"],
    religious: ["town", "temperate", "plains", [5, 7], [700, 4500], "fa-solid fa-place-of-worship"],
    arcane: ["town", "temperate", "urban", [5, 7], [800, 5500], "fa-solid fa-wand-magic-sparkles"],
    mining: ["village", "mountain", "mountain", [3, 4], [250, 650], "fa-solid fa-hammer"],
    metropolis: ["metropolis", "temperate", "urban", [8, 12], [12000, 65000], "fa-solid fa-city"]
  };

  const [type, climate, terrain, levelRange, populationRange, icon] = typeDefaults[id] ?? typeDefaults.balanced;
  const suggested = suggestGeneratorValues({
    type,
    seed: `template-${id}`,
    levelRange,
    populationRange
  });

  return {
    id: `builtin:${id}`,
    kind: "builtin",
    icon,
    defaults: {
      type,
      climate,
      terrain,
      level: suggested.level,
      population: suggested.population,
      levelRange,
      populationRange
    }
  };
}

function instantiateBuiltIn(id, options = {}) {
  const template = builtInTemplate(id);
  const defaults = template.defaults;
  const type = options.type ?? defaults.type;
  const ranges = GENERATOR_TYPE_RANGES[type] ?? GENERATOR_TYPE_RANGES.village;
  const suggested = suggestGeneratorValues({
    type,
    seed: options.seed ?? `template-${id}`,
    levelRange: type === defaults.type ? defaults.levelRange : ranges.level,
    populationRange: type === defaults.type ? defaults.populationRange : ranges.population
  });

  const settlement = createDefaultSettlement({
    definition: {
      identity: {
        name: options.name ?? "",
        type,
        level: numberOr(options.level, suggested.level)
      },
      geography: {
        region: options.region ?? "",
        terrain: options.terrain ?? defaults.terrain,
        climate: options.climate ?? defaults.climate
      },
      population: {
        total: numberOr(options.population, suggested.population)
      }
    }
  });

  applyBuiltInBlueprint(settlement, id);

  if (options.includePlaces === false) {
    settlement.definition.districts = [];
    settlement.definition.locations = [];
  }
  if (options.includePolitics === false) {
    settlement.definition.factions = [];
    settlement.definition.law.laws = [];
    settlement.definition.law.punishments = [];
    settlement.definition.security.fortifications = [];
    settlement.definition.security.headquartersLocationId = null;
  }
  if (options.includeEconomy === false) {
    const blank = createDefaultSettlement().definition.economy;
    settlement.definition.economy = blank;
  }
  if (options.includeFeatures === false) settlement.definition.features = [];

  return normalizeSettlement(settlement);
}

function instantiateCustom(template, options = {}) {
  const settlement = createDefaultSettlement({
    definition: regenerateDefinitionIds(structuredCloneSafe(template.definition ?? {}))
  });

  settlement.definition.identity.name = options.name ?? "";
  settlement.definition.identity.type = options.type ?? template.defaults?.type ?? settlement.definition.identity.type;
  settlement.definition.identity.level = numberOr(options.level, template.defaults?.level ?? settlement.definition.identity.level);
  settlement.definition.population.total = numberOr(options.population, template.defaults?.population ?? settlement.definition.population.total);
  settlement.definition.geography.region = options.region ?? settlement.definition.geography.region;
  settlement.definition.geography.climate = options.climate ?? settlement.definition.geography.climate;
  settlement.definition.geography.terrain = options.terrain ?? settlement.definition.geography.terrain;

  if (options.includePlaces === false) {
    settlement.definition.districts = [];
    settlement.definition.locations = [];
  }
  if (options.includePolitics === false) {
    settlement.definition.factions = [];
    settlement.definition.law.laws = [];
    settlement.definition.law.punishments = [];
    settlement.definition.security.fortifications = [];
    settlement.definition.security.headquartersLocationId = null;
  }
  if (options.includeEconomy === false) {
    settlement.definition.economy = createDefaultSettlement().definition.economy;
  }
  if (options.includeFeatures === false) settlement.definition.features = [];

  settlement.state = createDefaultSettlement().state;
  settlement.links = createDefaultSettlement().links;
  return normalizeSettlement(settlement);
}

function applyBuiltInBlueprint(settlement, id) {
  const D = (key, type = "mixed", traits = []) => ({
    id: createId("district"),
    name: localize(`CITYFORGE.Generator.Starters.${key}`, key),
    type,
    traits,
    description: "",
    sceneUuid: null,
    journalUuid: null,
    notes: ""
  });
  const L = (key, type, districtId = null, traits = []) => ({
    id: createId("location"),
    name: localize(`CITYFORGE.Generator.Starters.${key}`, key),
    type,
    districtId,
    traits,
    description: "",
    sceneUuid: null,
    journalUuid: null,
    notes: ""
  });
  const F = (key, type, influence = "local", stance = "neutral", districtId = null) => ({
    id: createId("faction"),
    name: localize(`CITYFORGE.Generator.Starters.${key}`, key),
    type,
    influence,
    visibility: "public",
    governmentStance: stance,
    leaderNpcId: null,
    districtId,
    locationId: null,
    journalUuid: null,
    goals: "",
    methods: "",
    resources: "",
    territory: "",
    notes: ""
  });

  const definition = settlement.definition;

  switch (id) {
    case "frontier": {
      const center = D("FrontierCenter", "mixed", ["frontier"]);
      definition.districts = [center];
      definition.locations = [
        L("CommonInn", "inn", center.id),
        L("TradingPost", "shop", center.id)
      ];
      definition.governance.form = localize("CITYFORGE.Generator.Governments.ElderCouncil", "Council of elders");
      definition.security.type = "volunteer-watch";
      definition.security.competence = "ordinary";
      definition.economy.wealth = "modest";
      definition.economy.industries = [localize("CITYFORGE.Generator.Industries.Forestry", "Forestry")];
      definition.economy.imports = [localize("CITYFORGE.Generator.Industries.FinishedGoods", "Finished goods")];
      definition.economy.exports = [localize("CITYFORGE.Generator.Industries.RawMaterials", "Raw materials")];
      break;
    }
    case "agricultural": {
      const center = D("VillageCenter", "mixed");
      const fields = D("FarmDistrict", "industrial", ["agriculture"]);
      definition.districts = [center, fields];
      definition.locations = [
        L("MarketSquare", "plaza", center.id),
        L("Granary", "warehouse", fields.id),
        L("CommonInn", "inn", center.id)
      ];
      definition.governance.form = localize("CITYFORGE.Generator.Governments.Council", "Council");
      definition.economy.wealth = "modest";
      definition.economy.industries = [localize("CITYFORGE.Generator.Industries.Agriculture", "Agriculture")];
      definition.economy.exports = [localize("CITYFORGE.Generator.Industries.Food", "Food")];
      break;
    }
    case "trade": {
      const market = D("MarketDistrict", "market", ["trade"]);
      const civic = D("CivicDistrict", "government");
      definition.districts = [market, civic];
      definition.locations = [
        L("MarketHall", "shop", market.id),
        L("WarehouseRow", "warehouse", market.id),
        L("TownHall", "government", civic.id),
        L("CommonInn", "inn", market.id)
      ];
      definition.governance.form = localize("CITYFORGE.Generator.Governments.MerchantCouncil", "Merchant council");
      definition.economy.wealth = "prosperous";
      definition.economy.industries = [localize("CITYFORGE.Generator.Industries.Trade", "Trade")];
      definition.economy.imports = [localize("CITYFORGE.Generator.Industries.MixedGoods", "Mixed goods")];
      definition.economy.exports = [localize("CITYFORGE.Generator.Industries.MixedGoods", "Mixed goods")];
      definition.factions = [F("MerchantsGuild", "mercantile", "significant", "supportive", market.id)];
      break;
    }
    case "fortified": {
      const civic = D("CivicDistrict", "government");
      const military = D("MilitaryDistrict", "military");
      definition.districts = [civic, military];
      definition.locations = [
        L("TownHall", "government", civic.id),
        L("Gatehouse", "gate", military.id),
        L("Barracks", "other", military.id)
      ];
      definition.governance.form = localize("CITYFORGE.Generator.Governments.Magistrate", "Magistrate");
      definition.security.type = "professional-watch";
      definition.security.readiness = "high";
      definition.security.competence = "trained";
      definition.security.fortifications = [
        localize("CITYFORGE.Generator.Fortifications.Walls", "Walls"),
        localize("CITYFORGE.Generator.Fortifications.Gates", "Fortified gates")
      ];
      definition.factions = [F("CityWatch", "military", "significant", "loyal", military.id)];
      break;
    }
    case "port": {
      const harbor = D("HarborDistrict", "docks", ["harbor"]);
      const market = D("MarketDistrict", "market");
      definition.districts = [harbor, market];
      definition.locations = [
        L("Docks", "other", harbor.id, ["dock"]),
        L("HarborWarehouse", "warehouse", harbor.id),
        L("FishMarket", "shop", market.id),
        L("CommonInn", "inn", harbor.id)
      ];
      definition.governance.form = localize("CITYFORGE.Generator.Governments.Council", "Council");
      definition.economy.wealth = "prosperous";
      definition.economy.industries = [
        localize("CITYFORGE.Generator.Industries.Fishing", "Fishing"),
        localize("CITYFORGE.Generator.Industries.Shipping", "Shipping")
      ];
      definition.economy.imports = [localize("CITYFORGE.Generator.Industries.MixedGoods", "Mixed goods")];
      definition.economy.exports = [localize("CITYFORGE.Generator.Industries.Seafood", "Seafood")];
      definition.factions = [F("DockworkersGuild", "guild", "significant", "neutral", harbor.id)];
      break;
    }
    case "religious": {
      const temple = D("TempleDistrict", "religious");
      const civic = D("CivicDistrict", "government");
      definition.districts = [temple, civic];
      definition.locations = [
        L("GreatTemple", "temple", temple.id),
        L("PilgrimHostel", "inn", temple.id),
        L("TownHall", "government", civic.id)
      ];
      definition.governance.form = localize("CITYFORGE.Generator.Governments.Theocracy", "Theocracy");
      definition.security.type = "religious";
      definition.factions = [F("TempleHierarchy", "religious", "major", "loyal", temple.id)];
      break;
    }
    case "arcane": {
      const academy = D("AcademyDistrict", "other", ["arcane"]);
      const market = D("MarketDistrict", "market");
      definition.districts = [academy, market];
      definition.locations = [
        L("ArcaneAcademy", "guild", academy.id, ["arcane"]),
        L("ArcaneWorkshop", "workshop", academy.id, ["arcane"]),
        L("MarketHall", "shop", market.id)
      ];
      definition.governance.form = localize("CITYFORGE.Generator.Governments.Council", "Council");
      definition.economy.wealth = "prosperous";
      definition.factions = [F("ArcaneCircle", "arcane", "major", "supportive", academy.id)];
      break;
    }
    case "mining": {
      const center = D("VillageCenter", "mixed");
      const industry = D("MiningDistrict", "industrial", ["mining"]);
      definition.districts = [center, industry];
      definition.locations = [
        L("MineOffice", "guild", industry.id),
        L("Smithy", "workshop", industry.id),
        L("CommonInn", "inn", center.id)
      ];
      definition.governance.form = localize("CITYFORGE.Generator.Governments.Council", "Council");
      definition.economy.industries = [
        localize("CITYFORGE.Generator.Industries.Mining", "Mining"),
        localize("CITYFORGE.Generator.Industries.Metalworking", "Metalworking")
      ];
      definition.economy.exports = [localize("CITYFORGE.Generator.Industries.Ore", "Ore")];
      definition.factions = [F("MinersGuild", "guild", "significant", "neutral", industry.id)];
      break;
    }
    case "metropolis": {
      const civic = D("CivicDistrict", "government");
      const market = D("MarketDistrict", "market");
      const temple = D("TempleDistrict", "religious");
      const docks = D("HarborDistrict", "docks");
      definition.districts = [civic, market, temple, docks];
      definition.locations = [
        L("GovernmentPalace", "government", civic.id),
        L("GrandMarket", "shop", market.id),
        L("GreatTemple", "temple", temple.id),
        L("Docks", "other", docks.id, ["dock"]),
        L("CommonInn", "inn", market.id)
      ];
      definition.governance.form = localize("CITYFORGE.Generator.Governments.CityCouncil", "City council");
      definition.governance.bureaucracy = "heavy";
      definition.law.complexity = "complex";
      definition.security.type = "professional-watch";
      definition.security.competence = "trained";
      definition.economy.wealth = "wealthy";
      definition.economy.industries = [
        localize("CITYFORGE.Generator.Industries.Trade", "Trade"),
        localize("CITYFORGE.Generator.Industries.Crafts", "Crafts"),
        localize("CITYFORGE.Generator.Industries.Services", "Services")
      ];
      definition.factions = [
        F("MerchantsGuild", "mercantile", "major", "supportive", market.id),
        F("CityWatch", "military", "major", "loyal", civic.id),
        F("TempleHierarchy", "religious", "significant", "neutral", temple.id)
      ];
      break;
    }
    case "balanced":
    default: {
      const center = D("VillageCenter", "mixed");
      const market = D("MarketDistrict", "market");
      definition.districts = [center, market];
      definition.locations = [
        L("TownHall", "government", center.id),
        L("MarketSquare", "plaza", market.id),
        L("CommonInn", "inn", center.id)
      ];
      definition.governance.form = localize("CITYFORGE.Generator.Governments.Council", "Council");
      definition.security.type = "volunteer-watch";
      definition.economy.industries = [localize("CITYFORGE.Generator.Industries.LocalCrafts", "Local crafts")];
      break;
    }
  }
}

function sanitizeDefinitionForTemplate(definition) {
  const copy = structuredCloneSafe(definition);
  copy.identity.name = "";
  copy.identity.image = "";
  copy.npcs = [];

  if (copy.governance?.publicAuthority) copy.governance.publicAuthority.uuid = null;
  if (copy.governance?.hiddenAuthority) copy.governance.hiddenAuthority.uuid = null;
  if (copy.security) copy.security.commanderNpcId = null;

  for (const district of copy.districts ?? []) {
    district.sceneUuid = null;
    district.journalUuid = null;
  }
  for (const location of copy.locations ?? []) {
    location.sceneUuid = null;
    location.journalUuid = null;
  }
  for (const faction of copy.factions ?? []) {
    faction.leaderNpcId = null;
    faction.journalUuid = null;
  }

  return copy;
}

function regenerateDefinitionIds(definition) {
  const copy = structuredCloneSafe(definition ?? {});
  const districtMap = remap(copy.districts, "district");
  const locationMap = remap(copy.locations, "location");
  const factionMap = remap(copy.factions, "faction");
  const threatMap = remap(copy.threats, "threat");

  const punishments = copy.law?.punishments ?? [];
  const punishmentMap = remap(punishments, "punishment");
  remap(copy.law?.laws, "law");
  remap(copy.features, "feature");
  remap(copy.economy?.categoryRules, "rule");
  remap(copy.economy?.accessRules, "access");
  remap(copy.economy?.markets, "market");

  for (const location of copy.locations ?? []) {
    location.districtId = districtMap.get(location.districtId) ?? null;
    location.sceneUuid = null;
    location.journalUuid = null;
  }

  for (const law of copy.law?.laws ?? []) {
    law.districtId = districtMap.get(law.districtId) ?? null;
    law.punishmentId = punishmentMap.get(law.punishmentId) ?? null;
  }

  if (copy.security) {
    copy.security.commanderNpcId = null;
    copy.security.headquartersLocationId = locationMap.get(copy.security.headquartersLocationId) ?? null;
  }

  for (const faction of copy.factions ?? []) {
    faction.leaderNpcId = null;
    faction.districtId = districtMap.get(faction.districtId) ?? null;
    faction.locationId = locationMap.get(faction.locationId) ?? null;
    faction.journalUuid = null;
  }

  for (const district of copy.districts ?? []) {
    district.sceneUuid = null;
    district.journalUuid = null;
  }

  copy.npcs = [];
  copy.identity.name = "";
  copy.identity.image = "";

  // Maps are intentionally built even where no cross-reference is currently stored;
  // stable remapping keeps future template fields safe.
  void factionMap;
  void threatMap;
  return copy;
}

function remap(entries, prefix) {
  const map = new Map();
  for (const entry of entries ?? []) {
    const oldId = entry.id;
    const nextId = createId(prefix);
    if (oldId) map.set(oldId, nextId);
    entry.id = nextId;
  }
  return map;
}

function numberOr(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number) : fallback;
}

function localize(key, fallback = key) {
  const value = globalThis.game?.i18n?.localize?.(key);
  return value && value !== key ? value : fallback;
}

function format(key, data) {
  const value = globalThis.game?.i18n?.format?.(key, data);
  return value && value !== key ? value : String(data?.name ?? "");
}
