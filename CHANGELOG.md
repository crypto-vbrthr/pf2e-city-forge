# Changelog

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
