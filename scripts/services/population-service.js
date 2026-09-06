import { POPULATION_CONTEXT_VERSION } from "../constants.js";
import { normalizeSettlement } from "../schema/normalizer.js";
import { ancestrySemanticKey, parsePopulationPercentage } from "../schema/population-utils.js";

export class PopulationService {
  static getContext(settlement, options = {}) {
    const normalized = normalizeSettlement(settlement);
    const population = normalized.definition.population;
    const rows = aggregateAncestries(population.ancestries);

    const explicitOtherPercentage = sumPercentages(
      rows.filter((entry) => entry.source === "other")
    );
    const allocatedPercentage = sumPercentages(rows);
    const unallocatedPercentage = Math.max(0, roundPercentage(100 - allocatedPercentage));
    const effectiveOtherPercentage = roundPercentage(
      explicitOtherPercentage + unallocatedPercentage
    );
    const overAllocated = allocatedPercentage > 100;
    const weights = buildEffectiveWeights(rows, effectiveOtherPercentage);

    return deepFreeze({
      schema: "pf2e-city-forge/population-context",
      version: POPULATION_CONTEXT_VERSION,
      settlement: {
        id: normalized.id,
        name: normalized.definition.identity.name,
        revision: normalized.revision,
        total: population.total
      },
      scope: {
        sceneUuid: options.sceneUuid ?? null,
        districtId: options.districtId ?? null,
        locationId: options.locationId ?? null
      },
      ancestries: rows,
      weights,
      distribution: {
        allocatedPercentage,
        unallocatedPercentage,
        explicitOtherPercentage,
        effectiveOtherPercentage,
        overAllocated,
        complete: allocatedPercentage >= 100 && !overAllocated,
        valid: !overAllocated
      },
      languages: [...population.languages],
      religions: population.religions.map((entry) => ({
        id: entry.id,
        name: entry.name,
        status: entry.status
      })),
      ownership: {
        cityForge: ["settlement-population", "ancestry-distribution"],
        crowdForge: ["crowd-generation", "sampling-policy"]
      }
    });
  }

  static listAncestries(settlement) {
    return this.getContext(settlement).ancestries;
  }
}

function aggregateAncestries(entries = []) {
  const aggregated = new Map();

  for (const entry of entries) {
    const percentage = parsePopulationPercentage(entry?.percentage);
    if (percentage == null) continue;

    const key = ancestrySemanticKey(entry);
    const current = aggregated.get(key);

    if (!current) {
      aggregated.set(key, {
        key,
        rowIds: entry?.id ? [String(entry.id)] : [],
        slug: entry?.slug ? String(entry.slug) : null,
        name: String(entry?.name ?? "").trim(),
        source: normalizeSource(entry?.source),
        uuid: entry?.uuid ? String(entry.uuid) : null,
        percentage
      });
      continue;
    }

    current.percentage = roundPercentage(current.percentage + percentage);
    if (entry?.id) current.rowIds.push(String(entry.id));
    if (!current.name && entry?.name) current.name = String(entry.name);
    if (!current.slug && entry?.slug) current.slug = String(entry.slug);
    if (!current.uuid && entry?.uuid) current.uuid = String(entry.uuid);
  }

  return [...aggregated.values()]
    .map((entry) => ({
      ...entry,
      rowIds: [...new Set(entry.rowIds)]
    }))
    .sort((a, b) => {
      if (a.source === "other" && b.source !== "other") return 1;
      if (b.source === "other" && a.source !== "other") return -1;
      return b.percentage - a.percentage || a.name.localeCompare(b.name);
    });
}


function normalizeSource(source) {
  return ["pf2e", "custom", "other"].includes(source) ? source : "custom";
}

function buildEffectiveWeights(rows, effectiveOtherPercentage) {
  const weights = rows
    .filter((entry) => entry.source !== "other" && entry.percentage > 0)
    .map((entry) => ({
      key: entry.key,
      source: entry.source,
      percentage: entry.percentage
    }));

  if (effectiveOtherPercentage > 0) {
    weights.push({
      key: "other",
      source: "other",
      percentage: effectiveOtherPercentage
    });
  }

  return weights;
}

function sumPercentages(entries) {
  return roundPercentage(entries.reduce(
    (sum, entry) => sum + (parsePopulationPercentage(entry?.percentage) ?? 0),
    0
  ));
}

function roundPercentage(value) {
  return Math.round((Number(value) + Number.EPSILON) * 1000) / 1000;
}

function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}
