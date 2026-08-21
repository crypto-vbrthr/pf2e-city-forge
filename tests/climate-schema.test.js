import test from "node:test";
import assert from "node:assert/strict";
import { normalizeSettlement } from "../scripts/schema/normalizer.js";
import { SETTLEMENT_CLIMATE_ZONES, normalizeSettlementClimate } from "../scripts/schema/climate-schema.js";

test("City Forge canonical climate ids exactly match the Weather Forge climate contract", () => {
  assert.deepEqual(SETTLEMENT_CLIMATE_ZONES, [
    "temperate",
    "mediterranean",
    "coastal",
    "arctic",
    "desert",
    "tropical",
    "mountain",
    "swamp",
    "magical"
  ]);
});

test("old German and English climate strings migrate to canonical ids", () => {
  for (const [input, expected] of [
    ["Gemäßigt", "temperate"],
    ["Temperate", "temperate"],
    ["Mediterran", "mediterranean"],
    ["Maritim", "coastal"],
    ["Arktisch", "arctic"],
    ["Wüste", "desert"],
    ["Tropisch", "tropical"],
    ["Gebirge", "mountain"],
    ["Sumpf", "swamp"],
    ["Magisch", "magical"]
  ]) {
    assert.equal(normalizeSettlementClimate(input).climate, expected);
  }
});

test("unmapped old/homebrew climate text is preserved instead of discarded", () => {
  const settlement = normalizeSettlement({
    definition: {
      identity: { name: "Oddtown", level: 3, type: "village" },
      geography: { climate: "Sternenregenklima" }
    }
  });

  assert.equal(settlement.schemaVersion, 7);
  assert.equal(settlement.definition.geography.climate, "");
  assert.equal(settlement.definition.geography.climateLegacy, "Sternenregenklima");
});

test("canonical climate replaces legacy text once a supported climate is selected", () => {
  const result = normalizeSettlementClimate("coastal", "Sternenregenklima");
  assert.equal(result.climate, "coastal");
  assert.equal(result.climateLegacy, "");
});
