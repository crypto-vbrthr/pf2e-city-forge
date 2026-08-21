import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const template = fs.readFileSync(path.join(root, "templates", "settlement-editor.hbs"), "utf8");
const script = fs.readFileSync(path.join(root, "scripts", "ui", "settlement-editor.js"), "utf8");
const css = fs.readFileSync(path.join(root, "styles", "city-forge.css"), "utf8");

test("full settlement editor provides seven compact tabs", () => {
  for (const tab of ["overview", "geography", "population", "governance", "economy", "features", "threats"]) {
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
