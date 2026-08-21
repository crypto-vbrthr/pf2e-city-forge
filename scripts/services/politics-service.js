import { POLITICS_CONTEXT_VERSION } from "../constants.js";
import { normalizeSettlement } from "../schema/normalizer.js";

export class PoliticsService {
  static getContext(input) {
    const settlement = normalizeSettlement(input);
    const districts = settlement.definition.districts;
    const locations = settlement.definition.locations;
    const npcLinks = settlement.definition.npcs;
    const punishments = settlement.definition.law.punishments;

    const districtById = new Map(districts.map((entry) => [entry.id, entry]));
    const locationById = new Map(locations.map((entry) => [entry.id, entry]));
    const npcById = new Map(npcLinks.map((entry) => [entry.id, entry]));
    const punishmentById = new Map(punishments.map((entry) => [entry.id, entry]));

    const laws = settlement.definition.law.laws.map((law) => ({
      ...structuredClone(law),
      districtName: law.districtId ? districtById.get(law.districtId)?.name ?? null : null,
      punishmentName: law.punishmentId ? punishmentById.get(law.punishmentId)?.name ?? null : null
    }));

    const security = {
      ...structuredClone(settlement.definition.security),
      commanderNpc: settlement.definition.security.commanderNpcId
        ? structuredClone(npcById.get(settlement.definition.security.commanderNpcId) ?? null)
        : null,
      headquartersLocation: settlement.definition.security.headquartersLocationId
        ? structuredClone(locationById.get(settlement.definition.security.headquartersLocationId) ?? null)
        : null
    };

    const factions = settlement.definition.factions.map((faction) => ({
      ...structuredClone(faction),
      leaderNpc: faction.leaderNpcId ? structuredClone(npcById.get(faction.leaderNpcId) ?? null) : null,
      districtName: faction.districtId ? districtById.get(faction.districtId)?.name ?? null : null,
      locationName: faction.locationId ? locationById.get(faction.locationId)?.name ?? null : null
    }));

    return deepFreeze({
      schema: "pf2e-city-forge/politics-context",
      version: POLITICS_CONTEXT_VERSION,
      settlement: {
        id: settlement.id,
        uuid: settlement.links.journalUuid,
        name: settlement.definition.identity.name,
        revision: settlement.revision
      },
      governance: structuredClone(settlement.definition.governance),
      law: {
        complexity: settlement.definition.law.complexity,
        documentation: settlement.definition.law.documentation,
        notes: settlement.definition.law.notes,
        laws,
        punishments: structuredClone(punishments)
      },
      security,
      factions
    });
  }

  static listFactions(input) {
    return this.getContext(input).factions;
  }

  static getFaction(input, factionId) {
    return this.getContext(input).factions.find((entry) => entry.id === factionId) ?? null;
  }

  static listLaws(input) {
    return this.getContext(input).law.laws;
  }

  static getLaw(input, lawId) {
    return this.getContext(input).law.laws.find((entry) => entry.id === lawId) ?? null;
  }
}

function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}
