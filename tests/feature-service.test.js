import test from "node:test";
import assert from "node:assert/strict";
import { FeatureService } from "../scripts/services/feature-service.js";

test("Artisan City compiles to a +4 category level rule", () => {
  const compiled = FeatureService.compileEconomy([{
    id: "smiths",
    enabled: true,
    type: "artisan-city",
    parameters: { itemTypes: ["weapon", "armor"] }
  }]);
  assert.equal(compiled.rules.length, 1);
  assert.deepEqual(compiled.rules[0].selector.itemTypes, ["weapon", "armor"]);
  assert.equal(compiled.rules[0].effect.type, "levelModifier");
  assert.equal(compiled.rules[0].effect.value, 4);
  assert.equal(compiled.rules[0].source.id, "smiths");
});

test("Magical Academy only grants uncommon access when GM option is enabled", () => {
  const disabled = FeatureService.compileEconomy([{
    id: "academy",
    enabled: true,
    type: "magical-academy",
    parameters: { traditions: ["arcane"], grantUncommonAccess: false }
  }]);
  const enabled = FeatureService.compileEconomy([{
    id: "academy",
    enabled: true,
    type: "magical-academy",
    parameters: { traditions: ["arcane"], grantUncommonAccess: true }
  }]);
  assert.equal(disabled.accessRules.length, 0);
  assert.equal(enabled.accessRules.length, 1);
  assert.deepEqual(enabled.accessRules[0].selector.sourceKinds, ["spell", "ritual"]);
  assert.deepEqual(enabled.accessRules[0].selector.traditions, ["arcane"]);
  assert.deepEqual(enabled.accessRules[0].selector.rarities, ["uncommon"]);
});

test("non-market feature presets remain descriptive", () => {
  const compiled = FeatureService.compileEconomy([
    { id: "learned", type: "learned" },
    { id: "faith", type: "religious-bias" },
    { id: "artists", type: "artists-haven" }
  ]);
  assert.deepEqual(compiled.rules, []);
  assert.deepEqual(compiled.accessRules, []);
});
