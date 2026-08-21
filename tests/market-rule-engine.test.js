import test from "node:test";
import assert from "node:assert/strict";
import { MarketRuleEngine } from "../scripts/rules/market-rule-engine.js";

function context(overrides = {}) {
  return {
    availability: {
      baseLevel: 4,
      rarity: {
        common: "available",
        uncommon: "restricted",
        rare: "unavailable",
        unique: "unavailable"
      }
    },
    rules: [],
    accessRules: [],
    ...overrides
  };
}

test("category level modifier raises the effective maximum", () => {
  const result = MarketRuleEngine.evaluate(context({
    rules: [{
      id: "artisan",
      selector: { categories: ["weapon"] },
      effect: { type: "levelModifier", value: 4 }
    }]
  }), {
    sourceKind: "item",
    category: "weapon",
    level: 8,
    rarity: "common"
  });
  assert.equal(result.maximumLevel, 8);
  assert.equal(result.available, true);
  assert.deepEqual(result.matchedRules, ["artisan"]);
});

test("selectors combine populated dimensions with AND semantics", () => {
  const rule = {
    id: "dwarf-weapons",
    selector: { itemTypes: ["weapon"], traitsAny: ["dwarf"] },
    effect: { type: "levelModifier", value: 2 }
  };
  const miss = MarketRuleEngine.evaluate(context({ rules: [rule] }), {
    itemType: "armor",
    traits: ["dwarf"],
    level: 5,
    rarity: "common"
  });
  const hit = MarketRuleEngine.evaluate(context({ rules: [rule] }), {
    itemType: "weapon",
    traits: ["dwarf"],
    level: 5,
    rarity: "common"
  });
  assert.equal(miss.maximumLevel, 4);
  assert.equal(hit.maximumLevel, 6);
});

test("access rules are evaluated after ordinary availability rules", () => {
  const result = MarketRuleEngine.evaluate(context({
    rules: [{
      id: "block",
      selector: { traitsAny: ["dwarf"] },
      effect: { type: "availability", value: "unavailable" }
    }],
    accessRules: [{
      id: "grant",
      selector: { traitsAny: ["dwarf"], rarities: ["uncommon"] },
      grant: "available"
    }]
  }), {
    itemType: "weapon",
    traits: ["dwarf"],
    level: 4,
    rarity: "uncommon"
  });
  assert.equal(result.availability, "available");
  assert.equal(result.available, true);
  assert.deepEqual(result.matchedAccessRules, ["grant"]);
});

test("price multipliers compose without mutating the context", () => {
  const input = context({
    rules: [
      { id: "a", selector: {}, effect: { type: "priceMultiplier", value: 1.25 } },
      { id: "b", selector: {}, effect: { type: "priceMultiplier", value: 0.8 } }
    ]
  });
  const result = MarketRuleEngine.evaluate(input, { level: 1, rarity: "common" });
  assert.equal(result.priceMultiplier, 1);
  assert.equal(input.rules[0].effect.value, 1.25);
  assert.equal(Object.isFrozen(result), true);
});
