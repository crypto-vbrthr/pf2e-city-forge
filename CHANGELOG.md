# Changelog

## 1.1.0

### Structured Population
- Reworked ancestry distribution editing around structured ancestry identities while preserving free-form/homebrew support.
- Known ancestries are discovered dynamically from the PF2e system ancestry compendium instead of being hard-coded in City Forge.
- Each ancestry row can now be:
  - a known PF2e ancestry,
  - `Other / unspecified`, or
  - a custom/homebrew ancestry.
- Structured ancestry rows store additive `source`, `slug`, and optional PF2e compendium `uuid` metadata alongside the existing row id, display name, and percentage.
- Existing 1.0.x ancestry rows remain compatible. The settlement schema stays v7.
- Legacy free-text ancestry rows are matched to the current PF2e ancestry catalog when possible when the settlement is edited and saved.

### Crowd Integration
- Added Population Context v1 for read-only settlement population consumption.
- Added `api.population.getContext(settlementId)`.
- Added `api.population.listAncestries(settlementId)`.
- Added `api.population.getAncestryCatalog()`.
- Added `api.integrations.crowd.getContext(settlementId)`.
- `api.integrations.getContextForScene(sceneUuid, "crowd")` and `"population"` resolve the active settlement and return Population Context v1.
- Duplicate semantic ancestry rows are aggregated in Population Context.
- The context explicitly reports allocated, unallocated, explicit-other, and effective-other percentages so Crowd Forge does not need to interpret City Forge storage directly.

### UI
- Added a live ancestry percentage summary.
- Percentages below 100 remain valid; the remainder is explicitly described as `Other / unspecified`.
- Custom ancestry names remain fully editable.
- If the PF2e ancestry compendium is unavailable, existing structured data is preserved instead of being downgraded.

### Compatibility
- Public API remains stable v1.
- Settlement schema remains v7; no migration is required.
- Population Context is a new additive v1 contract.
- Existing Market, Weather, Atmosphere, Campaign, Generator, and State contracts are unchanged.

## 1.0.1

### Fixed
- Generator name and region fields now persist their draft values immediately while typing.
- This prevents ApplicationV2 rerenders from restoring the previous generator state before the text field loses focus.
- Name, region, level, population, terrain, and seed now synchronize on both `input` and `change`.

### Improved
- Dropping an Actor onto **Official Authority** now fills both the Actor UUID and the authority name.
- Dropping an Actor onto **Actual / Hidden Power** now fills both the Actor UUID and the authority name.
- Manually changing either authority Actor UUID also attempts to resolve and update the paired name field.
- Authority titles remain untouched so the GM can keep a role/title independent of the Actor name.

### Compatibility
- Public API remains stable v1.
- Settlement schema remains v7.
- No migration is required from 1.0.0.

## 1.0.0

### Stable Public API
- Declared Public API v1 stable for the City Forge 1.x line.
- Added `api.stability`, `api.contracts`, `api.hooks`, and `api.supports(capability)`.
- Centralized canonical public hook names.
- Added stable-contract documentation covering compatibility and ownership boundaries.

### Integration review
- Reviewed Market Forge, Weather Forge, Atmosphere Forge, and Campaign Forge integration boundaries.
- Added detailed Scene resolution with explicit ambiguity reporting while preserving existing `getContextForScene()` behavior.
- Existing Economy, Weather, Atmosphere, Campaign, Location, Politics, and State contracts remain version 1.

### Concurrency and state hardening
- Added optimistic settlement revision checks to protected writes.
- State Patch v1 now protects against stale read-modify-write overwrites.
- State Patch v1 accepts optional `expectedRevision`.
- No-op State Patches no longer rewrite settlement Journals or increment revision.
- State Patch results now expose `noop`.

### Import/export hardening
- Export format remains v1.
- Future unsupported export versions now fail closed instead of being silently interpreted as v1.
- Missing legacy `formatVersion` remains accepted as v1.

### Compatibility
- Settlement schema remains v7.
- No settlement migration is required from 0.9.0.
- Generator/templates remain normal City Forge settlement authoring paths.
- Public API remains v1.
- All changes are additive or hardening changes within existing contracts.

## 0.9.0

### Generator
- Added a dedicated ApplicationV2 Settlement Generator.
- Added deterministic seed-based level/population suggestions.
- Added live normalized settlement preview and normal City Forge validation.
- Generated settlements are created through the normal SettlementService and open directly in the standard editor.
- Added optional generation switches for places, politics, economy, and features.
- Terrain remains homebrew-friendly free text with common datalist suggestions.
- Climate continues to use the canonical City Forge / Weather Forge ids.

