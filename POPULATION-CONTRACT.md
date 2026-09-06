# PF2e City Forge 1.1.0 Population Context v1

## Purpose

Population Context is the stable read-only integration surface for modules that need to understand the demographic composition of a City Forge settlement without reading City Forge's internal Journal flags.

The initial consumer is expected to be Crowd Forge, but the contract is intentionally generic.

```js
const city = game.modules.get("pf2e-city-forge")?.api;
const population = await city.population.getContext(settlementId);
```

A Scene-based consumer can use:

```js
const population = await city.integrations.getContextForScene(
  canvas.scene.uuid,
  "crowd"
);
```

## Structured ancestry rows

City Forge continues to store ancestry rows inside:

```text
definition.population.ancestries
```

The existing row fields remain valid:

```js
{
  id,
  name,
  percentage
}
```

1.1.0 adds optional structured metadata:

```js
{
  source: "pf2e" | "custom" | "other",
  slug,
  uuid
}
```

### `source: "pf2e"`

The ancestry was selected from the active PF2e system ancestry compendium.

```js
{
  id: "ancestry-row-id",
  name: "Human",
  percentage: 80,
  source: "pf2e",
  slug: "human",
  uuid: "Compendium.pf2e.ancestries.Item...."
}
```

The `slug` is the stable semantic identifier. Display names remain localized UI data.

### `source: "custom"`

The ancestry is homebrew or otherwise not identified as a PF2e system ancestry.

```js
{
  id: "ancestry-row-id",
  name: "Sun Elf",
  percentage: 3,
  source: "custom",
  slug: "sun-elf",
  uuid: null
}
```

### `source: "other"`

The row deliberately represents inhabitants that are not broken down further.

```js
{
  id: "ancestry-row-id",
  name: "Other / unspecified",
  percentage: 4,
  source: "other",
  slug: "other",
  uuid: null
}
```

## PF2e ancestry catalog

City Forge does not hard-code the current list of PF2e ancestries.

The editor discovers the active PF2e ancestry compendium at runtime and reads each ancestry's system slug and localized name.

Consumers can inspect the same catalog:

```js
await city.population.getAncestryCatalog();
```

Result entries:

```js
{
  key: "pf2e:human",
  slug: "human",
  name: "Human",
  source: "pf2e",
  uuid: "Compendium.pf2e.ancestries.Item...."
}
```

Custom and `Other` are City Forge authoring choices and are not returned as fake PF2e system ancestries.

## Population Context shape

```js
{
  schema: "pf2e-city-forge/population-context",
  version: 1,

  settlement: {
    id,
    name,
    revision,
    total
  },

  scope: {
    sceneUuid,
    districtId,
    locationId
  },

  ancestries: [
    {
      key,
      rowIds,
      slug,
      name,
      source,
      uuid,
      percentage
    }
  ],

  weights: [
    { key, source, percentage }
  ],

  distribution: {
    allocatedPercentage,
    unallocatedPercentage,
    explicitOtherPercentage,
    effectiveOtherPercentage,
    overAllocated,
    complete,
    valid
  },

  languages: [],
  religions: [],

  ownership: {
    cityForge: ["settlement-population", "ancestry-distribution"],
    crowdForge: ["crowd-generation", "sampling-policy"]
  }
}
```

The context is deeply frozen.

`weights` is the ready-to-consume effective ancestry distribution. When the stored rows total less than 100%, City Forge adds the remaining share to one `other` weight. Crowd Forge can therefore use the weights directly without reconstructing the residual percentage.

For a valid distribution, the effective weights total 100%. If the stored rows exceed 100%, `distribution.valid` is `false` and `overAllocated` is `true`; City Forge does not silently renormalize bad source data.

## Semantic ancestry key

Consumers should use `key`, not the localized name.

Known PF2e ancestry:

```text
pf2e:human
pf2e:elf
pf2e:dwarf
```

Custom ancestry:

```text
custom:sun-elf
```

Other:

```text
other
```

If a settlement contains duplicate rows for the same semantic ancestry, Population Context aggregates them into one ancestry entry and exposes all contributing City Forge row ids through `rowIds`.

## Percentage semantics

City Forge does not require the ancestry distribution to total exactly 100%.

Example:

```text
Human 80%
Elf   10%
Dwarf  6%
```

Population Context reports:

```js
distribution: {
  allocatedPercentage: 96,
  unallocatedPercentage: 4,
  explicitOtherPercentage: 0,
  effectiveOtherPercentage: 4,
  complete: false
}
```

The remaining 4% is therefore available to Crowd Forge as `Other / unspecified`.

If the GM explicitly adds:

```text
Other / unspecified 4%
```

the result becomes:

```js
distribution: {
  allocatedPercentage: 100,
  unallocatedPercentage: 0,
  explicitOtherPercentage: 4,
  effectiveOtherPercentage: 4,
  complete: true
}
```

`effectiveOtherPercentage` is the useful value when a crowd generator wants one complete weighted distribution.

## Sampling ownership

City Forge owns the demographic model.

Crowd Forge owns how a crowd is sampled from it.

City Forge does not prescribe whether Crowd Forge should:

- use exact quotas,
- perform weighted random sampling,
- apply location-specific modifiers,
- bias particular crowd archetypes,
- or deliberately deviate from the settlement-wide distribution.

For small groups, weighted sampling is generally preferable to forcing every individual crowd to reproduce the exact city percentages.

## Compatibility

Population Context is additive to the stable Public API v1.

City Forge settlement schema remains v7.

No migration is required from 1.0.1. Legacy free-text ancestry rows remain valid and become structured when they can be identified through the editor or are explicitly reselected by the GM.

Consumers must ignore unknown future fields.
