import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const template = fs.readFileSync(path.join(root, "templates", "settlement-editor.hbs"), "utf8");
const editor = fs.readFileSync(path.join(root, "scripts", "ui", "settlement-editor.js"), "utf8");

test("population editor uses ancestry dropdowns with custom and Other support", () => {
  for (const token of [
    "data-cf-ancestry-choice",
    "data-cf-ancestry-source",
    "data-cf-ancestry-slug",
    "data-cf-ancestry-uuid",
    "data-cf-ancestry-name",
    "data-cf-ancestry-allocated",
    "data-cf-ancestry-unallocated"
  ]) assert.ok(template.includes(token), token);

  assert.ok(editor.includes("AncestryCatalogService.list()"));
  assert.ok(editor.includes("_syncAncestryRow"));
  assert.ok(editor.includes("summarizeAncestryPercentages"));
});

test("ancestry dropdown remains homebrew-safe if PF2e catalog data is missing", () => {
  assert.ok(template.includes("CITYFORGE.Population.CustomAncestryPlaceholder"));
  assert.ok(template.includes("CITYFORGE.Population.CatalogUnavailable"));
  assert.ok(editor.includes("CITYFORGE.Population.CustomAncestry"));
  assert.ok(editor.includes("CITYFORGE.Population.OtherAncestries"));
  assert.ok(editor.includes('entry.source === "pf2e" && entry.slug'));
});
