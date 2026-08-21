import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const template = fs.readFileSync(path.join(root, "templates", "settlement-editor.hbs"), "utf8");
const script = fs.readFileSync(path.join(root, "scripts", "ui", "settlement-editor.js"), "utf8");
const css = fs.readFileSync(path.join(root, "styles", "city-forge.css"), "utf8");

test("full settlement editor provides six compact tabs", () => {
  for (const tab of ["overview", "geography", "population", "governance", "economy", "threats"]) {
    assert.ok(template.includes(`data-cf-panel="${tab}"`));
  }
  assert.ok(template.includes("cf-tabs"));
  assert.ok(css.includes(".cf-tab-panel.is-active"));
});

test("population and threats use structured repeatable editors", () => {
  assert.ok(template.includes("data-cf-template=\"ancestry\""));
  assert.ok(template.includes("data-cf-template=\"religion\""));
  assert.ok(template.includes("data-cf-template=\"threat\""));
  assert.ok(script.includes("collectAncestries"));
  assert.ok(script.includes("collectReligions"));
  assert.ok(script.includes("collectThreats"));
});

test("editor exposes geography, authorities, imports exports and spellcasting services", () => {
  for (const field of [
    'name="region"', 'name="terrain"', 'name="climate"',
    'name="publicAuthorityName"', 'name="hiddenAuthorityName"',
    'name="imports"', 'name="exports"', 'name="spellcastingEnabled"'
  ]) assert.ok(template.includes(field));
});
