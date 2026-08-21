import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const css = fs.readFileSync(path.join(root, "styles", "city-forge.css"), "utf8");
const integration = fs.readFileSync(path.join(root, "scripts", "services", "integration-context-service.js"), "utf8");

test("City Forge detects the actual Campaign Forge module id", () => {
  assert.ok(integration.includes('moduleId: "campaign-forge"'));
  assert.equal(integration.includes('moduleId: "pf2e-campaign-forge"'), false);
});

test("critical City Forge UI selectors are scoped to the City Forge application", () => {
  for (const selector of [
    ".pf2e-city-forge .cf-tabs",
    ".pf2e-city-forge .cf-tab-row",
    ".pf2e-city-forge .cf-panel-card",
    ".pf2e-city-forge .cf-toolbar"
  ]) assert.ok(css.includes(selector));
  assert.equal(/^\.cf-tabs\s*\{/m.test(css), false);
  assert.equal(/^\.cf-panel-card\s*\{/m.test(css), false);
});
