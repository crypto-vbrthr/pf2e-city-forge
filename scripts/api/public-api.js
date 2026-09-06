import { API_STABILITY, API_VERSION, CONTRACT_VERSIONS, PUBLIC_HOOKS, SCHEMA_VERSION } from "../constants.js";
import { EconomyService } from "../services/economy-service.js";
import { SettlementService } from "../services/settlement-service.js";
import { ValidationService } from "../services/validation-service.js";
import { SettlementBrowser } from "../ui/settlement-browser.js";
import { SettlementEditor } from "../ui/settlement-editor.js";
import { MarketSourceService } from "../services/market-source-service.js";
import { LocationService } from "../services/location-service.js";
import { PoliticsService } from "../services/politics-service.js";
import { StateService } from "../services/state-service.js";
import { IntegrationContextService } from "../services/integration-context-service.js";
import { StatePatchService } from "../services/state-patch-service.js";
import { SettlementTemplateService } from "../services/settlement-template-service.js";
import { SettlementGeneratorService } from "../services/settlement-generator-service.js";
import { SettlementGenerator } from "../ui/settlement-generator.js";
import { PopulationService } from "../services/population-service.js";
import { AncestryCatalogService } from "../services/ancestry-catalog-service.js";

export function createPublicAPI() {
  return Object.freeze({
    version: API_VERSION,
    stability: API_STABILITY,
    schemaVersion: SCHEMA_VERSION,
    contracts: CONTRACT_VERSIONS,
    hooks: PUBLIC_HOOKS,
    supports(capability) {
      return this.capabilities?.[capability] === true;
    },
    capabilities: Object.freeze({
      economy: true,
      economyRules: true,
      accessRules: true,
      features: true,
      marketProvider: true,
      marketSources: true,
      districts: true,
      locations: true,
      npcLinks: true,
      government: true,
      law: true,
      security: true,
      factions: true,
      politicsContext: true,
      structuredPopulation: true,
      populationContext: true,
      ancestryCatalog: true,
      crowdIntegration: true,
      state: true,
      dynamicState: true,
      stateContext: true,
      stateConditions: true,
      factionState: true,
      integrationContext: true,
      sceneResolution: true,
      campaignIntegration: true,
      weatherIntegration: true,
      atmosphereIntegration: true,
      statePatch: true,
      optimisticRevisions: true,
      noOpStatePatches: true,
      sceneResolutionDetails: true,
      stablePublicApi: true,
      generator: true,
      generatorTemplates: true,
      customTemplates: true,
      browserFilters: true,
      embeddedEditor: false
    }),
    settlements: Object.freeze({
      async list() {
        return (await SettlementService.list()).map(({ settlement }) => structuredClone(settlement));
      },
      async get(id) {
        const row = await SettlementService.get(id);
        return row ? structuredClone(row.settlement) : null;
      },
      async getByUuid(uuid) {
        const row = await SettlementService.getByUuid(uuid);
        return row ? structuredClone(row.settlement) : null;
      }
    }),
    economy: Object.freeze({
      async getContext(settlementId, options = {}) {
        const row = await SettlementService.get(settlementId);
        return row ? EconomyService.getContext(row.settlement, options) : null;
      },
      async getMarkets(settlementId) {
        const row = await SettlementService.get(settlementId);
        return row ? EconomyService.listMarkets(row.settlement) : [];
      },
      async evaluate(settlementId, subject, options = {}) {
        const row = await SettlementService.get(settlementId);
        return row ? EconomyService.evaluate(row.settlement, subject, options) : null;
      },
      evaluateContext(context, subject) {
        return EconomyService.evaluateContext(context, subject);
      },
      async getSources() {
        return structuredClone(await MarketSourceService.listSources());
      },
      async getSource(sourceId) {
        const source = await MarketSourceService.getSource(sourceId);
        return source ? structuredClone(source) : null;
      },
      async getContextForSource(sourceId) {
        return MarketSourceService.getContext(sourceId);
      }
    }),
    locations: Object.freeze({
      async getGraph(settlementId) {
        const row = await SettlementService.get(settlementId);
        return row ? LocationService.getGraph(row.settlement) : null;
      },
      async listDistricts(settlementId) {
        const row = await SettlementService.get(settlementId);
        return row ? structuredClone(LocationService.listDistricts(row.settlement)) : [];
      },
      async listLocations(settlementId, options = {}) {
        const row = await SettlementService.get(settlementId);
        return row ? structuredClone(LocationService.listLocations(row.settlement, options)) : [];
      },
      async listNpcLinks(settlementId, options = {}) {
        const row = await SettlementService.get(settlementId);
        return row ? structuredClone(LocationService.listNpcLinks(row.settlement, options)) : [];
      },
      async getDistrict(settlementId, districtId) {
        const row = await SettlementService.get(settlementId);
        return row ? structuredClone(LocationService.getDistrict(row.settlement, districtId)) : null;
      },
      async getLocation(settlementId, locationId) {
        const row = await SettlementService.get(settlementId);
        return row ? structuredClone(LocationService.getLocation(row.settlement, locationId)) : null;
      }
    }),
    population: Object.freeze({
      async getContext(settlementId, options = {}) {
        const row = await SettlementService.get(settlementId);
        return row ? PopulationService.getContext(row.settlement, options) : null;
      },
      async listAncestries(settlementId) {
        const row = await SettlementService.get(settlementId);
        return row ? structuredClone(PopulationService.listAncestries(row.settlement)) : [];
      },
      async getAncestryCatalog(options = {}) {
        return structuredClone(await AncestryCatalogService.list(options));
      }
    }),
    politics: Object.freeze({
      async getContext(settlementId) {
        const row = await SettlementService.get(settlementId);
        return row ? PoliticsService.getContext(row.settlement) : null;
      },
      async listFactions(settlementId) {
        const row = await SettlementService.get(settlementId);
        return row ? structuredClone(PoliticsService.listFactions(row.settlement)) : [];
      },
      async getFaction(settlementId, factionId) {
        const row = await SettlementService.get(settlementId);
        return row ? structuredClone(PoliticsService.getFaction(row.settlement, factionId)) : null;
      },
      async listLaws(settlementId) {
        const row = await SettlementService.get(settlementId);
        return row ? structuredClone(PoliticsService.listLaws(row.settlement)) : [];
      },
      async getLaw(settlementId, lawId) {
        const row = await SettlementService.get(settlementId);
        return row ? structuredClone(PoliticsService.getLaw(row.settlement, lawId)) : null;
      }
    }),
    state: Object.freeze({
      async getContext(settlementId) {
        const row = await SettlementService.get(settlementId);
        return row ? StateService.getContext(row.settlement) : null;
      },
      async getEffectiveDimensions(settlementId) {
        const row = await SettlementService.get(settlementId);
        return row ? structuredClone(StateService.getEffectiveDimensions(row.settlement)) : null;
      },
      async listConditions(settlementId, options = {}) {
        const row = await SettlementService.get(settlementId);
        return row ? structuredClone(StateService.listConditions(row.settlement, options)) : [];
      },
      async listFactionState(settlementId) {
        const row = await SettlementService.get(settlementId);
        return row ? structuredClone(StateService.listFactionState(row.settlement)) : [];
      },
      async applyPatch(settlementId, patch, options = {}) {
        return StatePatchService.apply(settlementId, patch, options);
      }
    }),
    integrations: Object.freeze({
      getStatus() {
        return structuredClone(IntegrationContextService.getStatus());
      },
      campaign: Object.freeze({
        async getContext(settlementId) {
          const row = await SettlementService.get(settlementId);
          return row ? IntegrationContextService.getCampaignContext(row.settlement) : null;
        },
        async applyStatePatch(settlementId, patch, options = {}) {
          return StatePatchService.apply(settlementId, patch, options);
        }
      }),
      weather: Object.freeze({
        async getContext(settlementId, options = {}) {
          const row = await SettlementService.get(settlementId);
          return row ? IntegrationContextService.getWeatherContext(row.settlement, options) : null;
        }
      }),
      crowd: Object.freeze({
        async getContext(settlementId, options = {}) {
          const row = await SettlementService.get(settlementId);
          return row ? PopulationService.getContext(row.settlement, options) : null;
        }
      }),
      atmosphere: Object.freeze({
        async getContext(settlementId, options = {}) {
          const row = await SettlementService.get(settlementId);
          return row ? IntegrationContextService.getAtmosphereContext(row.settlement, options) : null;
        }
      }),
      async resolveScene(sceneUuid) {
        const rows = await SettlementService.list();
        return IntegrationContextService.resolveScene(
          rows.map(({ settlement }) => settlement),
          sceneUuid
        );
      },
      async getSceneResolution(sceneUuid) {
        const rows = await SettlementService.list();
        return IntegrationContextService.getSceneResolution(
          rows.map(({ settlement }) => settlement),
          sceneUuid
        );
      },
      async getContextForScene(sceneUuid, consumer = "atmosphere") {
        const rows = await SettlementService.list();
        const settlements = rows.map(({ settlement }) => settlement);
        const match = IntegrationContextService.bestSceneMatch(settlements, sceneUuid);
        if (!match) return null;

        const settlement = settlements.find((entry) => entry.id === match.settlement.id);
        if (!settlement) return null;

        const options = {
          sceneUuid,
          districtId: match.district?.id ?? null,
          locationId: match.location?.id ?? null
        };

        if (consumer === "campaign") return IntegrationContextService.getCampaignContext(settlement);
        if (consumer === "weather") return IntegrationContextService.getWeatherContext(settlement, options);
        if (consumer === "crowd" || consumer === "population") return PopulationService.getContext(settlement, options);
        return IntegrationContextService.getAtmosphereContext(settlement, options);
      }
    }),
    generator: Object.freeze({
      async listTemplates() {
        return structuredClone(await SettlementTemplateService.list());
      },
      async getTemplate(templateId) {
        const template = await SettlementTemplateService.get(templateId);
        return template ? structuredClone(template) : null;
      },
      async getDefaults(templateId = "builtin:balanced", seed = "city-forge") {
        return structuredClone(await SettlementGeneratorService.getDefaults(templateId, seed));
      },
      async preview(options = {}) {
        return SettlementGeneratorService.generate(options);
      },
      async create(options = {}) {
        return SettlementGeneratorService.create(options);
      },
      async saveTemplateFromSettlement(settlementId, label = "") {
        const row = await SettlementService.get(settlementId);
        if (!row) return null;
        return SettlementTemplateService.saveFromSettlement(row.settlement, label);
      },
      async deleteTemplate(templateId) {
        return SettlementTemplateService.delete(templateId);
      }
    }),
    validation: Object.freeze({
      validate(settlement) {
        return ValidationService.validate(settlement);
      }
    }),
    ui: Object.freeze({
      openBrowser(options = {}) {
        return SettlementBrowser.open(options);
      },
      openGenerator(options = {}) {
        return SettlementGenerator.open(options);
      },
      async openEditor(settlementId, options = {}) {
        return SettlementEditor.open(settlementId, options);
      }
    })
  });
}
