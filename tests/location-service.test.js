import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultSettlement } from "../scripts/schema/settlement-schema.js";
import { LocationService } from "../scripts/services/location-service.js";

function settlement() {
  return createDefaultSettlement({
    id: "settlement-ostwall",
    revision: 6,
    definition: {
      identity: { name: "Ostwall", level: 4, type: "village" },
      districts: [
        { id: "market", name: "Market", type: "commercial" },
        { id: "temple", name: "Temple Hill", type: "religious" }
      ],
      locations: [
        { id: "inn", name: "The Fox", type: "inn", districtId: "market" },
        { id: "shrine", name: "Erastil Shrine", type: "temple", districtId: "temple" }
      ],
      npcs: [
        { id: "npc-1", actorUuid: "Actor.one", role: "Innkeeper", districtId: "market", locationId: "inn" },
        { id: "npc-2", actorUuid: "Actor.two", role: "Priest", districtId: "temple", locationId: "shrine" }
      ]
    },
    links: { journalUuid: "JournalEntry.ostwall" }
  });
}

test("location graph derives district/location/NPC relationships", () => {
  const graph = LocationService.getGraph(settlement());
  assert.equal(graph.version, 1);
  assert.deepEqual(graph.districts[0].locationIds, ["inn"]);
  assert.deepEqual(graph.districts[0].npcLinkIds, ["npc-1"]);
  assert.deepEqual(graph.locations[1].npcLinkIds, ["npc-2"]);
  assert.equal(Object.isFrozen(graph), true);
});

test("location service filters locations and NPC links by place", () => {
  assert.deepEqual(LocationService.listLocations(settlement(), { districtId: "market" }).map((entry) => entry.id), ["inn"]);
  assert.deepEqual(LocationService.listNpcLinks(settlement(), { locationId: "shrine" }).map((entry) => entry.id), ["npc-2"]);
});
