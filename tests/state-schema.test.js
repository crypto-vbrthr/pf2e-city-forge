import test from "node:test";
import assert from "node:assert/strict";
import { normalizeSettlement } from "../scripts/schema/normalizer.js";

test("schema v7 normalizes dynamic state conditions and overlays", () => {
  const settlement = normalizeSettlement({
    definition: {
      identity: { name: "Stormport", level: 6, type: "town" },
      factions: [{ id: "guild", name: "Guild", influence: "significant" }],
      threats: [{ id: "raiders", name: "Raiders" }]
    },
    state: {
      prosperity: "good",
      supply: "poor",
      conditions: [{
        id: "siege",
        type: "siege",
        severity: "severe",
        effects: { supply: -9, mood: -2, health: 1 }
      }],
      accessModifiers: [{
        id: "weapons",
        label: "Weapons restricted",
        selector: { itemTypes: ["weapon"] },
        grant: "restricted"
      }],
      factionModifiers: [{
        id: "guild-shift",
        factionId: "guild",
        influenceShift: 2,
        stanceOverride: "hostile"
      }],
      activeThreats: ["raiders", "missing"]
    }
  });

  assert.equal(settlement.schemaVersion, 7);
  assert.equal(settlement.state.conditions[0].effects.supply, -2);
  assert.equal(settlement.state.conditions[0].effects.health, 1);
  assert.equal(settlement.state.accessModifiers[0].grant, "restricted");
  assert.equal(settlement.state.factionModifiers[0].factionId, "guild");
  assert.deepEqual(settlement.state.activeThreats, ["raiders"]);
});

test("invalid faction state references are cleared without deleting the modifier", () => {
  const settlement = normalizeSettlement({
    definition: { identity: { name: "Empty", level: 1, type: "hamlet" } },
    state: {
      factionModifiers: [{
        label: "Rumor-driven shift",
        factionId: "missing",
        influenceShift: 4
      }]
    }
  });

  assert.equal(settlement.state.factionModifiers.length, 1);
  assert.equal(settlement.state.factionModifiers[0].factionId, null);
  assert.equal(settlement.state.factionModifiers[0].influenceShift, 4);
});
