import { PUBLIC_HOOKS, STATE_PATCH_VERSION } from "../constants.js";
import {
  normalizeAccessRules,
  normalizeFactionStateModifiers,
  normalizeMarketRules,
  normalizeSettlement,
  normalizeStateConditions
} from "../schema/normalizer.js";
import { STATE_DIMENSIONS, STATE_LEVELS } from "../schema/state-schema.js";
import { createId } from "../schema/settlement-schema.js";
import { SettlementService } from "./settlement-service.js";
import { StateService } from "./state-service.js";

export class StatePatchService {
  static async apply(settlementId, patch, {
    source = { type: "campaign", id: null, label: "" },
    dryRun = false,
    expectedRevision = null
  } = {}) {
    const row = await SettlementService.get(settlementId);
    if (!row) throw new Error(localize("CITYFORGE.Errors.NotFound", "Settlement not found."));

    const previous = normalizeSettlement(row.settlement);
    if (expectedRevision != null && Number(expectedRevision) !== Number(previous.revision)) {
      const error = new Error(localize("CITYFORGE.Errors.RevisionConflict", "Settlement was changed by another operation."));
      error.name = "CityForgeRevisionConflictError";
      error.code = "CITY_FORGE_REVISION_CONFLICT";
      error.expectedRevision = Number(expectedRevision);
      error.actualRevision = Number(previous.revision);
      throw error;
    }
    const next = structuredClone(previous);
    const normalizedSource = normalizePatchSource(source);

    applyDimensions(next, patch?.dimensions);
    applyConditionPatch(next, patch?.conditions, normalizedSource);
    applyMarketRulePatch(next, patch?.marketRules, normalizedSource);
    applyAccessRulePatch(next, patch?.accessRules, normalizedSource);
    applyFactionPatch(next, patch?.factionModifiers, normalizedSource);
    applyThreatPatch(next, patch?.activeThreats);

    if (Object.prototype.hasOwnProperty.call(patch ?? {}, "notes")) {
      next.state.notes = String(patch.notes ?? "");
    }

    const normalized = normalizeSettlement(next);
    const changedPaths = diffPaths(previous.state, normalized.state).map((path) => `state.${path}`);

    if (dryRun) {
      return Object.freeze({
        schema: "pf2e-city-forge/state-patch-result",
        version: STATE_PATCH_VERSION,
        dryRun: true,
        noop: changedPaths.length === 0,
        settlementId,
        revision: previous.revision,
        changedPaths,
        source: normalizedSource,
        state: StateService.getContext(normalized)
      });
    }

    if (changedPaths.length === 0) {
      return Object.freeze({
        schema: "pf2e-city-forge/state-patch-result",
        version: STATE_PATCH_VERSION,
        dryRun: false,
        noop: true,
        settlementId,
        revision: previous.revision,
        changedPaths,
        source: normalizedSource,
        state: StateService.getContext(previous)
      });
    }

    const updated = await SettlementService.update(settlementId, normalized, {
      expectedRevision: previous.revision
    });
    const result = Object.freeze({
      schema: "pf2e-city-forge/state-patch-result",
      version: STATE_PATCH_VERSION,
      dryRun: false,
      noop: false,
      settlementId,
      revision: updated.settlement.revision,
      changedPaths,
      source: normalizedSource,
      state: StateService.getContext(updated.settlement)
    });

    globalThis.Hooks?.callAll?.(PUBLIC_HOOKS.statePatched, result);
    return result;
  }
}

function applyDimensions(settlement, dimensions) {
  if (!dimensions || typeof dimensions !== "object") return;
  for (const key of STATE_DIMENSIONS) {
    if (!Object.prototype.hasOwnProperty.call(dimensions, key)) continue;
    if (STATE_LEVELS.includes(dimensions[key])) settlement.state[key] = dimensions[key];
  }
}