### Built-in templates
- Added ten built-in authoring templates:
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
- Built-ins create useful starter districts/locations/economy/politics where appropriate.
- Built-ins intentionally avoid generating Actor/Scene/Journal links, ancestry percentages, named religions, active crises, or unresolved rules-bearing mechanics.

### Custom templates
- Existing settlements can be saved as reusable world templates from the Settlement Browser.
- Custom templates appear in the Generator and can be deleted there.
- Foundry UUID links and Dynamic Settlement State are stripped from templates.
- Internal ids are regenerated and references remapped on instantiation.

### Browser polish
- Added text search.
- Added settlement-type filter.
- Added name/level/population sorting.
- Added region, climate, and active-state summary chips.
- Added direct Generator launch.
- Added save-as-template card action.

### API
- Public API remains v1 with additive generator/template capabilities and methods.
- Added `api.generator.*`.
- Added `api.ui.openGenerator()`.

### Compatibility
- Settlement schema remains v7.
- Economy, Location, Politics, State, Integration, and State Patch contracts remain unchanged.
- Market Forge / Weather Forge / Atmosphere Forge / Campaign Forge compatibility is preserved.
- No persistent settlement migration is required.

## 0.8.2

### Weather integration hardening
- Replaced the free-text settlement climate field with a localized combobox.
- Stored climate values now use the same canonical ids as Weather Forge:
  `temperate`, `mediterranean`, `coastal`, `arctic`, `desert`, `tropical`, `mountain`, `swamp`, `magical`.
- Existing German/English free-text climate values are migrated to canonical ids where they map unambiguously.
- Unmapped legacy/homebrew climate text is preserved in `geography.climateLegacy` instead of being discarded.
- Weather Context now therefore exposes a stable canonical `geography.climate` value for new/migrated settlements.

### Compatibility
- Settlement schema upgraded from v6 to v7.
- Public API remains v1.
- Integration Context remains v1.
- State Patch remains v1.
- Weather Forge 1.1.0 remains backward-compatible through its alias mapper; Weather Forge 1.1.1 can consume the canonical ids directly.

## 0.8.1

### Fixed
- Corrected Campaign Forge module detection from `pf2e-campaign-forge` to the actual module id `campaign-forge`.
- Fully scoped City Forge CSS beneath `.pf2e-city-forge`.
- City Forge no longer applies generic `.cf-*` rules such as `.cf-tabs`, `.cf-panel`, or `.cf-toolbar` to other Forge applications.
- This fixes the Campaign Forge navigation being forced into City Forge's grid/tab styling when both modules are active.

### Compatibility
- Settlement schema remains v6.
- Public API remains v1.
- Integration Context remains v1.
- State Patch remains v1.
- No persistent data migration is required.

## 0.8.0

### Added
- Optional integration status for Campaign Forge, Weather Forge, and Atmosphere Forge.
- Compact integration-status display on the settlement Overview tab.
- Integration Context v1.
- Read-only Campaign Context with stable target ids.
- Read-only Weather Context with geography and scene/location scope.
- Read-only Atmosphere Context with geography, effective dynamic state, active conditions/threats, civic context, and effective faction state.
- Scene-to-settlement/district/location resolution with specificity ordering.
- `api.integrations.resolveScene(sceneUuid)`.
- `api.integrations.getContextForScene(sceneUuid, consumer)`.
- Safe State Patch v1.
- `api.state.applyPatch(settlementId, patch, options)`.
- `api.integrations.campaign.applyStatePatch(settlementId, patch, options)`.
- State-patch dry-run mode.
- `pf2eCityForge.statePatched` hook.
- `pf2eCityForge.integrationReady` hook.

### Integration boundaries
- Campaign Forge may change only Dynamic Settlement State through the State Patch contract.
- Weather Forge receives City geography/place context but remains owner of current weather, forecasts, history, and weather effects.
- Atmosphere Forge receives City atmosphere-relevant context but remains owner of atmosphere generation and presentation.
- City Forge does not assume another module's private API shape and does not write external module flags.

### Compatibility
- Settlement schema remains v6.
- Public API remains v1 with additive methods.
- Economy Context remains v1.
- Location Graph remains v1.
- Politics Context remains v1.
- State Context remains v1.
- Market Forge integration remains unchanged.
- No optional module is declared as a required dependency.

## 0.7.1

### UI Polish
- Condition/event notes in the Dynamic Settlement State tab now use the full available card width.
- General settlement-state notes now use the full available panel width.
- Both note fields render as block labels with vertically resizable, 100%-width text areas.

