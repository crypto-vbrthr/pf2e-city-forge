# City Forge ↔ Market Forge Integration Contract

## Status in City Forge 0.4.0

City Forge exposes a first-class live market-source contract. It still has **no dependency on Market Forge**.

Recommended companion build:

- City Forge 0.4.0
- Market Forge 0.2.0

## Source discovery

```js
const city = game.modules.get("pf2e-city-forge")?.api;

const sources = await city.economy.getSources();
```

Each source contains:

```js
{
  id,
  settlementId,
  marketId,
  settlementName,
  settlementLevel,
  settlementType,
  marketName,
  marketLabel,
  virtual,
  revision,
  label
}
```

The virtual default market is always available. Enabled special markets are returned automatically.

## Context retrieval

```js
const context = await city.economy.getContextForSource(sourceId);
```

The returned object remains the read-only `SettlementEconomyContext` v1.

Consumers evaluate their own catalog-shaped subject:

```js
const result = city.economy.evaluateContext(context, {
  sourceKind: "item",
  uuid: entry.uuid,
  itemType: entry.itemType,
  category: entry.category,
  level: entry.level,
  rarity: entry.rarity,
  traits: entry.traits,
  slug: entry.slug
});
```

For spell-backed scrolls/wands:

```js
const result = city.economy.evaluateContext(context, {
  sourceKind: "spell",
  uuid: spell.uuid,
  level: generatedItemLevel,
  rarity: spell.rarity,
  traits: spell.traits,
  traditions: spell.traditions,
  slug: spell.slug
});
```

## Ownership boundary

City Forge owns:

- settlement definition
- baseline economy
- settlement features
- access rules
- dynamic settlement modifiers
- market-source identity
- derived economy context

Market Forge owns:

- compendium sources
- market profile names
- catalog indexing
- display mode for unavailable entries
- concrete buy/sell multipliers
- carts
- transactions
- permissions
- inventory/currency mutation
- receipts

Neither module writes into the other's persistent data.

## Live-link behavior

A consumer should store the City Forge `sourceId`, not a copied context.

When the consumer needs availability, it requests a fresh context from City Forge.

Consumers can invalidate cached state when City Forge emits the following hooks. City Forge 0.4.0 relays settlement Journal changes to remote clients as the same public events:

- `pf2eCityForge.ready`
- `pf2eCityForge.settlementCreated`
- `pf2eCityForge.settlementUpdated`
- `pf2eCityForge.settlementDeleted`

## Market Forge 0.2.0 implementation

Market Forge 0.2.0 follows the contract as a live provider:

- manual or City Forge availability per profile
- fail-closed when the linked source cannot be resolved
- City Forge level/rarity/access rules replace manual Market Forge availability gates
- Market Forge compendium-source restrictions remain active
- City Forge buy-price multipliers compose with the Market Forge buy multiplier
- authoritative GM checkout requests a fresh City Forge context before product revalidation
- no player-supplied provider result is trusted

This preserves the core invariant that visible catalog availability and checkout availability share the same rules source.

## City Forge 0.5.0 note

The Districts, Locations & NPC Links block is additive and does not change the Market Forge provider contract. Market Forge 0.2.0 remains compatible with City Forge 0.5.0 without modification.


## Dynamic state overlays in City Forge 0.7.0

City Forge 0.7.0 does not require a Market Forge update.

The existing live provider contract already retrieves a fresh `SettlementEconomyContext`. The context now also contains:

- temporary state Market Rules from `state.modifiers`
- temporary state Access Rules from `state.accessModifiers`

This means a live-linked Market Forge 0.2.0 profile automatically reflects saved temporary settlement-state changes such as:

- emergency price multipliers
- reduced or increased effective item-level availability
- temporary rarity/access restrictions
- temporary grants of access

The authority boundary is unchanged. Market Forge still refreshes the City Forge context during authoritative GM checkout and does not trust client-supplied provider results.
