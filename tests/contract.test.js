import test from "node:test";
import assert from "node:assert/strict";
import { EconomyService } from "../scripts/services/economy-service.js";
import { createDefaultSettlement } from "../scripts/schema/settlement-schema.js";

test("market consumers receive a derived frozen copy rather than mutable settlement data", () => {
  const input = createDefaultSettlement({
    definition: {
      identity: { name: "Market City", level: 6, type: "town" },
      economy: {
        categoryRules: [{
          id: "alchemy",
          selector: { categories: ["consumable"] },
          effect: { type: "levelModifier", value: 2 }
        }]
      }
    }
  });

  const context = EconomyService.getContext(input);
  assert.notEqual(context.rules, input.definition.economy.categoryRules);
  assert.equal(context.rules[0].effect.value, 2);
  assert.equal(Object.isFrozen(context.rules), true);
  assert.equal(Object.isFrozen(context.accessRules), true);
  assert.throws(() => { context.availability.baseLevel = 1; }, TypeError);
  assert.equal(input.definition.identity.level, 6);
});
