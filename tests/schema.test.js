import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultSettlement } from "../scripts/schema/settlement-schema.js";
import { normalizeSettlement, validateSettlement } from "../scripts/schema/normalizer.js";


test("default settlement uses schema v1 and separates definition/state/links", () => {
  const settlement = createDefaultSettlement();
  assert.equal(settlement.schemaVersion, 1);
  assert.ok(settlement.definition);
  assert.ok(settlement.state);
  assert.ok(settlement.links);
  assert.equal(settlement.definition.economy.baseLevel.mode, "settlement");
});

test("normalizer clamps level and normalizes CSV-compatible arrays", () => {
  const settlement = normalizeSettlement({
    definition: {
      identity: { name: "Ostwall", level: 99, type: "village", traits: "trade, logging, trade" },
      population: { languages: "Common, Dwarven" }
    }
  });
  assert.equal(settlement.definition.identity.level, 25);
  assert.deepEqual(settlement.definition.identity.traits, ["trade", "logging"]);
  assert.deepEqual(settlement.definition.population.languages, ["Common", "Dwarven"]);
});

test("validation warns but does not reject unusual settlement level", () => {
  const result = validateSettlement({
    definition: { identity: { name: "Odd Village", type: "village", level: 7 } }
  });
  assert.equal(result.valid, true);
  assert.equal(result.warnings[0].code, "unusual-level-for-type");
});

test("validation requires a name", () => {
  const result = validateSettlement({});
  assert.equal(result.valid, false);
  assert.equal(result.errors[0].code, "name-required");
});