### Compatibility
- Settlement schema remains v6.
- Public API remains v1.
- State Context remains v1.
- Market Forge integration is unchanged.

## 0.7.0

### Added
- New Dynamic Settlement State editor tab.
- Six baseline state dimensions: prosperity, supply, security, order, mood, and health.
- Derived effective state from stacked active condition shifts.
- Live effective-state preview while editing.
- Structured, enable/disable-able state conditions.
- Editable presets for shortage, unrest, siege, epidemic, boom, festival, disaster, crackdown, occupation, recovery, and custom conditions.
- Structured active-threat selection referencing durable settlement threats.
- Temporary faction influence shifts and stance overrides.
- Temporary market rules using the existing Market Rule schema.
- Temporary access rules using the existing Access Rule schema.
- State Context v1.
- Public read-only `api.state` context methods.

### Changed
- Settlement schema upgraded from v5 to v6.
- Economy Context now also merges temporary state access rules.
- Temporary market rules continue to use the existing `state.modifiers` path and therefore remain compatible with Market Forge live providers.
- Invalid active-threat and faction-state references are cleared during normalization instead of deleting dependent state records.

### Design
- Condition severity is descriptive and never secretly scales mechanical state shifts.
- Presets provide state-dimension starting values only and do not invent hidden PF2e modifiers.
- Calendar dates and automatic condition expiry are deliberately deferred to Calendar/Campaign integration.

### Compatibility
- Public API remains v1 with additive state capabilities.
- Economy Context remains v1.
- Location Graph remains v1.
- Politics Context remains v1.
- Market Forge 0.2.0 remains compatible and requires no update.

## 0.6.1

### UI Polish
- Settlement editor widened from 1040×860 to 1200×880.
- Replaced the horizontally scrolling 11-tab strip with two semantic navigation rows.
- Row 1: Overview, Geography, Population, Government, Law & Security, Economy.
- Row 2: Features, Places, NPCs, Factions, Threats.
- Each row can wrap further on narrower windows.
- Removed horizontal tab scrolling.
- Reduced tab padding slightly while keeping icon and label.
- Active tabs now use a complete rounded selection suited to multi-row navigation.
- Very narrow displays retain the existing icon-only treatment.

### Compatibility
- Settlement schema remains v5.
- Public API remains v1.
- Economy Context, Location Graph, Politics Context, and Market Forge contracts are unchanged.

## 0.6.0

### Added
- Expanded structured government definition with legitimacy, bureaucracy, succession, corruption, and Actor links for public/hidden authorities.
- New Law & Security editor tab.
- Structured laws with categories, enforcement status, optional district scope, descriptions, and notes.
- Reusable structured punishments with severity.
- Structured settlement security with enforcement type, watch/militia sizes, readiness, competence, commander NPC link, headquarters location, fortifications, and notes.
- New Factions editor tab.
- Structured factions with type, influence, visibility, government stance, leader NPC, district/location headquarters, Journal link, goals, methods, resources, territory, and notes.
- Read-only Politics Context v1.
- Public `api.politics` methods and government/law/security/faction capabilities.

### Changed
- Settlement schema upgraded from v4 to v5.
- Government, law, security, and faction references are normalized against existing City Forge locations/NPC links.
- Deleting referenced civic records clears broken references instead of cascading deletion.
- Political migration defaults are deliberately neutral where older schemas did not contain the information.

### Compatibility
- Public API remains v1 with additive capabilities.
- Economy Context remains v1.
- Location Graph remains v1.
- Market Forge 0.2.0 provider integration remains compatible and requires no update.

## 0.5.2

### Fixed
- Restored the canonical `templates/settlement-editor.hbs` path so the editor no longer depends on a newly added template filename.
- The canonical template itself contains the full Places and NPC panels.
- Removed the auxiliary `settlement-editor-v5.hbs` file.
- Runtime diagnostics now describe an incomplete installed module instead of assuming a Foundry template-cache problem.

### Installation hardening
- 0.5.2 is packaged in a canonical `pf2e-city-forge/` module folder instead of a version-suffixed folder.
- For this hotfix, replace the existing `Data/modules/pf2e-city-forge` directory completely instead of copying only selected files over it.
- This ensures template, JavaScript, localization, and styles all come from the same build.

### Compatibility
- Settlement schema remains v4.
- Public API remains v1.
- Location Graph remains v1.
- Market Forge integration remains unchanged.

## 0.5.1

