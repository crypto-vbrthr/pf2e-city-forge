import { createId, structuredCloneSafe } from "./settlement-schema.js";

export const MARKET_RULE_EFFECT_TYPES = Object.freeze([
  "levelModifier",
  "maxLevel",
  "availability",
  "priceMultiplier"
]);

export const ACCESS_GRANTS = Object.freeze(["available", "restricted"]);
export const MARKET_SOURCE_KINDS = Object.freeze(["item", "spell", "ritual"]);
export const FEATURE_TYPES = Object.freeze([
  "learned",
  "magical-academy",
  "religious-bias",
  "artisan-city",
  "artists-haven",
  "custom"
]);

export function createMarketSelector(overrides = {}) {
  return {
    sourceKinds: [],
    itemTypes: [],
    categories: [],
    groups: [],
    traitsAny: [],
    traitsAll: [],
    rarities: [],
    itemUuids: [],
    traditions: [],
    slugs: [],
    ...structuredCloneSafe(overrides)
  };
}

export function createMarketRule(overrides = {}) {
  return {
    id: createId("market-rule"),
    enabled: true,
    label: "",
    selector: createMarketSelector(),
    effect: { type: "levelModifier", value: 0 },
    source: { type: "manual", id: null },
    ...structuredCloneSafe(overrides)
  };
}

export function createAccessRule(overrides = {}) {
  return {
    id: createId("access-rule"),
    enabled: true,
    label: "",
    selector: createMarketSelector(),
    grant: "available",
    source: { type: "manual", id: null },
    ...structuredCloneSafe(overrides)
  };
}

export function createSettlementFeature(overrides = {}) {
  return {
    id: createId("feature"),
    enabled: true,
    type: "custom",
    name: "",
    description: "",
    parameters: {
      itemTypes: [],
      categories: [],
      traditions: [],
      religion: "",
      grantUncommonAccess: false
    },
    ...structuredCloneSafe(overrides)
  };
}

export function createSpecialMarket(overrides = {}) {
  return {
    id: createId("market"),
    name: "",
    enabled: true,
    inheritSettlementEconomy: true,
    rules: [],
    accessRules: [],
    ...structuredCloneSafe(overrides)
  };
}
