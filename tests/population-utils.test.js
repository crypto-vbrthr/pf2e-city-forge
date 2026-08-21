import test from "node:test";
import assert from "node:assert/strict";
import {
  ancestriesFromDraft,
  ancestryDraftFromEntries,
  formatPopulationPercentage,
  parsePopulationPercentage
} from "../scripts/schema/population-utils.js";

test("population percentage parser accepts German and JSON decimals", () => {
  assert.equal(parsePopulationPercentage("62,5"), 62.5);
  assert.equal(parsePopulationPercentage("37.5"), 37.5);
  assert.equal(parsePopulationPercentage("12 %"), 12);
});

test("population percentage parser never returns NaN", () => {
  for (const value of [NaN, "NaN", "undefined", "null", "", null, undefined, "nonsense"]) {
    assert.equal(parsePopulationPercentage(value), null);
  }
});

test("population percentage parser clamps to zero through one hundred", () => {
  assert.equal(parsePopulationPercentage("-5"), 0);
  assert.equal(parsePopulationPercentage("125"), 100);
});

test("population percentage formatter renders invalid legacy data blank", () => {
  assert.equal(formatPopulationPercentage(NaN), "");
  assert.equal(formatPopulationPercentage("NaN"), "");
  assert.equal(formatPopulationPercentage(25.5), "25.5");
});


test("ancestry edit draft preserves row alignment until persistence", () => {
  const draft = [
    { id: "human", name: "Menschen", percentage: "50" },
    { id: "elf", name: "Elfen", percentage: "30,5" },
    { id: "orc", name: "Orks", percentage: "19.5" }
  ];

  const persisted = ancestriesFromDraft(draft, () => "generated");
  assert.deepEqual(persisted, [
    { id: "human", name: "Menschen", percentage: 50 },
    { id: "elf", name: "Elfen", percentage: 30.5 },
    { id: "orc", name: "Orks", percentage: 19.5 }
  ]);
});

test("ancestry draft renders invalid legacy percentages blank before editing", () => {
  const draft = ancestryDraftFromEntries([
    { id: "human", name: "Menschen", percentage: "NaN" },
    { id: "elf", name: "Elfen", percentage: 25 }
  ]);

  assert.deepEqual(draft, [
    { id: "human", name: "Menschen", percentage: "" },
    { id: "elf", name: "Elfen", percentage: "25" }
  ]);
});

