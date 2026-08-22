import { INTEGRATION_CONTEXT_VERSION } from "../constants.js";
import { normalizeSettlement } from "../schema/normalizer.js";
import { LocationService } from "./location-service.js";
import { PoliticsService } from "./politics-service.js";
import { StateService } from "./state-service.js";

export const OPTIONAL_INTEGRATIONS = Object.freeze({
  campaign: Object.freeze({
    moduleId: "campaign-forge",
    label: "Campaign Forge",
    role: "state-writer"
  }),
  weather: Object.freeze({
    moduleId: "pf2e-weather-forge",
    label: "Weather Forge",
    role: "environment-consumer"
  }),
  atmosphere: Object.freeze({
    moduleId: "pf2e-atmosphere-forge",
    label: "Atmosphere Forge",
    role: "atmosphere-consumer"
  })
});

export class IntegrationContextService {
  static getStatus() {
    return Object.freeze(Object.fromEntries(
      Object.entries(OPTIONAL_INTEGRATIONS).map(([key, descriptor]) => {
        const module = globalThis.game?.modules?.get?.(descriptor.moduleId) ?? null;
        return [key, Object.freeze({
          id: key,
          moduleId: descriptor.moduleId,
          label: descriptor.label,
          role: descriptor.role,
          installed: Boolean(module),
          active: Boolean(module?.active),
          apiExposed: Boolean(module?.api)
        })];
      })
    ));
  }

  static getCampaignContext(input) {
    const settlement = normalizeSettlement(input);
    const locations = LocationService.getGraph(settlement);
    const politics = PoliticsService.getContext(settlement);
    const state = StateService.getContext(settlement);

    return deepFreeze({
      schema: "pf2e-city-forge/campaign-context",
      version: INTEGRATION_CONTEXT_VERSION,
      settlement: baseSettlement(settlement),
      targets: {
        settlement: {
          id: settlement.id,
          name: settlement.definition.identity.name
        },
        districts: locations.districts.map((entry) => pickTarget(entry, "district")),
        locations: locations.locations.map((entry) => pickTarget(entry, "location")),
        npcLinks: locations.npcLinks.map((entry) => ({
          id: entry.id,
          type: "npc-link",
          actorUuid: entry.actorUuid,
          role: entry.role,
          districtId: entry.districtId,
          locationId: entry.locationId
        })),
        factions: politics.factions.map((entry) => ({
          id: entry.id,
          type: "faction",
          name: entry.name,
          influence: entry.influence,
          governmentStance: entry.governmentStance
        })),
        laws: politics.law.laws.map((entry) => ({
          id: entry.id,
          type: "law",
          name: entry.name,
          category: entry.category,
          status: entry.status,
          districtId: entry.districtId
        })),
        threats: settlement.definition.threats.map((entry) => ({
          id: entry.id,
          type: "threat",
          name: entry.name,
          active: settlement.state.activeThreats.includes(entry.id)
        })),
        conditions: state.conditions.map((entry) => ({
          id: entry.id,
          type: "state-condition",
          label: entry.label,
          conditionType: entry.type,
          enabled: entry.enabled
        }))
      },
      state,
      politics,
      mutation: {
        schema: "pf2e-city-forge/state-patch",
        version: 1,
        api: "game.modules.get('pf2e-city-forge').api.state.applyPatch"
      }
    });
  }

  static getWeatherContext(input, options = {}) {
    const settlement = normalizeSettlement(input);
    const graph = LocationService.getGraph(settlement);
    const scope = resolveScope(settlement, graph, options);

    return deepFreeze({
      schema: "pf2e-city-forge/weather-context",
      version: INTEGRATION_CONTEXT_VERSION,
      settlement: {
        ...baseSettlement(settlement),
        type: settlement.definition.identity.type,
        level: settlement.definition.identity.level,
        traits: structuredClone(settlement.definition.identity.traits)
      },
      geography: structuredClone(settlement.definition.geography),
      scope,
      scenes: {
        settlement: structuredClone(settlement.links.sceneUuids),
        districts: graph.districts
          .filter((entry) => entry.sceneUuid)
          .map((entry) => ({ id: entry.id, name: entry.name, sceneUuid: entry.sceneUuid })),
        locations: graph.locations
          .filter((entry) => entry.sceneUuid)
          .map((entry) => ({
            id: entry.id,
            districtId: entry.districtId,
            name: entry.name,
            type: entry.type,
            traits: structuredClone(entry.traits),
            sceneUuid: entry.sceneUuid
          }))
      },
      ownership: {
        cityForge: ["settlement", "geography", "place-links"],
        weatherForge: ["current-weather", "forecast", "weather-history", "weather-effects"]
      }
    });
  }

