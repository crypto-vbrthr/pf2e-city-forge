import test from "node:test";
import assert from "node:assert/strict";
import { normalizeSettlement } from "../scripts/schema/normalizer.js";

test("government, law, security and factions normalize into structured schema v6 records", () => {
  const settlement = normalizeSettlement({
    definition: {
      identity: { name: "Ironbridge", level: 6, type: "town" },
      governance: {
        form: "Council",
        legitimacy: "contested",
        bureaucracy: "heavy",
        corruption: { level: "high", notes: "Patronage networks" },
        publicAuthority: { name: "Council", title: "Magistrates", uuid: "Actor.council" },
        hiddenAuthority: { name: "The Veiled Hand", title: "Secret patrons" }
      },
      districts: [{ id: "docks", name: "Docks", type: "docks" }],
      locations: [{ id: "watchhouse", name: "Watch House", districtId: "docks" }],
      npcs: [{ id: "captain", actorUuid: "Actor.captain", role: "Watch Captain", districtId: "docks", locationId: "watchhouse" }],
      law: {
        complexity: "complex",
        documentation: "mixed",
        punishments: [{ id: "fine", name: "Heavy Fine", severity: "moderate" }],
        laws: [{
          id: "weapons",
          name: "Peacebonded Weapons",
          category: "weapons",
          status: "enforced",
          districtId: "docks",
          punishmentId: "fine"
        }]
      },
      security: {
        type: "professional-watch",
        watchSize: 40,
        militiaSize: 180,
        readiness: "high",
        competence: "trained",
        commanderNpcId: "captain",
        headquartersLocationId: "watchhouse",
        fortifications: "stone wall, river gate"
      },
      factions: [{
        id: "guild",
        name: "River Guild",
        type: "mercantile",
        influence: "major",
        visibility: "public",
        governmentStance: "supportive",
        leaderNpcId: "captain",
        districtId: "docks",
        locationId: "watchhouse"
      }]
    }
  });

  assert.equal(settlement.schemaVersion, 6);
  assert.equal(settlement.definition.governance.legitimacy, "contested");
  assert.equal(settlement.definition.law.laws[0].punishmentId, "fine");
  assert.equal(settlement.definition.security.commanderNpcId, "captain");
  assert.deepEqual(settlement.definition.security.fortifications, ["stone wall", "river gate"]);
  assert.equal(settlement.definition.factions[0].districtId, "docks");
});

test("invalid political references are cleared without deleting their records", () => {
  const settlement = normalizeSettlement({
    definition: {
      identity: { name: "Broken Links", level: 2, type: "village" },
      law: {
        punishments: [{ id: "fine", name: "Fine" }],
        laws: [{ name: "Curfew", districtId: "missing", punishmentId: "missing" }]
      },
      security: { commanderNpcId: "missing", headquartersLocationId: "missing" },
      factions: [{ name: "Guild", leaderNpcId: "missing", districtId: "missing", locationId: "missing" }]
    }
  });

  assert.equal(settlement.definition.law.laws[0].districtId, null);
  assert.equal(settlement.definition.law.laws[0].punishmentId, null);
  assert.equal(settlement.definition.security.commanderNpcId, null);
  assert.equal(settlement.definition.factions[0].leaderNpcId, null);
  assert.equal(settlement.definition.factions[0].districtId, null);
});
