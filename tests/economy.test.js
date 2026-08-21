import test from "node:test";
import assert from "node:assert/strict";
import { EconomyService, deriveSpellRank } from "../scripts/services/economy-service.js";
import { createDefaultSettlement } from "../scripts/schema/settlement-schema.js";

function settlement() {
  return createDefaultSettlement({
    id: "settlement-ostwall",
    revision: 3,
    definition: {
      identity: { name: "Ostwall", level: 4, type: "village" },
      economy: {
        availability: {
          common: "available",
          uncommon: "restricted",
          rare: "unavailable",
          unique: "unavailable"
        }
      }
    },
    links: { journalUuid: "JournalEntry.abc" }
  });
}

test("economy context uses settlement level by default", () => {
  const context = EconomyService.getContext(settlement());
  assert.equal(context.schema, "pf2e-city-forge/economy");
  assert.equal(context.version, 1);
  assert.equal(context.ruleSchemaVersion, 1);
  assert.equal(context.subject.version, 1);
  assert.equal(context.availability.baseLevel, 4);
  assert.equal(context.settlement.uuid, "JournalEntry.abc");
  assert.equal(context.provenance.revision, 3);
  assert.equal(context.services.spellcasting.maxRank, 2);
  assert.equal(Object.isFrozen(context), true);
});

test("fixed economy level overrides settlement level", () => {
  const input = settlement();
  input.definition.economy.baseLevel = { mode: "fixed", value: 7 };
  const context = EconomyService.getContext(input);
  assert.equal(context.availability.baseLevel, 7);
  assert.equal(context.services.spellcasting.maxRank, 4);
});

test("feature-derived rules are merged without persisting duplicate rule data", () => {
  const input = settlement();
  input.definition.features = [{
    id: "smiths",
    type: "artisan-city",
    parameters: { itemTypes: ["weapon"] }
  }];
  const context = EconomyService.getContext(input);
  assert.equal(context.rules.length, 1);
  assert.equal(context.rules[0].source.type, "feature");
  assert.equal(input.definition.economy.categoryRules.length, 0);
});

test("economy service can evaluate a catalog-like subject", () => {
  const input = settlement();
  input.definition.economy.categoryRules = [{
    id: "alchemy",
    selector: { itemTypes: ["consumable"] },
    effect: { type: "levelModifier", value: 2 }
  }];
  const result = EconomyService.evaluate(input, {
    sourceKind: "item",
    itemType: "consumable",
    level: 6,
    rarity: "common"
  });
  assert.equal(result.maximumLevel, 6);
  assert.equal(result.available, true);
});

test("virtual default market exists without stored market entry", () => {
  const markets = EconomyService.listMarkets(settlement());
  assert.deepEqual(markets[0], { id: "default", name: null, virtual: true, enabled: true });
});

test("spell rank derivation follows settlement-level progression", () => {
  assert.equal(deriveSpellRank(0), 0);
  assert.equal(deriveSpellRank(1), 1);
  assert.equal(deriveSpellRank(4), 2);
  assert.equal(deriveSpellRank(9), 5);
  assert.equal(deriveSpellRank(20), 10);
  assert.equal(deriveSpellRank(25), 10);
});


test("temporary state access rules are merged into the live economy context", () => {
  const settlement = createDefaultSettlement({
    definition: {
      identity: { name: "Quarantine", level: 5, type: "town" }
    },
    state: {
      accessModifiers: [{
        id: "quarantine",
        label: "Restricted alchemical goods",
        selector: { itemTypes: ["consumable"], rarities: ["uncommon"] },
        grant: "restricted"
      }]
    }
  });

  const context = EconomyService.getContext(settlement);
  assert.ok(context.accessRules.some((rule) => rule.id === "quarantine"));
});