function applyConditionPatch(settlement, spec, source) {
  if (!spec || typeof spec !== "object") return;
  const map = new Map(settlement.state.conditions.map((entry) => [entry.id, structuredClone(entry)]));

  for (const entry of asArray(spec.upsert)) {
    const id = String(entry?.id ?? "").trim() || createId("state-condition");
    const merged = { ...(map.get(id) ?? {}), ...structuredClone(entry), id, source };
    map.set(id, merged);
  }

  for (const id of asArray(spec.removeIds)) map.delete(String(id));
  for (const id of asArray(spec.enableIds)) {
    const entry = map.get(String(id));
    if (entry) entry.enabled = true;
  }
  for (const id of asArray(spec.disableIds)) {
    const entry = map.get(String(id));
    if (entry) entry.enabled = false;
  }

  settlement.state.conditions = normalizeStateConditions([...map.values()]);
}

function applyMarketRulePatch(settlement, spec, source) {
  if (!spec || typeof spec !== "object") return;
  const map = new Map(settlement.state.modifiers.map((entry) => [entry.id, structuredClone(entry)]));

  for (const entry of asArray(spec.upsert)) {
    const id = String(entry?.id ?? "").trim() || createId("market-rule");
    map.set(id, { ...(map.get(id) ?? {}), ...structuredClone(entry), id, source });
  }
  for (const id of asArray(spec.removeIds)) map.delete(String(id));

  settlement.state.modifiers = normalizeMarketRules([...map.values()]);
}

function applyAccessRulePatch(settlement, spec, source) {
  if (!spec || typeof spec !== "object") return;
  const map = new Map(settlement.state.accessModifiers.map((entry) => [entry.id, structuredClone(entry)]));

  for (const entry of asArray(spec.upsert)) {
    const id = String(entry?.id ?? "").trim() || createId("access-rule");
    map.set(id, { ...(map.get(id) ?? {}), ...structuredClone(entry), id, source });
  }
  for (const id of asArray(spec.removeIds)) map.delete(String(id));

  settlement.state.accessModifiers = normalizeAccessRules([...map.values()]);
}

function applyFactionPatch(settlement, spec, source) {
  if (!spec || typeof spec !== "object") return;
  const map = new Map(settlement.state.factionModifiers.map((entry) => [entry.id, structuredClone(entry)]));

  for (const entry of asArray(spec.upsert)) {
    const id = String(entry?.id ?? "").trim() || createId("faction-state");
    map.set(id, { ...(map.get(id) ?? {}), ...structuredClone(entry), id, source });
  }
  for (const id of asArray(spec.removeIds)) map.delete(String(id));

  settlement.state.factionModifiers = normalizeFactionStateModifiers(
    [...map.values()],
    settlement.definition.factions
  );
}

function applyThreatPatch(settlement, spec) {
  if (!spec || typeof spec !== "object") return;
  const valid = new Set(settlement.definition.threats.map((entry) => entry.id));
  let ids = new Set(settlement.state.activeThreats.filter((id) => valid.has(id)));

  if (Array.isArray(spec.set)) {
    ids = new Set(spec.set.filter((id) => valid.has(id)));
  }
  for (const id of asArray(spec.add)) if (valid.has(id)) ids.add(id);
  for (const id of asArray(spec.remove)) ids.delete(id);

  settlement.state.activeThreats = [...ids];
}

function normalizePatchSource(source) {
  const type = String(source?.type ?? "campaign").trim() || "campaign";
  const id = source?.id == null ? null : String(source.id).trim() || null;
  const label = String(source?.label ?? "").trim();
  return Object.freeze({ type, id, label });
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function diffPaths(previous, next, prefix = "") {
  const paths = [];
  const keys = new Set([...Object.keys(previous ?? {}), ...Object.keys(next ?? {})]);

  for (const key of keys) {
    const path = prefix ? `${prefix}.${key}` : key;
    const a = previous?.[key];
    const b = next?.[key];

    if (isPlainObject(a) && isPlainObject(b)) {
      paths.push(...diffPaths(a, b, path));
      continue;
    }
    if (JSON.stringify(a) !== JSON.stringify(b)) paths.push(path);
  }
  return paths;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function localize(key, fallback) {
  const value = globalThis.game?.i18n?.localize?.(key);
  return value && value !== key ? value : fallback;
}
