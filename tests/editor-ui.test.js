import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const template = fs.readFileSync(path.join(root, "templates", "settlement-editor.hbs"), "utf8");
const script = fs.readFileSync(path.join(root, "scripts", "ui", "settlement-editor.js"), "utf8");
const css = fs.readFileSync(path.join(root, "styles", "city-forge.css"), "utf8");

test("full settlement editor provides twelve compact tabs", () => {
  for (const tab of [
    "overview", "geography", "population", "governance", "law-security",
    "economy", "features", "places", "npcs", "factions", "state", "threats"
  ]) {
    assert.ok(template.includes(`data-cf-panel="${tab}"`));
  }
  assert.ok(template.includes("cf-tabs"));
  assert.ok(css.includes(".cf-tab-panel.is-active"));
});

test("population and threats use structured repeatable editors", () => {
  assert.ok(template.includes('data-cf-template="ancestry"'));
  assert.ok(template.includes('data-cf-template="religion"'));
  assert.ok(template.includes('data-cf-template="threat"'));
  assert.ok(script.includes("_syncAncestryDraftFromDOM"));
  assert.ok(script.includes("ancestriesFromDraft"));
  assert.ok(script.includes("collectReligions"));
  assert.ok(script.includes("collectThreats"));
});


test("ancestry controls are isolated from FormDataExtended and captured before submit", () => {
  assert.ok(template.includes('data-cf-ancestry-name'));
  assert.ok(template.includes('data-cf-ancestry-percentage type="text" inputmode="decimal"'));
  assert.equal(template.includes('name="ancestryPercentage"'), false);
  assert.equal(template.includes('name="ancestryName"'), false);
  assert.ok(script.includes('_syncAncestryDraftFromDOM'));
  assert.ok(script.includes('root.addEventListener("input"'));
  assert.ok(script.includes('data-cf-ancestry-percentage'));
});



test("ancestry save path uses the pre-submit edit buffer instead of submit-time form reads", () => {
  assert.ok(script.includes("this._ancestryDraft = null"));
  assert.ok(script.includes("_syncAncestryDraftFromDOM"));
  assert.ok(script.includes("ancestriesFromDraft(ancestryDraftBeforeSave, createId)"));
  assert.equal(script.includes("collectAncestries(_form)"), false);
  assert.equal(script.includes("collectAncestries(this.element)"), false);
});


test("rerender event listeners are rebound through AbortController", () => {
  assert.ok(script.includes("this._eventAbortController?.abort()"));
  assert.ok(script.includes("this._eventAbortController = new AbortController()"));
  assert.ok(script.includes("{ signal }"));
});

test("ancestry diagnostics cover the complete persistence path", () => {
  assert.ok(script.includes('debugLog("prepare-context"'));
  assert.ok(script.includes('debugLog("submit-before-validation"'));
  assert.ok(script.includes('debugLog("submit-after-validation"'));
  assert.ok(script.includes('debugLog("submit-update-return"'));
  assert.ok(script.includes('debugLog("submit-persisted-readback"'));
});


test("ancestry percentage template avoids the global Handlebars percentage helper name", () => {
  assert.ok(template.includes('value="{{percentageValue}}"'));
  assert.equal(template.includes('value="{{percentage}}"'), false);
  assert.ok(script.includes("percentageValue: entry.percentage"));
});

test("render diagnostics expose the actual post-template ancestry input values", () => {
  assert.ok(script.includes("renderedAncestries:"));
  assert.ok(script.includes('row.querySelector("[data-cf-ancestry-percentage]")?.value'));
});

test("economy editor exposes market rules and access rules", () => {
  assert.ok(template.includes('data-cf-template="marketRule"'));
  assert.ok(template.includes('data-cf-template="accessRule"'));
  assert.ok(template.includes('name="marketRuleEffectType"'));
  assert.ok(template.includes('name="accessRuleGrant"'));
  assert.ok(script.includes("collectMarketRules"));
  assert.ok(script.includes("collectAccessRules"));
});

test("features editor exposes PF2e presets and parameter fields", () => {
  assert.ok(template.includes('data-cf-template="feature"'));
  assert.ok(template.includes('name="featureType"'));
  assert.ok(template.includes('name="featureItemTypes"'));
  assert.ok(template.includes('name="featureTraditions"'));
  assert.ok(template.includes('name="featureReligion"'));
  assert.ok(script.includes("collectFeatures"));
  assert.ok(script.includes("_syncFeatureRow"));
});

