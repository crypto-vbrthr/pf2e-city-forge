import { STATE_CONTEXT_VERSION } from "../constants.js";
import { normalizeSettlement } from "../schema/normalizer.js";
import { STATE_DIMENSIONS, STATE_LEVELS } from "../schema/state-schema.js";
import { FACTION_INFLUENCE, FACTION_STANCES } from "../schema/politics-schema.js";

const INFLUENCE_SCALE = Object.freeze([...FACTION_INFLUENCE]);

export class StateService {
  static getContext(input) {
    const settlement = normalizeSettlement(input);
    const activeConditions = settlement.state.conditions.filter((entry) => entry.enabled);
    const effective = {};

    for (const dimension of STATE_DIMENSIONS) {
      const baseIndex = STATE_LEVELS.indexOf(settlement.state[dimension]);
      const shift = activeConditions.reduce(
        (sum, condition) => sum + Number(condition.effects?.[dimension] ?? 0),
        0
      );
      const effectiveIndex = clamp(baseIndex + shift, 0, STATE_LEVELS.length - 1);
      effective[dimension] = {
        base: settlement.state[dimension],
        shift,
        value: STATE_LEVELS[effectiveIndex]
      };
    }

    const factionModifiers = settlement.state.factionModifiers.filter((entry) => entry.enabled);
    const factionState = settlement.definition.factions.map((faction) => {
      const applied = factionModifiers.filter((entry) => entry.factionId === faction.id);
      const baselineIndex = Math.max(0, INFLUENCE_SCALE.indexOf(faction.influence));
      const influenceShift = applied.reduce((sum, entry) => sum + entry.influenceShift, 0);
      const influenceIndex = clamp(baselineIndex + influenceShift, 0, INFLUENCE_SCALE.length - 1);
      const stanceOverride = [...applied]
        .reverse()
        .find((entry) => FACTION_STANCES.includes(entry.stanceOverride))?.stanceOverride ?? null;

      return {
        id: faction.id,
        name: faction.name,
        baselineInfluence: faction.influence,
        influenceShift,
        effectiveInfluence: INFLUENCE_SCALE[influenceIndex],
        baselineStance: faction.governmentStance,
        effectiveStance: stanceOverride ?? faction.governmentStance,
        modifiers: structuredClone(applied)
      };
    });

    const threatById = new Map(
      settlement.definition.threats.map((entry) => [entry.id, entry])
    );
    const activeThreats = settlement.state.activeThreats
      .map((id) => threatById.get(id))
      .filter(Boolean)
      .map((entry) => structuredClone(entry));

    return deepFreeze({
      schema: "pf2e-city-forge/state-context",
      version: STATE_CONTEXT_VERSION,
      settlement: {
        id: settlement.id,
        uuid: settlement.links.journalUuid,
        name: settlement.definition.identity.name,
        revision: settlement.revision
      },
      dimensions: effective,
      conditions: structuredClone(settlement.state.conditions),
      activeConditions: structuredClone(activeConditions),
      activeThreats,
      factions: factionState,
      economy: {
        rules: structuredClone(settlement.state.modifiers),
        accessRules: structuredClone(settlement.state.accessModifiers)
      },
      notes: settlement.state.notes
    });
  }

  static getEffectiveDimensions(input) {
    return this.getContext(input).dimensions;
  }

  static listConditions(input, { activeOnly = false } = {}) {
    const context = this.getContext(input);
    return activeOnly ? context.activeConditions : context.conditions;
  }

  static listFactionState(input) {
    return this.getContext(input).factions;
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}
