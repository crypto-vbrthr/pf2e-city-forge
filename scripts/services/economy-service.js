import { DEFAULT_MARKET_ID } from "../constants.js";
import { normalizeSettlement } from "../schema/normalizer.js";

export class EconomyService {
  static getContext(input, { marketId = DEFAULT_MARKET_ID } = {}) {
    const settlement = normalizeSettlement(input);
    const identity = settlement.definition.identity;
    const economy = settlement.definition.economy;
    const baseLevel = economy.baseLevel.mode === "fixed" ? economy.baseLevel.value : identity.level;
    const selectedMarket = marketId === DEFAULT_MARKET_ID
      ? null
      : economy.markets.find((market) => market.id === marketId) ?? null;

    const maxRank = !economy.services.spellcasting.enabled
      ? null
      : economy.services.spellcasting.mode === "fixed"
        ? economy.services.spellcasting.maxRank
        : deriveSpellRank(baseLevel);

    return deepFreeze({
      schema: "pf2e-city-forge/economy",
      version: 1,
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
        inherited: selectedMarket?.inheritSettlementEconomy !== false
      },
      availability: {
        baseLevel,
        rarity: { ...economy.availability }
      },
      rules: [
        ...economy.categoryRules,
        ...(selectedMarket?.rules ?? []),
        ...settlement.state.modifiers
      ],
      accessRules: [...economy.accessRules],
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

  static listMarkets(input) {
    const settlement = normalizeSettlement(input);
    return [
      { id: DEFAULT_MARKET_ID, name: null, virtual: true },
      ...settlement.definition.economy.markets.map((market) => ({
        id: market.id,
        name: market.name,
        virtual: false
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
