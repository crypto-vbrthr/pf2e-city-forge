# PF2e City Forge 1.0.0 Stable Public API Contract

## Stability promise

City Forge 1.0.0 declares Public API v1 **stable**.

```js
const city = game.modules.get("pf2e-city-forge")?.api;

city.version === 1;
city.stability === "stable";
city.schemaVersion === 7;
```

Within the 1.x line, existing v1 methods, context field meanings, public hook names, and contract version numbers will not be removed or silently repurposed.

Additive fields, methods, capabilities, and new context contracts may be introduced without changing API v1.

A breaking change requires a new public API version.

## Contract registry

Consumers can inspect the versioned surfaces without hard-coding City Forge release numbers:

```js
city.contracts
```

1.0.0 exposes:

```js
{
  api: 1,
  settlementSchema: 7,
  economyContext: 1,
  marketRuleSchema: 1,
  marketSubjectSchema: 1,
  politicsContext: 1,
  stateContext: 1,
  populationContext: 1,
  integrationContext: 1,
  statePatch: 1,
  exportFormat: 1,
  generatorPreview: 1
}
```

Feature detection remains preferred over checking the module's package version:

```js
city.supports("weatherIntegration");
city.supports("optimisticRevisions");
```

## Public hooks

Canonical hook names are exposed as:

```js
city.hooks
```

They remain:

```js
{
  ready: "pf2eCityForge.ready",
  integrationReady: "pf2eCityForge.integrationReady",
  settlementCreated: "pf2eCityForge.settlementCreated",
  settlementUpdated: "pf2eCityForge.settlementUpdated",
  settlementDeleted: "pf2eCityForge.settlementDeleted",
  statePatched: "pf2eCityForge.statePatched",
  templateChanged: "pf2eCityForge.templateChanged"
}
```

Consumers should subscribe to these hooks and request fresh context instead of treating hook payloads as complete settlement snapshots.

## Settlement persistence

The durable settlement schema remains v7.

City Forge continues to store one settlement per `JournalEntry` under:

```text
flags.pf2e-city-forge.settlement
```

`settlement.id` is the durable cross-module identifier. Foundry UUIDs are links, not City Forge identity.

## Optimistic revision hardening

Every persisted settlement has a monotonically increasing `revision`.

Internal writes can now require an expected revision. A mismatch raises an error with:

```js
{
  name: "CityForgeRevisionConflictError",
  code: "CITY_FORGE_REVISION_CONFLICT",
  expectedRevision,
  actualRevision
}
```

State Patch v1 uses this protection internally so a patch cannot silently overwrite a settlement edit that landed after the patch read its source state.

Trusted callers can also supply `expectedRevision` to `state.applyPatch(...)`.

## No-op State Patch behavior

A persisted State Patch that produces no state changes no longer rewrites the Journal or increments the settlement revision.

The result contains:

```js
{
  noop: true,
  changedPaths: []
}
```

No `statePatched` hook is emitted for a no-op.

Dry runs also expose `noop`.

## Scene resolution

Existing methods are unchanged:

```js
await city.integrations.resolveScene(sceneUuid);
await city.integrations.getContextForScene(sceneUuid, consumer);
```

1.0.0 adds:

```js
await city.integrations.getSceneResolution(sceneUuid);
```

Result:

```js
{
  schema: "pf2e-city-forge/scene-resolution",
  version: 1,
  sceneUuid,
  matches,
  best,
  ambiguous,
  equallySpecific
}
```

This allows consumers that care about ambiguous Scene links to detect them explicitly.

The legacy `getContextForScene()` behavior remains deterministic and compatible.

## Import / export

Export format remains v1.

City Forge 1.0.0 accepts export payloads with missing `formatVersion` as v1 for backward compatibility, but rejects a future export version it does not understand.

It never guesses how to down-convert a newer export format.

## Integration ownership

### Market Forge
Consumes City Forge Economy Context and Market Source APIs. City Forge does not own carts, transactions, inventory mutation, or checkout authority.

### Weather Forge
Consumes City Forge geography/place context. Weather Forge owns current weather, forecasts, weather history, and weather effects.

### Atmosphere Forge
Consumes City Forge place/state/civic context. Atmosphere Forge owns narrative/sensory generation.

### Campaign Forge
May consume Campaign Context and apply the narrowly scoped State Patch contract from trusted GM-side workflows. City Forge does not absorb campaign progression into settlement definitions.

## 1.x compatibility rule

The following are frozen unless a new contract version is introduced:

- API v1 method semantics
- settlement schema v7 meanings
- Economy Context v1 meanings
- Location Graph v1 meanings
- Politics Context v1 meanings
- State Context v1 meanings
- Integration Context v1 meanings
- State Patch v1 meanings
- public hook names

New optional fields are allowed. Consumers should ignore unknown fields.


## 1.1 additive Population Context

City Forge 1.1.0 adds Population Context v1 without changing Public API v1 or settlement schema v7.

```js
await city.population.getContext(settlementId);
await city.population.listAncestries(settlementId);
await city.population.getAncestryCatalog();
await city.integrations.crowd.getContext(settlementId);
await city.integrations.getContextForScene(sceneUuid, "crowd");
```

The Population Context contract is documented in `POPULATION-CONTRACT.md`.

Structured ancestry `source`, `slug`, and `uuid` fields are additive settlement fields. Existing `id`, `name`, and `percentage` meanings are unchanged.
