# PF2e City Forge 0.2.0

City Forge stores Pathfinder 2e settlements as structured, persistent world data and exposes a stable read-only economy contract for optional consumers such as Market Forge.

## 0.2.0 scope: Full Settlement Editor

- Regions scene-control button for GMs (`Regions -> City Forge`).
- Settlement Browser with create, edit, delete, import and export.
- Full tabbed Settlement Editor with six sections:
  - Overview / identity
  - Geography
  - Population
  - Government
  - Economy
  - Threats
- Structured ancestry rows with optional population shares.
- Structured religion rows with settlement status.
- Official and hidden/actual authority fields.
- Geography fields for region, terrain, climate and notes.
- Expanded basic economy with industries, imports, exports, rarity availability and spellcasting services.
- Structured persistent threats with descriptions.
- Live header summary while editing name, type, level and population.
- Settlement Browser refreshes when settlements are created, updated or deleted.
- JournalEntry-backed persistence under `flags.pf2e-city-forge.settlement`.
- Schema v2 with automatic migration from schema v1.
- Settlement type plausibility warnings without hard restrictions.
- Population-share warning when entered ancestry percentages exceed 100%.
- Public API v1 remains stable.
- JSON import/export format v1 remains stable.
- DE/EN localization.

## Deliberately deferred

0.2.0 completes the core settlement definition editor but does not yet implement the later specialist systems:

- category-specific market rules and Access rules,
- special sub-markets,
- laws and punishments,
- city watch and fortifications,
- factions,
- districts and locations,
- dynamic campaign-state editing.

Those fields remain represented in the underlying settlement contract where appropriate and are expanded in later milestones rather than being mixed into the 0.2.0 editor.

## Storage contract

Each City Forge settlement is a Foundry `JournalEntry` tagged with:

```js
flags["pf2e-city-forge"].documentType = "settlement";
flags["pf2e-city-forge"].settlement = { /* schema v2 */ };
```

Consumers should **not** read those flags directly. Use the public API.

## Public API

After `init`:

```js
const api = game.modules.get("pf2e-city-forge")?.api;
```

The public API remains version 1 in City Forge 0.2.0. `api.schemaVersion` now reports `2`.

### Settlement reads

```js
await api.settlements.list();
await api.settlements.get(settlementId);
await api.settlements.getByUuid(journalUuid);
```

Returned settlement records are copies and are not writable through the public API.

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
    schemaVersion: 2,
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
