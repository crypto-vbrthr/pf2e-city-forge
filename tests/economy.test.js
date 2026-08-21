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

test("virtual default market exists without stored market entry", () => {
  const markets = EconomyService.listMarkets(settlement());
  assert.deepEqual(markets[0], { id: "default", name: null, virtual: true });
});

test("spell rank derivation follows settlement-level progression", () => {
  assert.equal(deriveSpellRank(0), 0);
  assert.equal(deriveSpellRank(1), 1);
  assert.equal(deriveSpellRank(4), 2);
  assert.equal(deriveSpellRank(9), 5);
  assert.equal(deriveSpellRank(20), 10);
  assert.equal(deriveSpellRank(25), 10);
});
