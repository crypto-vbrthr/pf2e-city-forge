import test from "node:test";
import assert from "node:assert/strict";

import {
  GENERATOR_TEMPLATE_IDS,
  normalizeGeneratorOptions,
  suggestGeneratorValues
} from "../scripts/schema/generator-schema.js";

test("0.9.0 exposes ten built-in generator archetypes", () => {
  assert.deepEqual(GENERATOR_TEMPLATE_IDS, [
    "balanced",
    "frontier",
    "agricultural",
    "trade",
    "fortified",
    "port",
    "religious",
    "arcane",
    "mining",
    "metropolis"
  ]);
});

test("generator suggestions are deterministic for the same seed", () => {
  const first = suggestGeneratorValues({ type: "town", seed: "ostwall" });
  const second = suggestGeneratorValues({ type: "town", seed: "ostwall" });
  assert.deepEqual(first, second);
  assert.ok(first.level >= 5 && first.level <= 7);
  assert.ok(first.population >= 650 && first.population <= 6500);
});

test("generator options preserve custom terrain while climate remains canonical", () => {
  const options = normalizeGeneratorOptions({
    templateId: "builtin:port",
    type: "town",
    level: 6,
    population: 2400,
    climate: "mediterranean",
    terrain: "rocky coast with tidal flats"
  });

  assert.equal(options.climate, "mediterranean");
  assert.equal(options.terrain, "rocky coast with tidal flats");
});
