import test from "node:test";
import assert from "node:assert/strict";
import { PoliticsService } from "../scripts/services/politics-service.js";

function settlement() {
  return {
    id: "settlement-1",
    revision: 3,
    definition: {
      identity: { name: "Ostwall", level: 4, type: "village" },
      districts: [{ id: "old-town", name: "Old Town", type: "government" }],
      locations: [{ id: "hall", name: "Council Hall", districtId: "old-town" }],
      npcs: [{ id: "reeve", actorUuid: "Actor.reeve", role: "Reeve", districtId: "old-town", locationId: "hall" }],
      law: {
        punishments: [{ id: "fine", name: "Fine", severity: "minor" }],
        laws: [{ id: "curfew", name: "Curfew", districtId: "old-town", punishmentId: "fine" }]
      },
      security: { commanderNpcId: "reeve", headquartersLocationId: "hall" },
      factions: [{ id: "elders", name: "Council of Elders", leaderNpcId: "reeve", locationId: "hall" }]
    },
    links: { journalUuid: "JournalEntry.city" }
  };
}

test("politics context derives readable linked political data without mutating settlement records", () => {
  const context = PoliticsService.getContext(settlement());
  assert.equal(context.schema, "pf2e-city-forge/politics-context");
  assert.equal(context.version, 1);
  assert.equal(context.law.laws[0].districtName, "Old Town");
  assert.equal(context.law.laws[0].punishmentName, "Fine");
  assert.equal(context.security.commanderNpc.id, "reeve");
  assert.equal(context.security.headquartersLocation.name, "Council Hall");
  assert.equal(context.factions[0].leaderNpc.id, "reeve");
  assert.equal(context.factions[0].locationName, "Council Hall");
  assert.equal(Object.isFrozen(context), true);
});

test("politics service can list and resolve laws and factions", () => {
  assert.equal(PoliticsService.listLaws(settlement())[0].id, "curfew");
  assert.equal(PoliticsService.getLaw(settlement(), "curfew").name, "Curfew");
  assert.equal(PoliticsService.listFactions(settlement())[0].id, "elders");
  assert.equal(PoliticsService.getFaction(settlement(), "elders").name, "Council of Elders");
});
