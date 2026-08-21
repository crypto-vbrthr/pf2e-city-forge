import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultSettlement } from "../scripts/schema/settlement-schema.js";
import { normalizeSettlement, validateSettlement } from "../scripts/schema/normalizer.js";


test("default settlement uses schema v2 and separates definition/state/links", () => {
  const settlement = createDefaultSettlement();
  assert.equal(settlement.schemaVersion, 2);
  assert.ok(settlement.definition);
  assert.ok(settlement.state);
  assert.ok(settlement.links);
  assert.equal(settlement.definition.economy.baseLevel.mode, "settlement");
  assert.deepEqual(settlement.definition.governance.publicAuthority, { name: "", title: "", uuid: null });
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

test("full editor demographics preserve structured ancestry and religion fields", () => {
  const settlement = normalizeSettlement({
    definition: {
      population: {
        ancestries: [{ name: "Human", percentage: 72 }, { name: "Dwarf", percentage: "18" }],
        religions: [{ name: "Erastil", status: "prominent" }, "Abadar"]
      }
    }
  });
  assert.equal(settlement.definition.population.ancestries[0].percentage, 72);
  assert.equal(settlement.definition.population.ancestries[1].percentage, 18);
  assert.equal(settlement.definition.population.religions[0].status, "prominent");
  assert.equal(settlement.definition.population.religions[1].status, "common");
});

test("full editor geography and authority values normalize safely", () => {
  const settlement = normalizeSettlement({
    definition: {
      geography: { region: " Varisia ", terrain: "Coast", climate: "Temperate" },
      governance: { publicAuthority: "Mayor", hiddenAuthority: { name: "Guild", title: "Council" } }
    }
  });
  assert.equal(settlement.definition.geography.region, "Varisia");
  assert.equal(settlement.definition.governance.publicAuthority.name, "Mayor");
  assert.equal(settlement.definition.governance.hiddenAuthority.title, "Council");
});

test("validation warns but does not reject unusual settlement level", () => {
  const result = validateSettlement({
    definition: { identity: { name: "Odd Village", type: "village", level: 7 } }
  });
  assert.equal(result.valid, true);
  assert.equal(result.warnings[0].code, "unusual-level-for-type");
});

test("validation warns if ancestry percentages exceed 100", () => {
  const result = validateSettlement({
    definition: {
      identity: { name: "Crowded", type: "town", level: 5 },
      population: { ancestries: [{ name: "Human", percentage: 70 }, { name: "Elf", percentage: 40 }] }
    }
  });
  assert.equal(result.valid, true);
  assert.ok(result.warnings.some((warning) => warning.code === "ancestry-percent-over-100"));
});

test("validation requires a name", () => {
  const result = validateSettlement({});
  assert.equal(result.valid, false);
  assert.equal(result.errors[0].code, "name-required");
});
