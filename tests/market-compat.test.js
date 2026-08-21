import test from "node:test";
import assert from "node:assert/strict";
import { MarketRuleEngine } from "../scripts/rules/market-rule-engine.js";

const context = {
  availability: {
    baseLevel: 4,
    rarity: {
      common: "available",
      uncommon: "restricted",
      rare: "unavailable",
      unique: "unavailable"
    }
  },
  rules: [{
    id: "dwarf-stock",
    selector: { traitsAny: ["dwarf"] },
    effect: { type: "levelModifier", value: 2 }
  }],
  accessRules: [{
    id: "arcane-academy",
    selector: { sourceKinds: ["spell"], traditions: ["arcane"], rarities: ["uncommon"] },
    grant: "available"
  }]
};

test("current Market Forge item catalog shape maps directly to the subject contract", () => {
  const marketForgeEntry = {
    uuid: "Compendium.pf2e.equipment-srd.Item.demo",
    itemType: "weapon",
    category: "martial",
    level: 6,
    rarity: "common",
    traits: ["dwarf"],
    slug: "demo-axe",
    sourcePack: "pf2e.equipment-srd"
  };
  const result = MarketRuleEngine.evaluate(context, { ...marketForgeEntry, sourceKind: "item" });
  assert.equal(result.maximumLevel, 6);
  assert.equal(result.available, true);
});

test("current Market Forge spell catalog shape maps traditions without full documents", () => {
  const marketForgeSpell = {
    uuid: "Compendium.pf2e.spells-srd.Item.demo",
    baseRank: 2,
    rarity: "uncommon",
    traditions: ["arcane"],
    traits: [],
    slug: "demo-spell",
    sourcePack: "pf2e.spells-srd"
  };
  const result = MarketRuleEngine.evaluate(context, {
    ...marketForgeSpell,
    sourceKind: "spell",
    level: 4
  });
  assert.equal(result.availability, "available");
  assert.equal(result.available, true);
});
