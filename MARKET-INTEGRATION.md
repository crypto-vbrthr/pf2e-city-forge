# City Forge ↔ Market Forge Integration Contract

## Status in City Forge 0.3.0

City Forge does **not** depend on Market Forge and does not create Market Forge profiles. It owns settlement data and exposes a neutral, read-only `SettlementEconomyContext`.

The supplied Market Forge build reviewed for this release is **PF2E Market Forge 0.1.0**.

## Why the City Forge contract is not a MarketProfile

Market Forge 0.1.0 currently stores a `MarketProfile` with:

- one global level-limit policy
- boolean rarity switches
- source compendia
- global buy/sell multipliers
- scroll/wand switches

City Forge 0.3.0 can express finer-grained rules:

- weapon-, armor-, and category-specific effective levels
- trait-specific access
- tradition-specific spell access
- exact UUID rules
- ordered availability overrides
- per-entry price multipliers for future consumers

Flattening this into a Market Forge 0.1.0 profile would lose information. City Forge therefore exposes a richer neutral contract rather than pretending the two schemas are identical.

## Current Market Forge compatibility

Market Forge 0.1.0 item catalog entries already expose the important fields used by the City Forge subject contract:

```js
{
  uuid,
  itemType,
  category,
  level,
  rarity,
  traits,
  slug,
  sourcePack
}
```

Its spell catalog exposes:

```js
{
  uuid,
  baseRank,
  rarity,
  traditions,
  traits,
  slug,
  sourcePack
}
```

A future provider can map these to the City Forge subject shape without loading full PF2e documents.

## Recommended 0.4.0 integration direction

The integration should live in **Market Forge**, for example:

`pf2e-market-forge/scripts/integrations/city-forge-provider.js`

The provider should:

1. detect City Forge API and capabilities
2. list available settlements
3. request one City Forge economy context
4. map Market Forge catalog and spell entries to City Forge market subjects
5. evaluate the context for each entry
6. merge the result into Market Forge availability display and checkout validation

## Critical Market Forge invariant

Market Forge 0.1.0 requires catalog visibility and checkout availability to use the same availability contract. The City Forge overlay must therefore be applied in both:

- catalog/search visibility
- authoritative GM-side checkout revalidation

It must **not** be implemented as a UI-only filter.

The clean direction is to extend Market Forge's availability/product-resolution path with an optional provider overlay instead of converting City Forge data into a static profile snapshot.

## Public API

```js
const cityForge = game.modules.get("pf2e-city-forge")?.api;

const context = await cityForge.economy.getContext(settlementId);

const result = cityForge.economy.evaluateContext(context, {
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

For spells:

```js
const result = cityForge.economy.evaluateContext(context, {
  sourceKind: "spell",
  uuid: spell.uuid,
  level: generatedItemLevel,
  rarity: spell.rarity,
  traits: spell.traits,
  traditions: spell.traditions,
  slug: spell.slug
});
```

## Ownership

City Forge owns:
- settlement definition
- baseline economy
- settlement features
- access rules
- dynamic settlement modifiers

Market Forge owns:
- concrete market profiles
- source compendia
- current catalog
- prices and transaction mechanics
- carts, inventory mutation, receipts, locks, and GM-authoritative checkout

Neither module writes into the other's persistent data.

## Broad type vs. PF2e category

The PF2e settlement feature usually translated as Artisan City / Stadt der Kunsthandwerker refers to broad item families such as weapons or armor. Market Forge 0.1.0 exposes those as `itemType` (`weapon`, `armor`), while its `category` field is the underlying PF2e system category (for example a weapon proficiency category).

City Forge therefore compiles that feature against `selector.itemTypes`, not against `selector.categories`. Manual City Forge rules can still target the more granular `category` field when desired.