test("editor exposes geography, authorities, imports exports and spellcasting services", () => {
  for (const field of [
    'name="region"', 'name="terrain"', 'name="climate"',
    'name="publicAuthorityName"', 'name="hiddenAuthorityName"',
    'name="imports"', 'name="exports"', 'name="spellcastingEnabled"'
  ]) assert.ok(template.includes(field));
});

test("places editor exposes embedded districts and locations with Foundry links", () => {
  assert.ok(template.includes('data-cf-template="district"'));
  assert.ok(template.includes('data-cf-template="location"'));
  assert.ok(template.includes('data-cf-district-name'));
  assert.ok(template.includes('data-cf-location-district-select'));
  assert.ok(template.includes('data-cf-drop-kind="Scene"'));
  assert.ok(template.includes('data-cf-drop-kind="JournalEntry"'));
  assert.ok(script.includes("collectDistricts"));
  assert.ok(script.includes("collectLocations"));
  assert.ok(script.includes("_refreshReferenceOptions"));
});

test("NPC link editor stores Actor UUID and settlement context without Actor stats", () => {
  assert.ok(template.includes('data-cf-template="npc"'));
  assert.ok(template.includes('data-cf-npc-dropzone'));
  assert.ok(template.includes('data-cf-npc-actor-uuid'));
  assert.ok(template.includes('data-cf-npc-role'));
  assert.ok(template.includes('data-cf-npc-importance'));
  assert.ok(template.includes('data-cf-npc-location-select'));
  assert.ok(script.includes("collectNpcLinks"));
  assert.ok(script.includes("_hydrateNpcRow"));
  assert.equal(template.includes('data-cf-npc-hp='), false);
  assert.equal(template.includes('data-cf-npc-ac='), false);
});

test("district/location/NPC repeatables avoid FormDataExtended names", () => {
  assert.equal(template.includes('name="districtName"'), false);
  assert.equal(template.includes('name="locationName"'), false);
  assert.equal(template.includes('name="npcActorUuid"'), false);
});


test("government, law/security, and factions expose structured editors", () => {
  for (const field of [
    'name="governanceLegitimacy"',
    'name="governanceBureaucracy"',
    'name="governanceCorruption"',
    'name="lawComplexity"',
    'name="lawDocumentation"',
    'name="securityType"',
    'data-cf-security-commander-select',
    'data-cf-template="punishment"',
    'data-cf-template="law"',
    'data-cf-template="faction"'
  ]) assert.ok(template.includes(field));

  assert.ok(script.includes("collectPunishments"));
  assert.ok(script.includes("collectLaws"));
  assert.ok(script.includes("collectFactions"));
});

test("political repeatables avoid FormDataExtended repeated names", () => {
  assert.equal(template.includes('name="lawName"'), false);
  assert.equal(template.includes('name="punishmentName"'), false);
  assert.equal(template.includes('name="factionName"'), false);
});


test("dynamic settlement state exposes dimensions, conditions and temporary overlays", () => {
  assert.ok(template.includes('data-cf-panel="state"'));
  assert.ok(template.includes('data-cf-template="stateCondition"'));
  assert.ok(template.includes('data-cf-template="stateMarketRule"'));
  assert.ok(template.includes('data-cf-template="stateAccessRule"'));
  assert.ok(template.includes('data-cf-template="factionState"'));
  assert.ok(template.includes('data-cf-state-threat'));
  assert.ok(script.includes("collectStateConditions"));
  assert.ok(script.includes("collectStateMarketRules"));
  assert.ok(script.includes("collectStateAccessRules"));
  assert.ok(script.includes("collectFactionStateModifiers"));
});

test("state repeatables do not depend on repeated FormData field names", () => {
  assert.equal(template.includes('name="stateConditionLabel"'), false);
  assert.equal(template.includes('name="stateMarketRuleLabel"'), false);
  assert.equal(template.includes('name="stateFactionModifier"'), false);
});


test("dynamic state preview recalculates effective values before save", () => {
  assert.ok(template.includes('data-cf-state-effective="{{key}}"'));
  assert.ok(template.includes('data-cf-state-shift="{{key}}"'));
  assert.ok(script.includes("_syncStatePreview()"));
  assert.ok(script.includes('event.target.closest("[data-cf-state-effect]")'));
  assert.ok(script.includes("removedStateCondition"));
});
