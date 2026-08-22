# City Forge 0.9.0 Generator & Template Contract v1

## Scope

City Forge 0.9.0 adds a settlement generator and reusable templates without changing the settlement schema.

Generated settlements are ordinary schema-v7 City Forge settlements. After creation there is no special "generated" runtime type and no separate persistence path.

```text
Template
  ↓
Generator options
  ↓
Normalized settlement preview
  ↓
Validation
  ↓
Normal SettlementService.create()
  ↓
Normal City Forge editor / APIs / integrations
```

## Built-in templates

0.9.0 includes ten City Forge convenience templates:

- Balanced settlement
- Frontier settlement
- Agricultural village
- Trade town
- Fortified town
- Port town
- Religious center
- Arcane center
- Mining settlement
- Metropolis

These are **City Forge authoring conveniences**, not additional official PF2e settlement categories or mandatory rules.

They deliberately provide only useful starting structure.

They do not generate:

- Actor links
- Scene links
- Journal links
- named deities
- ancestry percentages
- campaign events
- active crises
- secret lore
- arbitrary rules-bearing mechanical features that require GM choices

## Generator controls

The generator can set or override:

```js
{
  templateId,
  name,
  region,
  type,
  level,
  population,
  climate,
  terrain,
  seed,
  includePlaces,
  includePolitics,
  includeEconomy,
  includeFeatures
}
```

Climate uses the canonical City Forge / Weather Forge climate ids.

Terrain remains free text. The UI offers common suggestions, but homebrew terrain descriptions are preserved.

## Seed behavior

Built-in template level and population suggestions use a deterministic seeded PRNG.

The same template + seed yields the same suggested values.

`Reroll values` changes the seed and obtains another suggestion while preserving the user-entered settlement name, region, and content switches.

The generator is not intended to procedurally invent prose, culture, ancestry demographics, religion, NPCs, or lore.

## Preview and validation

`SettlementGeneratorService.generate()` returns:

```js
{
  schema: "pf2e-city-forge/generator-preview",
  version: 1,
  options,
  settlement,
  validation,
  summary
}
```

The settlement passes through the normal City Forge normalizer and validator before it is shown.

Creation then passes the generated definition/state through the normal SettlementService / Repository path.

## Custom templates

A GM can save any existing settlement as a custom template from the Settlement Browser.

Custom templates are stored in a hidden world setting and appear in the Generator template dropdown.

### What is retained

Reusable definition data can be retained, including:

- type / level defaults
- geography
- population total
- government / law / security structure
- economy
- districts
- locations
- factions
- threats
- features

### What is removed

Templates must not duplicate Foundry-world object links or a campaign's temporary situation.

Therefore template creation removes:

- settlement name as the new settlement's name
- settlement image
- Actor UUID links
- Scene UUID links
- Journal UUID links
- NPC links
- current Dynamic Settlement State
- current conditions
- current faction-state changes
- settlement-level Scene/campaign links

Internal district/location/faction/law/etc. ids are regenerated when a custom template is instantiated, and internal references are remapped.

## Public API

Public API remains v1 and gains additive capabilities:

```js
const city = game.modules.get("pf2e-city-forge")?.api;

city.capabilities.generator === true;
city.capabilities.generatorTemplates === true;
city.capabilities.customTemplates === true;
```

### Templates

```js
await city.generator.listTemplates();
await city.generator.getTemplate(templateId);
await city.generator.saveTemplateFromSettlement(settlementId, label);
await city.generator.deleteTemplate(templateId);
```

### Generator

```js
await city.generator.getDefaults(templateId, seed);
await city.generator.preview(options);
await city.generator.create(options);
```

### UI

```js
city.ui.openGenerator();
```

## Browser polish

The Settlement Browser now provides:

- text search
- settlement-type filtering
- name / level / population sorting
- region and climate summary chips
- active-state count
- direct Generator launch
- save-as-template action

Filtering and sorting are client-side presentation behavior and do not alter settlement storage.

## Integration compatibility

Because generated settlements use the normal schema and repository path, existing integrations see them exactly like hand-authored settlements:

- Market Forge consumes their Economy Context.
- Weather Forge consumes canonical climate / geography.
- Atmosphere Forge consumes settlement/place/state context.
- Campaign Forge can target them through the existing integration contracts.

No integration receives a special generator-only data shape.
