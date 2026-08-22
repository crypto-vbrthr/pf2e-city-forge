import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const template = fs.readFileSync(path.join(root, "templates", "settlement-generator.hbs"), "utf8");
const app = fs.readFileSync(path.join(root, "scripts", "ui", "settlement-generator.js"), "utf8");
const css = fs.readFileSync(path.join(root, "styles", "city-forge.css"), "utf8");

test("generator UI exposes template, identity, climate, starter-content, preview and create controls", () => {
  for (const token of [
    'name="templateId"',
    'name="name"',
    'name="type"',
    'name="level"',
    'name="population"',
    'name="climate"',
    'name="terrain"',
    'name="includePlaces"',
    'name="includePolitics"',
    'name="includeEconomy"',
    'data-action="preview"',
    'data-action="reroll"',
    'data-action="create"'
  ]) assert.ok(template.includes(token), token);
});

test("generator template does not require project-specific Handlebars helpers", () => {
  assert.equal(template.includes("(eq "), false);
  assert.equal(template.includes("(concat "), false);
});

test("generator keeps form state in ApplicationV2 rather than depending on submit-on-change", () => {
  assert.ok(app.includes("this.formState"));
  assert.ok(app.includes("#captureForm()"));
  assert.ok(app.includes("SettlementGeneratorService.generate"));
});

test("generator CSS remains scoped to City Forge and provides a responsive two-column layout", () => {
  assert.ok(css.includes(".pf2e-city-forge .cf-generator-body"));
  assert.ok(css.includes("grid-template-columns: minmax(360px, .9fr) minmax(0, 1.35fr)"));
  assert.ok(css.includes("@media (max-width: 900px)"));
});
