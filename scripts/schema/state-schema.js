import { createId, structuredCloneSafe } from "./settlement-schema.js";

export const STATE_DIMENSIONS = Object.freeze([
  "prosperity", "supply", "security", "order", "mood", "health"
]);

export const STATE_LEVELS = Object.freeze([
  "very-poor", "poor", "normal", "good", "very-good"
]);

export const STATE_CONDITION_TYPES = Object.freeze([
  "custom", "shortage", "unrest", "siege", "epidemic", "boom",
  "festival", "disaster", "crackdown", "occupation", "recovery"
]);

export const STATE_CONDITION_SEVERITIES = Object.freeze([
  "minor", "moderate", "severe", "extreme"
]);

export const FACTION_INFLUENCE_SHIFTS = Object.freeze([-4, -3, -2, -1, 0, 1, 2, 3, 4]);

export const CONDITION_PRESETS = Object.freeze({
  custom: Object.freeze({ labelKey: "CITYFORGE.StateConditionTypes.custom", effects: {} }),
  shortage: Object.freeze({
    labelKey: "CITYFORGE.StateConditionTypes.shortage",
    effects: { prosperity: -1, supply: -2, mood: -1 }
  }),
  unrest: Object.freeze({
    labelKey: "CITYFORGE.StateConditionTypes.unrest",
    effects: { security: -1, order: -2, mood: -1 }
  }),
  siege: Object.freeze({
    labelKey: "CITYFORGE.StateConditionTypes.siege",
    effects: { prosperity: -1, supply: -2, security: -1, order: -1, mood: -2 }
  }),
  epidemic: Object.freeze({
    labelKey: "CITYFORGE.StateConditionTypes.epidemic",
    effects: { prosperity: -1, mood: -1, health: -2 }
  }),
  boom: Object.freeze({
    labelKey: "CITYFORGE.StateConditionTypes.boom",
    effects: { prosperity: 2, supply: 1, mood: 1 }
  }),
  festival: Object.freeze({
    labelKey: "CITYFORGE.StateConditionTypes.festival",
    effects: { prosperity: 1, mood: 2 }
  }),
  disaster: Object.freeze({
    labelKey: "CITYFORGE.StateConditionTypes.disaster",
    effects: { prosperity: -2, supply: -1, mood: -2, health: -1 }
  }),
  crackdown: Object.freeze({
    labelKey: "CITYFORGE.StateConditionTypes.crackdown",
    effects: { security: 1, order: 1, mood: -1 }
  }),
  occupation: Object.freeze({
    labelKey: "CITYFORGE.StateConditionTypes.occupation",
    effects: { order: -1, mood: -2 }
  }),
  recovery: Object.freeze({
    labelKey: "CITYFORGE.StateConditionTypes.recovery",
    effects: { prosperity: 1, mood: 1, health: 1 }
  })
});

export function createStateCondition(overrides = {}) {
  return {
    id: createId("state-condition"),
    enabled: true,
    type: "custom",
    severity: "moderate",
    label: "",
    effects: createDimensionEffects(),
    source: { type: "manual", id: null, label: "" },
    notes: "",
    ...structuredCloneSafe(overrides)
  };
}

export function createFactionStateModifier(overrides = {}) {
  return {
    id: createId("faction-state"),
    enabled: true,
    factionId: null,
    influenceShift: 0,
    stanceOverride: null,
    label: "",
    source: { type: "manual", id: null, label: "" },
    notes: "",
    ...structuredCloneSafe(overrides)
  };
}

export function createDimensionEffects(overrides = {}) {
  return Object.fromEntries(
    STATE_DIMENSIONS.map((key) => [key, clampShift(overrides?.[key])])
  );
}

export function presetCondition(type) {
  const preset = CONDITION_PRESETS[type] ?? CONDITION_PRESETS.custom;
  return createStateCondition({
    type: CONDITION_PRESETS[type] ? type : "custom",
    effects: createDimensionEffects(preset.effects)
  });
}

function clampShift(value) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.min(2, Math.max(-2, parsed)) : 0;
}
