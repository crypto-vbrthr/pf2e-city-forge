import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const template = fs.readFileSync(path.join(root, "templates", "settlement-editor.hbs"), "utf8");
const editor = fs.readFileSync(path.join(root, "scripts", "ui", "settlement-editor.js"), "utf8");

test("Geography climate is a combobox rather than a free-text input", () => {
  assert.ok(template.includes('<select name="climate">'));
  assert.equal(template.includes('<input name="climate" type="text"'), false);
  assert.ok(editor.includes("SETTLEMENT_CLIMATE_ZONES.map"));
});

test("legacy climate values remain visible until a canonical climate is selected", () => {
  assert.ok(template.includes("geography.climateLegacy"));
  assert.ok(template.includes("CITYFORGE.ClimateZones.Legacy"));
});
