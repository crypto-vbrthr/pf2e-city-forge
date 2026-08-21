# Changelog

## 0.2.0 - Full Settlement Editor

- Replaced the initial single-page form with a six-tab Settlement Editor.
- Added complete identity editing with aliases, traits, image path and long description.
- Added structured geography data for region, terrain, climate and notes.
- Added structured ancestry entries with optional population percentages.
- Added structured religion entries with prominent/common/minority/forbidden status.
- Added official and hidden/actual authority fields to government data.
- Expanded basic economy editing with wealth, industries, imports, exports, rarity availability, economy notes and spellcasting services.
- Replaced comma-only threat editing with repeatable named threat records and descriptions.
- Added live editor header summary for name, type, level and population.
- Added conditional UI behavior for fixed market level and fixed spellcasting rank.
- Added browser refresh hooks after settlement creation, update and deletion.
- Advanced the settlement storage schema to v2 with automatic v1 migration.
- Added validation warning when entered ancestry shares exceed 100%.
- Kept Public API v1 and Economy Context v1 stable for future Market Forge integration.
- Expanded DE/EN localization.
- Expanded automated tests for migrations, structured demographics and the Full Settlement Editor.

## 0.1.2

- Vertically centers the settlement name, type badge, level, and population chips within each browser card.
- Makes the main clickable settlement area fill the complete card height, avoiding Foundry button-height styles pulling the content toward the top edge.
- Adds a browser UI regression test for the full-height centered card content.

## 0.1.1

Settlement Browser presentation polish.

- Redesigned settlement rows as clearer cards with a dedicated place icon.
- Left-aligned settlement identity and separated type, level, and population into compact badges.
- Moved technical revision information out of the visible card body.
- Added a clearer action divider and stronger hover/focus feedback.
- Improved responsive layout for narrower browser windows.

## 0.1.0

Initial City Forge foundation.

- Added settlement schema v1 and normalizer.
- Added JournalEntry repository and migration framework.
- Added Regions submenu entry and Settlement Browser.
- Added first settlement editor.
- Added read-only Economy Context API for future Market Forge integration.
- Added JSON import/export.
- Added German and English localization.
- Added automated core contract tests.
