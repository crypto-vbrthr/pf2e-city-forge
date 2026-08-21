import { DEFAULT_MARKET_ID } from "../constants.js";
import { EconomyService } from "./economy-service.js";
import { SettlementService } from "./settlement-service.js";

const SEPARATOR = "::";

export class MarketSourceService {
  static async listSources() {
    const rows = await SettlementService.list();
    const sources = [];

    for (const { settlement } of rows) {
      const markets = EconomyService.listMarkets(settlement).filter((market) => market.enabled !== false);
      for (const market of markets) {
        sources.push(this.#toDescriptor(settlement, market));
      }
    }

    return sources.sort((a, b) =>
      a.settlementName.localeCompare(b.settlementName, globalThis.game?.i18n?.lang)
      || a.marketLabel.localeCompare(b.marketLabel, globalThis.game?.i18n?.lang)
    );
  }

  static async getSource(sourceId) {
    const parsed = this.parseSourceId(sourceId);
    if (!parsed) return null;

    const row = await SettlementService.get(parsed.settlementId);
    if (!row) return null;

    const market = EconomyService.listMarkets(row.settlement)
      .find((entry) => entry.id === parsed.marketId && entry.enabled !== false);
    if (!market) return null;

    return this.#toDescriptor(row.settlement, market);
  }

  static async getContext(sourceId) {
    const parsed = this.parseSourceId(sourceId);
    if (!parsed) return null;

    const row = await SettlementService.get(parsed.settlementId);
    if (!row) return null;

    return EconomyService.getContext(row.settlement, { marketId: parsed.marketId });
  }

  static createSourceId(settlementId, marketId = DEFAULT_MARKET_ID) {
    if (!settlementId) throw new TypeError("Settlement id is required.");
    return `${String(settlementId)}${SEPARATOR}${String(marketId || DEFAULT_MARKET_ID)}`;
  }

  static parseSourceId(sourceId) {
    if (typeof sourceId !== "string" || !sourceId) return null;
    const index = sourceId.lastIndexOf(SEPARATOR);
    if (index <= 0) return null;

    const settlementId = sourceId.slice(0, index);
    const marketId = sourceId.slice(index + SEPARATOR.length) || DEFAULT_MARKET_ID;
    if (!settlementId) return null;
    return { settlementId, marketId };
  }

  static #toDescriptor(settlement, market) {
    const marketLabel = market.virtual || !market.name
      ? localize("CITYFORGE.MarketProvider.DefaultMarket", "Allgemeiner Markt")
      : market.name;

    return Object.freeze({
      id: this.createSourceId(settlement.id, market.id),
      settlementId: settlement.id,
      marketId: market.id,
      settlementName: settlement.definition.identity.name,
      settlementLevel: settlement.definition.identity.level,
      settlementType: settlement.definition.identity.type,
      marketName: market.name,
      marketLabel,
      virtual: market.virtual === true,
      revision: settlement.revision,
      label: `${settlement.definition.identity.name} · ${marketLabel}`
    });
  }
}

function localize(key, fallback) {
  const value = globalThis.game?.i18n?.localize?.(key);
  return value && value !== key ? value : fallback;
}
