import { normalizeSettlement } from "../schema/normalizer.js";

export class LocationService {
  static getGraph(input) {
    const settlement = normalizeSettlement(input);
    const districts = settlement.definition.districts;
    const locations = settlement.definition.locations;
    const npcLinks = settlement.definition.npcs;

    const graphDistricts = districts.map((district) => ({
      ...structuredClone(district),
      locationIds: locations.filter((entry) => entry.districtId === district.id).map((entry) => entry.id),
      npcLinkIds: npcLinks.filter((entry) => entry.districtId === district.id).map((entry) => entry.id)
    }));

    const graphLocations = locations.map((location) => ({
      ...structuredClone(location),
      npcLinkIds: npcLinks.filter((entry) => entry.locationId === location.id).map((entry) => entry.id)
    }));

    return deepFreeze({
      schema: "pf2e-city-forge/location-graph",
      version: 1,
      settlement: {
        id: settlement.id,
        uuid: settlement.links.journalUuid,
        name: settlement.definition.identity.name,
        revision: settlement.revision
      },
      districts: graphDistricts,
      locations: graphLocations,
      npcLinks: structuredClone(npcLinks)
    });
  }

  static listDistricts(input) {
    return this.getGraph(input).districts;
  }

  static listLocations(input, { districtId = null } = {}) {
    const locations = this.getGraph(input).locations;
    return districtId ? locations.filter((entry) => entry.districtId === districtId) : locations;
  }

  static listNpcLinks(input, { districtId = null, locationId = null } = {}) {
    let links = this.getGraph(input).npcLinks;
    if (districtId) links = links.filter((entry) => entry.districtId === districtId);
    if (locationId) links = links.filter((entry) => entry.locationId === locationId);
    return links;
  }

  static getDistrict(input, districtId) {
    return this.getGraph(input).districts.find((entry) => entry.id === districtId) ?? null;
  }

  static getLocation(input, locationId) {
    return this.getGraph(input).locations.find((entry) => entry.id === locationId) ?? null;
  }
}

function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}
