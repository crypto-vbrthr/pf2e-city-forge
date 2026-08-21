import test from "node:test";
import assert from "node:assert/strict";
import { StateService } from "../scripts/services/state-service.js";

function settlement() {
  return {
    id: "settlement-1",
    revision: 8,
    definition: {
      identity: { name: "Ostwall", level: 4, type: "village" },
      factions: [{
        id: "elders",
        name: "Council of Elders",
        influence: "significant",
        governmentStance: "supportive"
      }],
      threats: [{ id: "wolves", name: "Wolf Packs", description: "Hungry wolves." }]
    },
    state: {
      prosperity: "normal",
      supply: "normal",
      security: "normal",
      order: "normal",
      mood: "normal",
      health: "normal",
      conditions: [
        { id: "shortage", enabled: true, type: "shortage", effects: { supply: -2, mood: -1 } },
        { id: "festival", enabled: true, type: "festival", effects: { mood: 2, prosperity: 1 } },
        { id: "disabled", enabled: false, type: "boom", effects: { prosperity: 2 } }
      ],
      factionModifiers: [{
        id: "elders-shift",
        enabled: true,
        factionId: "elders",
        influenceShift: 2,
        stanceOverride: "opposed"
      }],
      activeThreats: ["wolves"]
    },
    links: { journalUuid: "JournalEntry.city" }
  };
}

test("state context derives effective dimensions from active condition shifts", () => {
  const context = StateService.getContext(settlement());

  assert.equal(context.schema, "pf2e-city-forge/state-context");
  assert.equal(context.version, 1);
  assert.equal(context.dimensions.supply.value, "very-poor");
  assert.equal(context.dimensions.mood.value, "good");
  assert.equal(context.dimensions.prosperity.value, "good");
  assert.equal(context.activeConditions.length, 2);
  assert.equal(Object.isFrozen(context), true);
});

test("state context derives temporary faction influence and stance", () => {
  const faction = StateService.listFactionState(settlement())[0];
  assert.equal(faction.baselineInfluence, "significant");
  assert.equal(faction.effectiveInfluence, "dominant");
  assert.equal(faction.baselineStance, "supportive");
  assert.equal(faction.effectiveStance, "opposed");
});

test("state context resolves active threat records", () => {
  const context = StateService.getContext(settlement());
  assert.equal(context.activeThreats[0].id, "wolves");
  assert.equal(context.activeThreats[0].name, "Wolf Packs");
});
