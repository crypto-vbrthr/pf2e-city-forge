# PF2e City Forge 0.3.0

City Forge stores Pathfinder 2e settlements as structured world data in Foundry VTT. Each settlement remains a City Forge-owned JournalEntry record and can expose a read-only economy context to optional consumer modules.

## 0.3.0: Economy, Features & Access Rules

This release adds the first full rules layer on top of the settlement definition:

- canonical selector-based market rules
- access rules
- settlement feature presets
- a pure market rule engine
- public economy evaluation helpers
- schema v3 migration
- DE/EN UI for the new economy and feature editors

### Market rule selectors

Rules can target source kind, item type, category, group, traits, rarity, traditions, slug, or exact UUID. Empty selector fields match all entries. Multiple populated selector fields are combined with AND semantics; entries within a field are OR matches, except `traitsAll`, which requires every listed trait.

### Market rule effects

Supported effects are:

- `levelModifier`
- `maxLevel`
- `availability`
- `priceMultiplier`

Rules are applied in stored order. Level modifiers adjust the current effective maximum. `maxLevel` replaces it. Availability effects replace the current availability state. Price multipliers multiply together.

### Access rules

Access rules use the same selector schema and can turn matching entries into `available` or `restricted` content. They are evaluated after ordinary market rules.

### Settlement feature presets

The editor includes these PF2e settlement feature families:

- Learned
- Magical Academy
- Religious Bias
- Artisan City
- Artists' Haven
- Custom Feature

Only rule effects with an unambiguous market meaning are automated. Artisan City contributes `+4` effective levels to configured broad item types such as `weapon` or `armor`. Magical Academy can optionally grant uncommon spells and rituals for configured traditions because the source rule leaves that availability to GM discretion.

### Public economy contract

API v1 remains in place:

```js
const api = game.modules.get("pf2e-city-forge")?.api;
const context = await api.economy.getContext(settlementId);

const result = api.economy.evaluateContext(context, {
  uuid: "Compendium.pf2e.equipment-srd.Item.example",
  sourceKind: "item",
  itemType: "weapon",
  category: "martial",
  level: 7,
  rarity: "uncommon",
  traits: ["dwarf"]
});
```

`context` and evaluation results are deep-frozen derived data. Consumer modules never receive mutable settlement storage.

## Storage

City Forge uses one Foundry `JournalEntry` per settlement with structured data under:

`flags.pf2e-city-forge.settlement`

The editor is not the storage format. Schema migrations normalize persisted records to the current schema.

## Compatibility

- Foundry VTT: minimum/verified 13
- PF2e system: minimum 8.0.0
- City Forge API: 1
- Settlement schema: 3
- Economy context: 1
- Market rule schema: 1
- Market subject schema: 1