  static getAtmosphereContext(input, options = {}) {
    const settlement = normalizeSettlement(input);
    const graph = LocationService.getGraph(settlement);
    const state = StateService.getContext(settlement);
    const politics = PoliticsService.getContext(settlement);
    const scope = resolveScope(settlement, graph, options);

    const factionStateById = new Map(state.factions.map((entry) => [entry.id, entry]));

    return deepFreeze({
      schema: "pf2e-city-forge/atmosphere-context",
      version: INTEGRATION_CONTEXT_VERSION,
      settlement: {
        ...baseSettlement(settlement),
        type: settlement.definition.identity.type,
        level: settlement.definition.identity.level,
        traits: structuredClone(settlement.definition.identity.traits)
      },
      geography: structuredClone(settlement.definition.geography),
      scope,
      state: {
        dimensions: structuredClone(state.dimensions),
        activeConditions: structuredClone(state.activeConditions),
        activeThreats: structuredClone(state.activeThreats)
      },
      civic: {
        governmentForm: politics.governance.form,
        legitimacy: politics.governance.legitimacy,
        corruption: structuredClone(politics.governance.corruption),
        lawComplexity: politics.law.complexity,
        security: {
          type: politics.security.type,
          readiness: politics.security.readiness,
          competence: politics.security.competence
        },
        factions: politics.factions.map((entry) => ({
          id: entry.id,
          name: entry.name,
          type: entry.type,
          visibility: entry.visibility,
          baselineInfluence: entry.influence,
          effectiveInfluence: factionStateById.get(entry.id)?.effectiveInfluence ?? entry.influence,
          baselineStance: entry.governmentStance,
          effectiveStance: factionStateById.get(entry.id)?.effectiveStance ?? entry.governmentStance
        }))
      },
      ownership: {
        cityForge: ["settlement", "place", "civic-context", "dynamic-state"],
        atmosphereForge: ["narrative-atmosphere", "sounds", "smells", "sensory-details"],
        weatherForge: ["current-weather", "forecast"]
      }
    });
  }

  static resolveScene(settlements, sceneUuid) {
    if (!sceneUuid || !Array.isArray(settlements)) return [];
    const matches = [];

    for (const raw of settlements) {
      const settlement = normalizeSettlement(raw);
      const graph = LocationService.getGraph(settlement);

      for (const location of graph.locations) {
        if (location.sceneUuid !== sceneUuid) continue;
        const district = location.districtId
          ? graph.districts.find((entry) => entry.id === location.districtId) ?? null
          : null;
        matches.push(sceneMatch(settlement, sceneUuid, "location", 3, district, location));
      }

      for (const district of graph.districts) {
        if (district.sceneUuid !== sceneUuid) continue;
        matches.push(sceneMatch(settlement, sceneUuid, "district", 2, district, null));
      }

      if (settlement.links.sceneUuids.includes(sceneUuid)) {
        matches.push(sceneMatch(settlement, sceneUuid, "settlement", 1, null, null));
      }
    }

    return deepFreeze(
      matches.sort((a, b) =>
        b.specificity - a.specificity
        || a.settlement.name.localeCompare(b.settlement.name)
      )
    );
  }

  static bestSceneMatch(settlements, sceneUuid) {
    return this.resolveScene(settlements, sceneUuid)[0] ?? null;
  }

  static getSceneResolution(settlements, sceneUuid) {
    const matches = this.resolveScene(settlements, sceneUuid);
    const best = matches[0] ?? null;
    const bestSpecificity = best?.specificity ?? 0;
    const equallySpecific = matches.filter((entry) => entry.specificity === bestSpecificity);
    return deepFreeze({
      schema: "pf2e-city-forge/scene-resolution",
      version: INTEGRATION_CONTEXT_VERSION,
      sceneUuid: sceneUuid ?? null,
      matches,
      best,
      ambiguous: equallySpecific.length > 1,
      equallySpecific
    });
  }
}

function resolveScope(settlement, graph, { districtId = null, locationId = null, sceneUuid = null } = {}) {
  let location = locationId
    ? graph.locations.find((entry) => entry.id === locationId) ?? null
    : null;

  let district = districtId
    ? graph.districts.find((entry) => entry.id === districtId) ?? null
    : null;

  if (location?.districtId) {
    district = graph.districts.find((entry) => entry.id === location.districtId) ?? district;
  }

  if (sceneUuid && !location && !district) {
    location = graph.locations.find((entry) => entry.sceneUuid === sceneUuid) ?? null;
    if (location?.districtId) {
      district = graph.districts.find((entry) => entry.id === location.districtId) ?? null;
    } else {
      district = graph.districts.find((entry) => entry.sceneUuid === sceneUuid) ?? null;
    }
  }

  return {
    district: district ? structuredClone(district) : null,
    location: location ? structuredClone(location) : null,
    sceneUuid: sceneUuid
      ?? location?.sceneUuid
      ?? district?.sceneUuid
      ?? null
  };
}

function baseSettlement(settlement) {
  return {
    id: settlement.id,
    uuid: settlement.links.journalUuid,
    name: settlement.definition.identity.name,
    revision: settlement.revision
  };
}

function pickTarget(entry, type) {
  return {
    id: entry.id,
    type,
    name: entry.name,
    sceneUuid: entry.sceneUuid ?? null,
    journalUuid: entry.journalUuid ?? null
  };
}

function sceneMatch(settlement, sceneUuid, scope, specificity, district, location) {
  return {
    sceneUuid,
    specificity,
    scope,
    settlement: baseSettlement(settlement),
    district: district ? {
      id: district.id,
      name: district.name,
      type: district.type
    } : null,
    location: location ? {
      id: location.id,
      name: location.name,
      type: location.type,
      districtId: location.districtId
    } : null
  };
}

function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}
