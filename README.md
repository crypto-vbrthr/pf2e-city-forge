# PF2e City Forge 0.1.2

City Forge stores Pathfinder 2e settlements as structured, persistent world data and exposes a stable read-only economy contract for optional consumers such as Market Forge.

## 0.1.2 scope

- Regions scene-control button for GMs (`Regions -> City Forge`).
- Settlement Browser with create, edit, delete, import and export.
- JournalEntry-backed persistence under `flags.pf2e-city-forge.settlement`.
- Schema v1 with separate `definition`, `state` and `links` branches.
- Initial editor fields for identity, settlement level/type, traits, description, population, languages, religions, government, threats and base economy.
- Settlement type plausibility warnings without hard restrictions.
- Economy baseline can inherit settlement level or use a fixed level.
- Rarity availability for common/uncommon/rare/unique content.
- Derived spellcasting-service rank.
- Public API v1.
- JSON import/export format v1.
- DE/EN localization.
- Migration runner from pre-schema/initial data to schema v1.
- Node unit tests for schema, migration, validation and economy contract.

## Storage contract

Each City Forge settlement is a Foundry `JournalEntry` tagged with:

```js
flags["pf2e-city-forge"].documentType = "settlement";
flags["pf2e-city-forge"].settlement = { /* schema v1 */ };
```

Consumers should **not** read those flags directly. Use the public API.

## Public API

After `init`:

```js
const api = game.modules.get("pf2e-city-forge")?.api;
```

### Settlement reads

```js
await api.settlements.list();
await api.settlements.get(settlementId);
await api.settlements.getByUuid(journalUuid);
```

Returned settlement records are copies and are not writable through the public API in 0.1.2.

### Economy integration

```js
const context = await api.economy.getContext(settlementId);
const markets = await api.economy.getMarkets(settlementId);
```

The default market is virtual and has ID `default`. City Forge does not create Market Forge profiles. A consumer is expected to adapt the `pf2e-city-forge/economy` context into its own data model.

Example context:

```js
{
  schema: "pf2e-city-forge/economy",
  version: 1,
  settlement: {
    id: "...",
    uuid: "JournalEntry....",
    name: "Ostwall",
    level: 4,
    type: "village"
  },
  market: {
    id: "default",
    name: null,
    inherited: true
  },
  availability: {
    baseLevel: 4,
    rarity: {
      common: "available",
      uncommon: "restricted",
      rare: "unavailable",
      unique: "unavailable"
    }
  },
  rules: [],
  accessRules: [],
  services: {
    spellcasting: {
      available: true,
      maxRank: 2
    }
  },
  provenance: {
    source: "pf2e-city-forge",
    schemaVersion: 1,
    revision: 1
  }
}
```

The economy context is recursively frozen. Consumers must treat it as read-only.

## Hooks

City Forge emits:

```js
Hooks.on("pf2eCityForge.ready", api => {});
Hooks.on("pf2eCityForge.settlementCreated", payload => {});
Hooks.on("pf2eCityForge.settlementUpdated", payload => {});
Hooks.on("pf2eCityForge.settlementDeleted", payload => {});
```

Update payloads include `changedPaths` so consumers can decide whether to refresh cached data.

## Compatibility

- Foundry VTT 13+
- PF2e system 8.0.0+
- Market Forge is optional and is **not** a dependency.

## Test

```bash
npm test
```