### Fixed
- Places and NPC tabs no longer depend on the previously cached `settlement-editor.hbs` template path.
- The 0.5.x editor now uses a versioned template path (`settlement-editor-v5.hbs`), forcing Foundry to load the template that actually contains the new Places and NPC panels.
- Added a defensive runtime check that reports a stale/incomplete editor template instead of silently presenting an empty tab.

### Cause
- The editor navigation is generated dynamically from JavaScript.
- City Forge 0.4.0 used the same template path but did not yet contain Places or NPC panels.
- If Foundry retained the old compiled template in its session cache while loading the 0.5.0 JavaScript, the new tab buttons appeared, but clicking them had no matching panel to display.

### Compatibility
- Settlement schema remains v4.
- Public API remains v1.
- Location Graph remains v1.
- Market Forge integration is unchanged.

## 0.5.0

### Added
- Embedded structured districts with stable ids, types, traits, notes, and optional Scene/Journal links.
- Embedded structured locations with optional district assignment and Scene/Journal links.
- Foundry Actor-based NPC links with local role, importance, district/location assignment, and notes.
- Drag-and-drop Actor linking from the Foundry sidebar.
- Drag-and-drop Scene and JournalEntry UUID linking.
- Open-link buttons for linked Foundry documents.
- New **Places** and **NPCs** editor tabs.
- `LocationService` and read-only Location Graph v1.
- Public API namespace `api.locations`.
- Public capabilities `districts`, `locations`, and `npcLinks`.
- Automatic graph cleanup for invalid district/location references.

### Changed
- Settlement schema upgraded from v3 to v4.
- Existing 0.4.x and earlier settlements migrate automatically.
- District, location, and NPC repeatable controls avoid Foundry FormDataExtended field aggregation and are collected directly from their own rows.

### Data ownership
- Districts and locations are City Forge embedded records, not separate Foundry documents.
- NPC statistics are never copied into settlement data; City Forge stores only the Actor UUID plus settlement-specific metadata.
- Scene and Journal documents remain Foundry-owned and are referenced only by UUID.

### Compatibility
- Public API remains v1 with additive location methods.
- Economy Context remains v1.
- Market Forge 0.2.0 provider integration is unchanged and compatible.

## 0.4.0

### Added
- First-class live market-source contract for optional consumer modules.
- `api.capabilities.marketProvider`.
- `api.capabilities.marketSources`.
- `api.economy.getSources()`.
- `api.economy.getSource(sourceId)`.
- `api.economy.getContextForSource(sourceId)`.
- Stable source descriptors combining settlement, market, revision, and display labels.
- Virtual default market exposed automatically as a provider source.

### Compatibility
- No schema bump: settlement schema remains v3.
- Public API remains v1 with additive methods.
- Economy Context remains v1.
- City Forge still has no hard or soft runtime dependency on Market Forge.

## 0.3.7

### Fixed
- Fixed the actual ancestry-percentage display bug after the 0.3.6 diagnostics showed that values remained correct through draft, normalization, validation, repository update, persisted read-back, and context preparation.
- The editor view model no longer exposes the percentage as the bare Handlebars identifier `percentage`.
- The template now renders `percentageValue`, avoiding a collision with a globally registered Handlebars helper named `percentage` in the Foundry/PF2e environment.
- This collision was why a valid persisted value such as `92` appeared as `NaN` only after the editor rerendered.

### Diagnostic
- `render-bind` debug output now also includes the values actually present in the rendered ancestry inputs.
- Debug logging remains optional and disabled by default.

### Compatibility
- No schema bump: settlement schema remains v3.
- No persisted data migration is required.
- Public API, Economy Context, and Market Forge integration contracts are unchanged.

## 0.3.6

### Fixed
- Prevents duplicate ApplicationV2 event listeners across rerenders by aborting the previous listener set before rebinding.
- A single click on “Hinzufügen” now creates exactly one ancestry row regardless of how often the editor has previously rendered.
- The multiple-row symptom is unrelated to previously deleted ancestry records; it was caused by accumulated render listeners.

### Diagnostic
- Added optional client-side `Debug-Protokollierung` / `Debug Logging` setting.
- When enabled, ancestry diagnostics are logged with the prefix `[CityForge:AncestryDebug]`.
- The log records persisted values on load, live DOM values, the edit buffer, normalized save data, validated data, update return data, and an immediate repository read-back after save.
- This is intended to identify the exact stage at which the remaining percentage/NaN issue occurs in Foundry.

