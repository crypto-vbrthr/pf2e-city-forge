# City Forge Optional Integration Contract v1

## Scope

City Forge 0.8.0 adds optional integration surfaces for:

- Campaign Forge
- Weather Forge
- Atmosphere Forge

None of these modules is a dependency of City Forge.

City Forge never reads or writes their persistent flags and never assumes that an exposed `module.api` has a particular private shape.

The integration direction is deliberately asymmetric:

```text
Campaign Forge  <-> City Forge
Weather Forge    <- City Forge
Atmosphere Forge <- City Forge
```

Campaign integration gets a narrowly scoped state-write contract because campaign events can legitimately change settlement state.

Weather and Atmosphere integration remain read-only consumers of City Forge context.

## Capability detection

```js
const city = game.modules.get("pf2e-city-forge")?.api;

city.capabilities.integrationContext === true;
city.capabilities.campaignIntegration === true;
city.capabilities.weatherIntegration === true;
city.capabilities.atmosphereIntegration === true;
city.capabilities.sceneResolution === true;
city.capabilities.statePatch === true;
```

Runtime status is informational only:

```js
city.integrations.getStatus();
```

It reports whether the known module id is installed, active, and exposes an API object. City Forge does not treat `apiExposed` as proof of contract compatibility.

## Ready hook

In addition to the normal City Forge ready hook:

```js
Hooks.once("pf2eCityForge.ready", (api) => {});
```

0.8.0 emits:

```js
Hooks.once("pf2eCityForge.integrationReady", (integrations) => {});
```

Consumer modules can therefore wait for the integration surface without reading private City Forge services.

## Campaign Context

```js
const context = await city.integrations.campaign.getContext(settlementId);
```

Campaign Context contains stable target ids for:

- the settlement
- districts
- locations
- NPC links
- factions
- laws
- threats
- existing dynamic-state conditions

It also includes current State Context and Politics Context.

The context advertises the separate State Patch contract rather than granting direct Journal-flag access.

## State Patch v1

Campaign Forge, a GM macro, or another trusted GM-side workflow can apply a narrowly scoped patch:

```js
await city.integrations.campaign.applyStatePatch(settlementId, {
  conditions: {
    upsert: [{
      id: "campaign-orc-blockade",
      type: "siege",
      enabled: true,
      label: "Orc blockade",
      effects: { supply: -2, mood: -1 }
    }]
  },
  activeThreats: {
    add: ["orc-raiders"]
  },
  marketRules: {
    upsert: [{
      id: "campaign-blockade-prices",
      label: "Interrupted trade",
      selector: { itemTypes: ["consumable"] },
      effect: { type: "priceMultiplier", value: 1.25 }
    }]
  }
}, {
  source: {
    type: "campaign",
    id: "event-orc-blockade",
    label: "Orc blockade event"
  }
});
```

Equivalent public surface:

```js
city.state.applyPatch(settlementId, patch, options);
```

Actual writes still pass through `SettlementService` / `SettlementRepository`, so Foundry GM permissions remain authoritative.

### Supported patch areas

```js
{
  dimensions: {
    prosperity?,
    supply?,
    security?,
    order?,
    mood?,
    health?
  },

  conditions: {
    upsert?,
    removeIds?,
    enableIds?,
    disableIds?
  },

  marketRules: {
    upsert?,
    removeIds?
  },

  accessRules: {
    upsert?,
    removeIds?
  },

  factionModifiers: {
    upsert?,
    removeIds?
  },

  activeThreats: {
    set?,
    add?,
    remove?
  },

  notes?
}
```

The patch contract cannot edit settlement identity, geography, districts, permanent factions, permanent laws, NPC links, or other definition data.

Created/upserted state records receive the supplied source provenance.

### Dry run

```js
const preview = await city.state.applyPatch(settlementId, patch, {
  source,
  dryRun: true
});
```

A dry run returns the resulting State Context and changed paths without persisting anything.

### Hook

A successful persisted patch emits:

```js
Hooks.on("pf2eCityForge.statePatched", (result) => {});
```

The normal `pf2eCityForge.settlementUpdated` hook remains the cross-client invalidation signal.

## Weather Context

```js
const context = await city.integrations.weather.getContext(settlementId, {
  districtId,
  locationId,
  sceneUuid
});
```

Weather Context contains only City Forge-owned environmental hints:

- settlement identity, level, type and traits
- region
- terrain
- climate
- settlement-linked scenes
- district-linked scenes
- location-linked scenes
- selected district/location scope

It does **not** contain current weather, forecasts, weather history, or weather effects.

Those remain Weather Forge-owned.

City Forge also does not automatically translate dynamic conditions such as `siege` or `disaster` into weather. A campaign disaster and a meteorological storm are different facts.

## Atmosphere Context

```js
const context = await city.integrations.atmosphere.getContext(settlementId, {
  districtId,
  locationId,
  sceneUuid
});
```

Atmosphere Context combines City Forge data useful for sensory/narrative generation:

- settlement identity and traits
- geography
- district/location scope
- effective dynamic-state dimensions
- active conditions
- active threats
- government form
- legitimacy
- corruption
- law complexity
- security type/readiness/competence
- baseline and effective faction influence/stance

City Forge does not generate atmosphere prose, sounds, smells, lighting, or music.

Those remain Atmosphere Forge-owned.

Weather remains a separate Weather Forge input, so Atmosphere Forge can combine the two without City Forge becoming a duplicate weather service.

## Scene resolution

City Forge can resolve a Foundry Scene UUID against all settlements:

```js
const matches = await city.integrations.resolveScene(sceneUuid);
```

Specificity order:

1. linked location
2. linked district
3. settlement-level scene link

A convenience call obtains the context for the most specific match:

```js
await city.integrations.getContextForScene(sceneUuid, "atmosphere");
await city.integrations.getContextForScene(sceneUuid, "weather");
await city.integrations.getContextForScene(sceneUuid, "campaign");
```

If the same scene is deliberately linked to several settlements, `resolveScene()` returns every match rather than silently inventing ownership.

## Ownership summary

### City Forge owns

- settlement identity and definition
- geography
- district/location/NPC-link graph
- politics
- dynamic settlement state
- state provenance
- economy context

### Campaign Forge owns

- campaign event definitions
- event conditions and triggers
- event history
- campaign progress
- when a City state patch should be applied or removed

### Weather Forge owns

- current weather
- generation
- forecast
- weather history
- weather effects

### Atmosphere Forge owns

- narrative atmosphere
- sensory text
- sounds
- smells
- atmosphere-specific presentation

## Calendar / timing boundary

0.8.0 does not add calendar timestamps or automatic condition expiry.

The State Patch contract already preserves source provenance so a later Calendar/Campaign bridge can manage timed conditions without changing City Forge's underlying state model.
