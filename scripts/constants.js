export const MODULE_ID = "pf2e-city-forge";
export const MODULE_TITLE = "PF2e City Forge";
export const SCHEMA_VERSION = 7;
export const API_VERSION = 1;
export const ECONOMY_CONTEXT_VERSION = 1;
export const MARKET_RULE_SCHEMA_VERSION = 1;
export const MARKET_SUBJECT_SCHEMA_VERSION = 1;
export const POLITICS_CONTEXT_VERSION = 1;
export const STATE_CONTEXT_VERSION = 1;
export const POPULATION_CONTEXT_VERSION = 1;
export const INTEGRATION_CONTEXT_VERSION = 1;
export const STATE_PATCH_VERSION = 1;
export const FLAG_SCOPE = MODULE_ID;
export const FLAG_KEY = "settlement";
export const DOCUMENT_TYPE_FLAG = "documentType";
export const DOCUMENT_TYPE = "settlement";
export const FOLDER_NAME = "City Forge";
export const DEFAULT_MARKET_ID = "default";


export const API_STABILITY = "stable";
export const EXPORT_FORMAT_VERSION = 1;

export const PUBLIC_HOOKS = Object.freeze({
  ready: "pf2eCityForge.ready",
  integrationReady: "pf2eCityForge.integrationReady",
  settlementCreated: "pf2eCityForge.settlementCreated",
  settlementUpdated: "pf2eCityForge.settlementUpdated",
  settlementDeleted: "pf2eCityForge.settlementDeleted",
  statePatched: "pf2eCityForge.statePatched",
  templateChanged: "pf2eCityForge.templateChanged"
});

export const CONTRACT_VERSIONS = Object.freeze({
  api: API_VERSION,
  settlementSchema: SCHEMA_VERSION,
  economyContext: ECONOMY_CONTEXT_VERSION,
  marketRuleSchema: MARKET_RULE_SCHEMA_VERSION,
  marketSubjectSchema: MARKET_SUBJECT_SCHEMA_VERSION,
  politicsContext: POLITICS_CONTEXT_VERSION,
  stateContext: STATE_CONTEXT_VERSION,
  populationContext: POPULATION_CONTEXT_VERSION,
  integrationContext: INTEGRATION_CONTEXT_VERSION,
  statePatch: STATE_PATCH_VERSION,
  exportFormat: EXPORT_FORMAT_VERSION,
  generatorPreview: 1
});
