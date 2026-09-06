import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const api = fs.readFileSync(path.join(root, "scripts", "api", "public-api.js"), "utf8");
const constants = fs.readFileSync(path.join(root, "scripts", "constants.js"), "utf8");

test("stable API v1 advertises additive structured population and Crowd capabilities", () => {
  for (const token of [
    "structuredPopulation: true",
    "populationContext: true",
    "ancestryCatalog: true",
    "crowdIntegration: true",
    "population: Object.freeze",
    "getAncestryCatalog",
    "crowd: Object.freeze",
    'consumer === "crowd"',
    'consumer === "population"'
  ]) assert.ok(api.includes(token), token);

  assert.ok(constants.includes("POPULATION_CONTEXT_VERSION = 1"));
  assert.ok(constants.includes("populationContext: POPULATION_CONTEXT_VERSION"));
});
