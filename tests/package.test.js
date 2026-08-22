import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

test("module manifest exposes stable 1.0.1 Foundry 13 PF2e package", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "module.json"), "utf8"));
  assert.equal(manifest.id, "pf2e-city-forge");
  assert.equal(manifest.version, "1.0.1");
  assert.equal(manifest.compatibility.minimum, "14");
  assert.equal(manifest.relationships.systems[0].id, "pf2e");
  assert.ok(manifest.esmodules.includes("scripts/main.js"));
});

test("both localizations contain economy rule and feature navigation", () => {
  for (const lang of ["de", "en"]) {
    const data = JSON.parse(fs.readFileSync(path.join(root, "lang", `${lang}.json`), "utf8"));
    assert.equal(data.CITYFORGE.Controls.CityForge, "City Forge");
    assert.ok(data.CITYFORGE.Tabs.Economy);
    assert.ok(data.CITYFORGE.Tabs.Features);
    assert.ok(data.CITYFORGE.Tabs.Places);
    assert.ok(data.CITYFORGE.Tabs.Npcs);
    assert.ok(data.CITYFORGE.Tabs.LawSecurity);
    assert.ok(data.CITYFORGE.Tabs.Factions);
    assert.ok(data.CITYFORGE.Tabs.State);
    assert.ok(data.CITYFORGE.Locations.NpcDropTitle);
    assert.ok(data.CITYFORGE.Economy.MarketRules);
    assert.ok(data.CITYFORGE.Economy.AccessRules);
    assert.ok(data.CITYFORGE.FeatureTypes["artisan-city"]);
  }
});

test("templates do not depend on project-specific handlebars helpers", () => {
  const editor = fs.readFileSync(path.join(root, "templates", "settlement-editor.hbs"), "utf8");
  assert.equal(editor.includes("(concat "), false);
  assert.equal(editor.includes("(eq "), false);
  assert.equal(editor.includes("@partial-block"), false);
});
