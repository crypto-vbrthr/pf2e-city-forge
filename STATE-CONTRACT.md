# City Forge Dynamic Settlement State Contract v1

## Purpose

City Forge separates durable settlement definition from temporary campaign state.

A settlement definition answers questions such as:

- What kind of government normally rules here?
- Which factions normally matter?
- What are the usual industries and market rules?
- Which threats exist in or around the settlement?

Dynamic state answers different questions:

- Is the settlement currently under siege?
- Is supply collapsing?
- Are riots reducing order?
- Is a festival improving mood?
- Has a faction temporarily gained influence?
- Are weapons temporarily restricted?
- Which defined threats are active right now?

This avoids rewriting the baseline settlement every time the campaign changes it.

## Persistent state shape

Schema v6 extends the existing `state` block:

```js
state: {
  prosperity: "normal",
  supply: "normal",
  security: "normal",
  order: "normal",
  mood: "normal",
  health: "normal",

  conditions: [],
  modifiers: [],
  accessModifiers: [],
  factionModifiers: [],
  activeThreats: [],
  notes: ""
}
```

The six top-level state values remain the editable baseline and preserve compatibility with earlier City Forge versions.

## State dimensions

Each dimension uses the same five-step scale:

```text
very-poor < poor < normal < good < very-good
```

The dimensions are:

- prosperity
- supply
- security
- order
- mood
- health

Active conditions add numeric shifts to those baseline values. The effective result is clamped to the five-step scale.

## Conditions

A condition is structured as:

```js
{
  id,
  enabled,
  type,
  severity,
  label,
  effects: {
    prosperity,
    supply,
    security,
    order,
    mood,
    health
  },
  source: {
    type,
    id,
    label?
  },
  notes
}
```

Each dimension shift is clamped to `-2 .. +2`.

Several active conditions stack. Disabled conditions remain stored but do not affect the effective state.

Condition severity is descriptive. It does not secretly scale the configured effects.

## Presets

The editor provides editable starting presets for:

- supply shortage
- unrest
- siege
- epidemic
- economic boom
- festival / major event
- disaster
- security crackdown
- occupation
- recovery / reconstruction
- custom condition

Presets populate only state-dimension shifts. They do not invent hidden PF2e modifiers.

## Temporary economy overlays

`state.modifiers` contains temporary market rules using the existing Market Rule schema.

`state.accessModifiers` contains temporary access rules using the existing Access Rule schema.

Both are merged into the normal `SettlementEconomyContext`.

Therefore a City Forge settlement linked live to Market Forge 0.2.0 automatically reflects temporary availability and access changes after the settlement is saved.

Examples include:

- quarantine restrictions
- emergency rationing
- a temporary price multiplier
- reduced item-level availability during a blockade
- temporary access to military supplies

Market Forge remains authoritative for compendium sources, carts, transaction validation, inventory mutation, currency mutation, and receipts.

## Active threats

`state.activeThreats` stores ids of threats defined in `definition.threats`.

The State Context resolves those ids into read-only threat records.

Deleting a durable threat automatically removes invalid active-threat references during normalization.

## Temporary faction shifts

Faction state modifiers can temporarily change:

- influence
- stance toward the official government

They reference factions by City Forge faction id.

Influence shifts use the existing baseline scale:

```text
minor < local < significant < major < dominant
```

The effective influence is clamped to that scale.

A stance override, when present, replaces the baseline stance in the derived State Context only. It does not mutate the faction definition.

## Public API

```js
const city = game.modules.get("pf2e-city-forge")?.api;

const context = await city.state.getContext(settlementId);
const dimensions = await city.state.getEffectiveDimensions(settlementId);
const conditions = await city.state.listConditions(settlementId);
const activeConditions = await city.state.listConditions(settlementId, { activeOnly: true });
const factionState = await city.state.listFactionState(settlementId);
```

## State Context v1

```js
{
  schema: "pf2e-city-forge/state-context",
  version: 1,
  settlement: {
    id,
    uuid,
    name,
    revision
  },
  dimensions: {
    prosperity: { base, shift, value },
    supply: { base, shift, value },
    security: { base, shift, value },
    order: { base, shift, value },
    mood: { base, shift, value },
    health: { base, shift, value }
  },
  conditions,
  activeConditions,
  activeThreats,
  factions: [{
    id,
    name,
    baselineInfluence,
    influenceShift,
    effectiveInfluence,
    baselineStance,
    effectiveStance,
    modifiers
  }],
  economy: {
    rules,
    accessRules
  },
  notes
}
```

The State Context is derived and deeply frozen.

## Timing

0.7.0 intentionally does not attach calendar dates or automatic expiry to state conditions.

Those concerns belong to the planned Calendar / Campaign integration layer. Conditions can already be enabled and disabled manually without coupling City Forge to a particular calendar implementation.

## Future integration

The State Context is intended for later consumers such as:

- Campaign Forge
- Weather Forge
- Atmosphere Forge
- Encounter Forge
- Calendar Forge

Those modules should consume the public State Context rather than reading or mutating Journal flags directly.
