import {
  DEFAULT_MARKET_ID,
  ECONOMY_CONTEXT_VERSION,
  MARKET_RULE_SCHEMA_VERSION,
  MARKET_SUBJECT_SCHEMA_VERSION
} from "../constants.js";
import { normalizeSettlement } from "../schema/normalizer.js";
import { FeatureService } from "./feature-service.js";
import { MarketRuleEngine } from "../rules/market-rule-engine.js";

export class EconomyService {
  static getContext(input, { marketId = DEFAULT_MARKET_ID } = {}) {
    const settlement = normalizeSettlement(input);
    const identity = settlement.definition.identity;
    const economy = settlement.definition.economy;
    const baseLevel = economy.baseLevel.mode === "fixed" ? economy.baseLevel.value : identity.level;
    const selectedMarket = marketId === DEFAULT_MARKET_ID
      ? null
      : economy.markets.find((market) => market.id === marketId && market.enabled) ?? null;

    const maxRank = !economy.services.spellcasting.enabled
      ? null
      : economy.services.spellcasting.mode === "fixed"
        ? economy.services.spellcasting.maxRank
        : deriveSpellRank(baseLevel);

    const featureEconomy = FeatureService.compileEconomy(settlement.definition.features);
    const inheritedRules = [
      ...economy.categoryRules,
      ...featureEconomy.rules,
      ...settlement.state.modifiers
    ];
    const inheritedAccessRules = [
      ...economy.accessRules,
      ...featureEconomy.accessRules,
      ...settlement.state.accessModifiers
    ];

    const inherit = selectedMarket?.inheritSettlementEconomy !== false;
    const rules = [
      ...(inherit ? inheritedRules : []),
      ...(selectedMarket?.rules ?? [])
    ];
    const accessRules = [
      ...(inherit ? inheritedAccessRules : []),
      ...(selectedMarket?.accessRules ?? [])
    ];

    return deepFreeze({
      schema: "pf2e-city-forge/economy",
      version: ECONOMY_CONTEXT_VERSION,
      ruleSchemaVersion: MARKET_RULE_SCHEMA_VERSION,
      subject: {
        schema: "pf2e-city-forge/market-subject",
        version: MARKET_SUBJECT_SCHEMA_VERSION
      },
      settlement: {
        id: settlement.id,
        uuid: settlement.links.journalUuid,
        name: identity.name,
        level: identity.level,
        type: identity.type
      },
      market: {
        id: selectedMarket?.id ?? DEFAULT_MARKET_ID,
        name: selectedMarket?.name ?? null,
        inherited: inherit
      },
      availability: {
        baseLevel,
        rarity: { ...economy.availability }
      },
      rules,
      accessRules,
      features: FeatureService.toContext(settlement.definition.features),
      services: {
        spellcasting: {
          available: economy.services.spellcasting.enabled,
          maxRank
        }
      },
      provenance: {
        source: "pf2e-city-forge",
        schemaVersion: settlement.schemaVersion,
        revision: settlement.revision
      }
    });
  }

  static evaluate(input, subject, options = {}) {
    return MarketRuleEngine.evaluate(this.getContext(input, options), subject);
  }

  static evaluateContext(context, subject) {
    return MarketRuleEngine.evaluate(context, subject);
  }

  static listMarkets(input) {
    const settlement = normalizeSettlement(input);
    return [
      { id: DEFAULT_MARKET_ID, name: null, virtual: true, enabled: true },
      ...settlement.definition.economy.markets.map((market) => ({
        id: market.id,
        name: market.name,
        virtual: false,
        enabled: market.enabled
      }))
    ];
  }
}

export function deriveSpellRank(level) {
  return Math.min(10, Math.max(0, Math.ceil(Number(level || 0) / 2)));
}

function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}
