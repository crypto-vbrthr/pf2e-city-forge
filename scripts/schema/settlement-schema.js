import { SCHEMA_VERSION } from "../constants.js";

export const SETTLEMENT_TYPES = Object.freeze({
  hamlet: { min: 0, max: 1 },
  village: { min: 2, max: 4 },
  town: { min: 5, max: 7 },
  metropolis: { min: 8, max: null }
});

export const RARITY_MODES = Object.freeze(["available", "restricted", "unavailable"]);
export const RELIGION_STATUSES = Object.freeze(["prominent", "common", "minor", "forbidden"]);
export const WEALTH_LEVELS = Object.freeze(["poor", "modest", "normal", "prosperous", "wealthy"]);

export function createId(prefix = "cf") {
  const random = globalThis.crypto?.randomUUID?.();
  if (random) return `${prefix}-${random}`;
  const entropy = Math.random().toString(36).slice(2, 12);
  return `${prefix}-${Date.now().toString(36)}-${entropy}`;
}

export function createDefaultSettlement(overrides = {}) {
  const base = {
    schemaVersion: SCHEMA_VERSION,
    id: createId("settlement"),
    revision: 1,
    definition: {
      identity: {
        name: "",
        level: 0,
        type: "hamlet",
        traits: [],
        description: "",
        image: "",
        aliases: []
      },
      geography: {
        region: "",
        terrain: "",
        climate: "",
        climateLegacy: "",
        notes: ""
      },
      population: {
        total: 0,
        ancestries: [],
        languages: [],
        religions: [],
        notes: ""
      },
      governance: {
        form: "",
        legitimacy: "unknown",
        bureaucracy: "normal",
        succession: "",
        publicAuthority: createAuthority(),
        hiddenAuthority: createAuthority(),
        corruption: {
          level: "unknown",
          notes: ""
        },
        description: ""
      },
      law: {
        complexity: "normal",
        documentation: "mixed",
        laws: [],
        punishments: [],
        notes: ""
      },
      security: {
        type: "other",
        watchSize: 0,
        militiaSize: 0,
        readiness: "normal",
        competence: "ordinary",
        commanderNpcId: null,
        headquartersLocationId: null,
        fortifications: [],
        notes: ""
      },
      economy: {
        baseLevel: { mode: "settlement", value: null },
        wealth: "normal",
        industries: [],
        imports: [],
        exports: [],
        availability: {
          common: "available",
          uncommon: "restricted",
          rare: "unavailable",
          unique: "unavailable"
        },
        categoryRules: [],
        accessRules: [],
        markets: [],
        services: {
          spellcasting: {
            mode: "derived",
            enabled: true,
            maxRank: null
          }
        },
        notes: ""
      },
      factions: [],
      npcs: [],
      districts: [],
      locations: [],
      threats: [],
      features: []
    },
    state: {
      prosperity: "normal",
      supply: "normal",
      security: "normal",
      order: "normal",
      mood: "normal",
      health: "normal",
      conditions: [],
      modifiers: [],
      accessModifiers: [],
      factionModifiers: [],
      activeThreats: [],
      notes: ""
    },
    links: {
      journalUuid: null,
      sceneUuids: [],
      campaignIds: []
    }
  };

  return deepMerge(base, overrides);
}

export function createAuthority(overrides = {}) {
  return {
    name: "",
    title: "",
    uuid: null,
    ...structuredCloneSafe(overrides)
  };
}

export function deepMerge(target, source) {
  if (!source || typeof source !== "object") return structuredCloneSafe(target);
  const out = structuredCloneSafe(target);
  for (const [key, value] of Object.entries(source)) {
    if (Array.isArray(value)) out[key] = structuredCloneSafe(value);
    else if (value && typeof value === "object" && !Array.isArray(value)) {
      const existing = out[key] && typeof out[key] === "object" && !Array.isArray(out[key]) ? out[key] : {};
      out[key] = deepMerge(existing, value);
    } else out[key] = value;
  }
  return out;
}

export function structuredCloneSafe(value) {
  if (typeof structuredClone === "function") return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}
