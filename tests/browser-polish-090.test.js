import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const template = fs.readFileSync(path.join(root, "templates", "settlement-browser.hbs"), "utf8");
const browser = fs.readFileSync(path.join(root, "scripts", "ui", "settlement-browser.js"), "utf8");

test("0.9 browser exposes generator, search, type filter, sorting and save-as-template", () => {
  assert.ok(template.includes('data-action="generate"'));
  assert.ok(template.includes("browser-search"));
  assert.ok(template.includes("browser-type"));
  assert.ok(template.includes("browser-sort"));
  assert.ok(template.includes('data-action="saveTemplate"'));
  assert.ok(browser.includes("#bindFilters()"));
  assert.ok(browser.includes("SettlementTemplateService.saveFromSettlement"));
});

test("browser cards expose region, climate and active-state summary without replacing core level/population data", () => {
  assert.ok(template.includes("{{region}}"));
  assert.ok(template.includes("{{climate}}"));
  assert.ok(template.includes("{{activeConditions}}"));
  assert.ok(template.includes("{{level}}"));
  assert.ok(template.includes("{{population}}"));
});
