import { createId, structuredCloneSafe } from "./settlement-schema.js";

export const DISTRICT_TYPES = Object.freeze([
  "mixed", "residential", "commercial", "market", "government", "religious",
  "industrial", "docks", "entertainment", "slums", "military", "other"
]);

export const LOCATION_TYPES = Object.freeze([
  "landmark", "shop", "tavern", "inn", "temple", "government", "guild",
  "workshop", "residence", "warehouse", "gate", "plaza", "other"
]);

export const NPC_IMPORTANCE = Object.freeze(["minor", "supporting", "notable", "leader"]);

export function createDistrict(overrides = {}) {
  return {
    id: createId("district"), name: "", type: "mixed", traits: [], description: "",
    sceneUuid: null, journalUuid: null, notes: "", ...structuredCloneSafe(overrides)
  };
}

export function createLocation(overrides = {}) {
  return {
    id: createId("location"), name: "", type: "landmark", districtId: null, traits: [],
    description: "", sceneUuid: null, journalUuid: null, notes: "", ...structuredCloneSafe(overrides)
  };
}

export function createNpcLink(overrides = {}) {
  return {
    id: createId("npc"), actorUuid: null, role: "", importance: "supporting",
    districtId: null, locationId: null, notes: "", ...structuredCloneSafe(overrides)
  };
}
