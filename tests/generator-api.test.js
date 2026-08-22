import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const api = fs.readFileSync(path.join(root, "scripts", "api", "public-api.js"), "utf8");
const main = fs.readFileSync(path.join(root, "scripts", "main.js"), "utf8");

test("public API advertises generator/template capabilities and additive v1 methods", () => {
  for (const token of [
    "generator: true",
    "generatorTemplates: true",
    "customTemplates: true",
    "browserFilters: true",
    "listTemplates()",
    "getDefaults(",
    "preview(options",
    "saveTemplateFromSettlement",
    "openGenerator"
  ]) assert.ok(api.includes(token), token);
});

test("custom template world storage is registered during init", () => {
  assert.ok(main.includes("SettlementTemplateService.registerSettings()"));
});