### Compatibility
- No schema bump: settlement schema remains v3.
- Public API, Economy Context, and Market Forge integration contracts are unchanged.

## 0.3.5

### Fixed
- Ancestry names and percentages now use an application-owned edit buffer.
- Percentage text is captured on every input/change event, before Foundry begins form submission processing.
- Saving no longer reads ancestry percentages from `FormDataExtended` or from the form during the submit callback.
- The edit buffer is normalized only at persistence time, preserving `25`, `25.5`, and `25,5` correctly.
- Invalid legacy `NaN` values still render as blank and are removed when the settlement is saved.

### Why this differs from 0.3.1–0.3.4
- Earlier fixes still read the ancestry controls during the submit lifecycle.
- 0.3.5 removes that dependency entirely: current ancestry values already exist in City Forge state before Submit is invoked.

### Compatibility
- No schema bump: settlement schema remains v3.
- Public API, Economy Context, and Market Forge integration contracts are unchanged.

## 0.3.4

### Fixed
- Ancestry percentage controls are now completely excluded from Foundry `FormDataExtended` processing.
- Each ancestry row is collected directly through dedicated `data-cf-*` controls, so name, ID, and percentage cannot be collapsed or type-cast independently.
- `NaN`, `"NaN"`, infinity-like values, blank values, and malformed percentage strings are normalized to an empty percentage instead of being rendered back to the UI.
- Both German decimal commas and decimal dots remain supported.
- New ancestry rows receive a stable ID immediately.

### Compatibility
- No schema bump: settlement schema remains v3.
- Existing malformed 0.3.1–0.3.3 percentage values are sanitized on load and permanently repaired on the next save.
- Public API, Economy Context, and Market Forge integration contracts are unchanged.

## 0.3.3

### Fixed
- Population ancestry percentages no longer rely on Foundry's repeated `type=number` FormData handling.
- Percentage values are read directly from their ancestry row in the submitted HTML form, preserving row-to-row alignment.
- Percentage inputs now use locale-friendly decimal text input and accept both `25.5` and `25,5`.
- Values are clamped to 0–100 during normalization.
- Existing 0.3.1/0.3.2 ancestry repair remains in place.

### Compatibility
- No schema bump: settlement schema remains v3.
- Public API, Economy Context, and Market Forge integration contracts are unchanged.

## 0.3.2

### Fixed
- Repeated ancestry fields returned by Foundry's `FormDataExtended` are now expanded correctly when they arrive as a JSON-encoded array.
- Ancestries no longer reopen as a single value such as `["Humans","Elves","Orcs"]`.
- The 0.3.1 population-percentage persistence fix remains intact, including fractional percentages.

### Compatibility
- No schema bump: settlement schema remains v3.
- Existing malformed ancestry rows created by 0.3.1 are normalized on the next save when their value is a JSON array string.
- Public API, Economy Context, and Market Forge integration contracts are unchanged.

## 0.3.1

### Fixed
- Population ancestry percentages are now read from the submitted FormData and persist reliably across save/reopen cycles.
- Percentage values are no longer truncated to integers; fractional shares are preserved.
- Population percentage inputs explicitly support decimal values.

### Compatibility
- No schema bump: settlement schema remains v3.
- Public API remains v1.
- Economy context and Market Forge integration contracts are unchanged.

## 0.3.0

### Added
- Canonical market-rule schema with reusable selectors.
- Market effects for level modifiers, absolute maximum level, availability, and price multiplier.
- Access-rule schema using the same selector contract.
- Pure `MarketRuleEngine` with deterministic ordered evaluation.
- Settlement feature presets: Learned, Magical Academy, Religious Bias, Artisan City, Artists' Haven, and Custom.
- Feature compilation layer for market-relevant PF2e feature effects.
- Economy editor sections for market rules and access rules.
- Dedicated Features editor tab.
- Public API helpers `economy.evaluate()` and `economy.evaluateContext()`.
- Market-subject compatibility contract designed around the supplied Market Forge catalog-entry shape.
- Schema v3 migration and expanded automated tests.

### Changed
- `EconomyService` now merges manual rules, feature-derived rules, state modifiers, and optional market overrides into one read-only context.
- Public API remains v1 but advertises `economyRules`, `accessRules`, and `features` capabilities.
- Economy context remains v1 and gains additive rule metadata plus compiled feature information.
- Editor width increased slightly to accommodate structured rule editing.

### Compatibility
- Existing 0.1.x and 0.2.x settlement records migrate automatically.
- Existing API v1 consumers that only read baseline level, rarity availability, rules, access rules, or spellcasting services remain compatible.