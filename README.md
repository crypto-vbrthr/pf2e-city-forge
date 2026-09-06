# PF2e City Forge 1.1.0

City Forge 1.1.0 adds structured ancestry distribution and a read-only Population Context designed for consumers such as Crowd Forge.

Known ancestries are read from the active PF2e system ancestry compendium at runtime, while custom/homebrew ancestries and an explicit `Other / unspecified` category remain available. The existing settlement schema remains v7; the structured source/slug/UUID fields are additive.

Crowd-style consumers can use `api.population.getContext(settlementId)` or resolve a Scene through `api.integrations.getContextForScene(sceneUuid, "crowd")` without knowing City Forge's internal settlement storage.

See `POPULATION-CONTRACT.md` for the integration boundary.


## Part of the Forge Suite

City Forge is part of the **Forge Suite**, a growing collection of Foundry VTT modules and add-ons built for the busy Game Master. The suite is designed to reduce preparation and bookkeeping, make common GM tasks easier, and add useful tools that help make running and playing campaigns smoother and more enjoyable.

An overview of the Forge Suite, its modules, add-ons, and shared documentation is available here:

**Forge Suite:** https://github.com/crypto-vbrthr/pf2e-forge-suite


## Feedback, Bug Reports & Feature Requests

Found a bug, have an idea for an improvement, or would like to suggest a new feature?

Feedback is always welcome. Please feel free to open a new **GitHub Issue** at any time, whether you want to report a problem, suggest a quality-of-life improvement, propose a new feature, or share an idea for how the module could be made more useful.

When reporting a bug, please include as much relevant information as possible, such as the Foundry VTT version, PF2e system version, module version, steps to reproduce the issue, and any console errors or screenshots that may help identify the problem.

Suggestions and feature requests are equally welcome. Even small ideas can lead to useful improvements.

**Open an issue here:** https://github.com/crypto-vbrthr/pf2e-city-forge/issues


## 1.0.1 is a focused usability hotfix on top of the stable 1.0.0 API.

It restores reliable editing of name/region in the Settlement Generator and makes Actor drops on Official Authority / Actual or Hidden Power automatically populate the corresponding authority name.

Public API v1, settlement schema v7, and all stable 1.0.0 integration contracts remain unchanged.

City Forge 1.0.0 is the stable release of the structured PF2e settlement framework for Foundry VTT.

The settlement schema remains v7 and the Public API remains v1. 1.0.0 freezes the meanings of the existing public contracts for the 1.x line, hardens concurrent state writes, documents integration ownership, and adds explicit Scene-ambiguity reporting without breaking existing consumers.

See `STABLE-API-CONTRACT.md` for the compatibility promise.

City Forge stores Pathfinder 2e settlements as structured Foundry world data and exposes stable contracts to the Forge suite.

## 0.9.0: Generator, Templates & Polish

0.9.0 adds a dedicated Settlement Generator without introducing a second settlement format.

Choose a built-in or custom template, adjust the basic data, inspect the preview, and create the result. The generated settlement immediately becomes an ordinary City Forge settlement and opens in the standard editor.

### Built-in templates

Ten convenience archetypes cover common starting points from frontier hamlets to ports, fortified towns, arcane/religious centers, and metropolises.

They are authoring aids, not new official PF2e settlement rules.

### Custom templates

Any existing settlement can be saved as a reusable template from the Settlement Browser.

Custom templates preserve reusable structure while removing world/campaign-specific UUID links and Dynamic Settlement State.

### Browser polish

The browser now supports search, type filtering, sorting, richer context chips, direct generator launch, and save-as-template.

### Contracts

- Settlement schema: v7, unchanged
- Public API: v1, additive generator/template methods
- Generator Preview: v1
- Economy Context: v1
- Location Graph: v1
- Politics Context: v1
- State Context: v1
- Integration Context: v1
- State Patch: v1

See `GENERATOR-CONTRACT.md` for the generator/template boundary.

City Forge stores Pathfinder 2e settlements as structured Foundry world data and exposes stable contracts to other Forge modules.

## 0.8.0: Optional Campaign / Weather / Atmosphere Integration

0.8.0 adds the City Forge side of three optional integration directions without adding hard dependencies.

### Campaign Forge

Campaign consumers can request a target-rich Campaign Context containing settlement, district, location, NPC-link, faction, law, threat, and condition ids.

Campaign workflows also receive a safe **State Patch v1** contract. It can change only dynamic settlement state and records source provenance. It cannot rewrite permanent settlement definition data.

