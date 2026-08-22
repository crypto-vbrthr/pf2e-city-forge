import { normalizeGeneratorOptions, suggestGeneratorValues } from "../schema/generator-schema.js";
import { normalizeSettlement } from "../schema/normalizer.js";
import { SettlementTemplateService } from "./settlement-template-service.js";
import { SettlementService } from "./settlement-service.js";
import { ValidationService } from "./validation-service.js";

export class SettlementGeneratorService {
  static async getDefaults(templateId = "builtin:balanced", seed = "city-forge") {
    const template = await SettlementTemplateService.get(templateId)
      ?? await SettlementTemplateService.get("builtin:balanced");

    const defaults = template?.defaults ?? {};
    const type = defaults.type ?? "village";
    const suggested = suggestGeneratorValues({
      type,
      seed,
      levelRange: defaults.levelRange ?? null,
      populationRange: defaults.populationRange ?? null
    });

    return {
      templateId: template?.id ?? "builtin:balanced",
      name: "",
      region: "",
      type,
      level: template?.kind === "builtin" ? suggested.level : (defaults.level ?? suggested.level),
      population: template?.kind === "builtin" ? suggested.population : (defaults.population ?? suggested.population),
      climate: defaults.climate ?? "",
      terrain: defaults.terrain ?? "other",
      seed,
      includePlaces: true,
      includePolitics: true,
      includeEconomy: true,
      includeFeatures: true
    };
  }

  static async generate(options = {}) {
    const normalized = normalizeGeneratorOptions(options);
    const settlement = normalizeSettlement(
      await SettlementTemplateService.instantiate(normalized.templateId, normalized)
    );
    const validation = ValidationService.validate(settlement);

    return Object.freeze({
      schema: "pf2e-city-forge/generator-preview",
      version: 1,
      options: structuredClone(normalized),
      settlement: structuredClone(settlement),
      validation: structuredClone(validation),
      summary: summarize(settlement)
    });
  }

  static async create(options = {}) {
    const generated = await this.generate(options);
    const settlement = generated.settlement;

    const row = await SettlementService.create({
      definition: settlement.definition,
      state: settlement.state,
      links: {
        journalUuid: null,
        sceneUuids: [],
        campaignIds: []
      }
    });

    return Object.freeze({
      row,
      preview: generated
    });
  }
}

function summarize(settlement) {
  return {
    districts: settlement.definition.districts.length,
    locations: settlement.definition.locations.length,
    factions: settlement.definition.factions.length,
    features: settlement.definition.features.length,
    industries: [...settlement.definition.economy.industries],
    activeConditions: settlement.state.conditions.filter((entry) => entry.enabled !== false).length
  };
}
