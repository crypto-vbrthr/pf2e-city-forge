# PF2e City Forge 0.5.0

City Forge stores Pathfinder 2e settlements as structured world data in Foundry VTT.

## 0.5.0: Districts, Locations & NPC Links

This release adds the settlement's spatial and social structure without turning City Forge into a map editor or duplicating Foundry documents.

### Districts

Districts are embedded settlement records and remain optional. A small village can have no districts at all.

Each district can store:

- stable City Forge id
- name
- district type
- traits
- description and notes
- optional Foundry Scene UUID
- optional Foundry JournalEntry UUID

### Locations

Locations are also embedded records. They can exist with or without a district.

Each location can store:

- stable City Forge id
- name
- location type
- optional district assignment
- traits
- description and notes
- optional Scene UUID
- optional JournalEntry UUID

Scene and Journal links can be typed as UUIDs or filled by dragging the corresponding Foundry document onto the field.

### NPC links

City Forge does not copy NPC statistics.

An NPC link stores only settlement-specific context:

- stable link id
- Foundry Actor UUID
- local role
- importance
- optional district
- optional location
- notes

The editor resolves Actor name and image live from Foundry. Actors can be linked by dragging them from the sidebar onto the NPC drop zone.

If the Actor's name, portrait, or statistics change later, City Forge still points to the same Actor.

### Referential integrity

During normalization:

- missing district references are cleared
- missing location references are cleared
- when an NPC is assigned to a location inside a district, its district is aligned with that location
- deleting a district does not delete its locations; they become district-less on the next save
- deleting a location does not delete linked NPCs; the missing location reference is cleared

### Public location graph

API v1 now advertises:

```js
api.capabilities.districts === true;
api.capabilities.locations === true;
api.capabilities.npcLinks === true;
```

Consumers can request a derived read-only graph:

```js
const graph = await game.modules
  .get("pf2e-city-forge")
  .api.locations.getGraph(settlementId);
```

The graph contains districts, locations, NPC links, and derived relationship ids. It is intended for later Campaign Forge, Atmosphere Forge, Encounter Forge, and similar integrations.

Additional methods:

```js
await api.locations.listDistricts(settlementId);
await api.locations.listLocations(settlementId, { districtId });
await api.locations.listNpcLinks(settlementId, { districtId, locationId });
await api.locations.getDistrict(settlementId, districtId);
await api.locations.getLocation(settlementId, locationId);
```

## Compatibility

- Foundry VTT: minimum/verified 13
- PF2e system: minimum 8.0.0
- City Forge API: 1
- Settlement schema: 4
- Location graph: 1
- Economy context: 1
- Market Forge 0.2.0 integration remains compatible


## 0.5.2 installation note

For the 0.5.2 hotfix, remove the existing `Data/modules/pf2e-city-forge` folder and replace it with the `pf2e-city-forge` folder from this archive.

Do not overlay only JavaScript files. The settlement editor depends on its matching Handlebars template and localization files.