```js
await city.integrations.campaign.applyStatePatch(settlementId, patch, {
  source: { type: "campaign", id: eventId, label: eventName }
});
```

A dry-run mode previews the resulting State Context without persistence.

### Weather Forge

Weather consumers can request a read-only context containing:

- region
- terrain
- climate
- settlement traits
- scene links
- district/location scope

Current weather and forecasts remain Weather Forge-owned.

### Atmosphere Forge

Atmosphere consumers receive read-only settlement context suitable for narrative/sensory generation:

- selected district/location
- geography
- effective state dimensions
- active conditions and threats
- civic/security context
- effective faction influence and stance

Atmosphere Forge remains responsible for the actual atmosphere output. Weather remains a separate Weather Forge input.

### Scene resolution

```js
await city.integrations.resolveScene(sceneUuid);
await city.integrations.getContextForScene(sceneUuid, "atmosphere");
```

Location links outrank district links, which outrank settlement-level scene links.

### Optional means optional

The overview displays whether Campaign Forge, Weather Forge, and Atmosphere Forge are currently active, but City Forge never requires them.

The status indicator does not claim API compatibility merely because another module exposes an API object.

## Contracts

- Settlement schema: v6, unchanged
- Public API: v1, additive methods only
- Economy Context: v1
- Location Graph: v1
- Politics Context: v1
- State Context: v1
- Integration Context: v1
- State Patch: v1

See `INTEGRATION-CONTRACT.md` for the complete integration boundary.

## 0.7.0: Dynamic Settlement State

0.7.0 separates what a settlement **is** from what is **happening to it right now**.

### Six state dimensions

Every settlement has editable baseline values for:

- prosperity
- supply
- security
- order
- mood
- health

Each uses the scale:

`very poor · poor · normal · good · very good`

### Conditions and events

The new State tab supports temporary conditions such as:

- supply shortage
- unrest
- siege
- epidemic
- economic boom
- festival
- disaster
- security crackdown
- occupation
- recovery / reconstruction
- custom conditions

Each condition can be enabled or disabled and shifts any combination of the six state dimensions from `-2` to `+2`.

Multiple active conditions stack. The editor shows the effective result live while values are edited.

Condition severity is descriptive. It does not silently change the configured shifts.

### Active threats

Threats remain part of the durable settlement definition.

The State tab marks which of those threats are currently active.

### Temporary faction shifts

Existing factions can temporarily gain or lose influence and can receive a temporary stance override toward the government.

The underlying faction definition remains unchanged.

### Temporary market and access rules

The State tab exposes the existing Market Rule and Access Rule engines as temporary overlays.

Those overlays are merged into `SettlementEconomyContext`, so **Market Forge 0.2.0 requires no update**. A live-linked market sees the temporary state after the settlement is saved.

### State Context v1

```js
const context = await game.modules
  .get("pf2e-city-forge")
  .api.state.getContext(settlementId);
```

Additional read-only methods:

```js
api.state.getEffectiveDimensions(settlementId);
api.state.listConditions(settlementId, { activeOnly: true });
api.state.listFactionState(settlementId);
```

See `STATE-CONTRACT.md` for the full contract.

## Schema and compatibility

- Settlement schema: v6
- Public API: v1
- Economy Context: v1
- Location Graph: v1
- Politics Context: v1
- State Context: v1
- Market Forge 0.2.0: compatible, no update required

Existing v5 state values migrate unchanged into the new v6 baseline.

## Timing

Conditions do not yet have calendar dates or automatic expiry.

That is intentionally deferred to the planned Calendar / Campaign integration block, so City Forge does not hard-code a time model before Calendar Forge is available.


## 0.7.1 UI polish

The note field on each dynamic state condition and the general state-notes field now span the full available width instead of using the browser's intrinsic textarea width.


## 0.8.1 hotfix

Campaign Forge's actual Foundry module id is `campaign-forge`. 0.8.1 uses that id for optional integration status.

City Forge styles are also now completely scoped to `.pf2e-city-forge`. Earlier builds used generic `.cf-*` selectors which could override another Forge module using the same internal class names, notably Campaign Forge's tab navigation.


## 0.8.2 canonical settlement climate

The Geography tab now stores climate as one of the same nine canonical ids used by Weather Forge.

This removes free-text ambiguity from the normal City Forge → Weather Forge path while preserving unknown older/homebrew climate strings as legacy data during migration.