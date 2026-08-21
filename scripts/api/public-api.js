import { API_VERSION, SCHEMA_VERSION } from "../constants.js";
import { EconomyService } from "../services/economy-service.js";
import { SettlementService } from "../services/settlement-service.js";
import { ValidationService } from "../services/validation-service.js";
import { SettlementBrowser } from "../ui/settlement-browser.js";
import { SettlementEditor } from "../ui/settlement-editor.js";
import { MarketSourceService } from "../services/market-source-service.js";
import { LocationService } from "../services/location-service.js";
import { PoliticsService } from "../services/politics-service.js";
import { StateService } from "../services/state-service.js";

export function createPublicAPI() {
  return Object.freeze({
    version: API_VERSION,
    schemaVersion: SCHEMA_VERSION,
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
      state: true,
      dynamicState: true,
      stateContext: true,
      stateConditions: true,
      factionState: true,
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
      async openEditor(settlementId, options = {}) {
        return SettlementEditor.open(settlementId, options);
      }
    })
  });
}
