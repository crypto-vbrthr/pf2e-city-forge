import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

test("module manifest exposes 0.1.2 Foundry 13 PF2e package", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "module.json"), "utf8"));
  assert.equal(manifest.id, "pf2e-city-forge");
  assert.equal(manifest.version, "0.1.2");
  assert.equal(manifest.compatibility.minimum, "13");
  assert.equal(manifest.relationships.systems[0].id, "pf2e");
  assert.ok(manifest.esmodules.includes("scripts/main.js"));
});

test("both localizations contain Regions control label", () => {
  for (const lang of ["de", "en"]) {
    const data = JSON.parse(fs.readFileSync(path.join(root, "lang", `${lang}.json`), "utf8"));
    assert.equal(data.CITYFORGE.Controls.CityForge, "City Forge");
  }
});

test("templates do not depend on project-specific handlebars helpers", () => {
  const editor = fs.readFileSync(path.join(root, "templates", "settlement-editor.hbs"), "utf8");
  assert.equal(editor.includes("(concat "), false);
  assert.equal(editor.includes("(eq "), false);
});
