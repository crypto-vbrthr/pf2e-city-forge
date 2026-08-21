# City Forge Location Graph Contract v1

## Purpose

The Location Graph is a read-only derived representation of a settlement's spatial and NPC-link structure. Consumer modules should request the graph instead of reading City Forge Journal flags directly.

## Public call

```js
const graph = await game.modules
  .get("pf2e-city-forge")
  .api.locations.getGraph(settlementId);
```

## Shape

```js
{
  schema: "pf2e-city-forge/location-graph",
  version: 1,
  settlement: {
    id,
    uuid,
    name,
    revision
  },
  districts: [{
    id,
    name,
    type,
    traits,
    description,
    sceneUuid,
    journalUuid,
    notes,
    locationIds,
    npcLinkIds
  }],
  locations: [{
    id,
    name,
    type,
    districtId,
    traits,
    description,
    sceneUuid,
    journalUuid,
    notes,
    npcLinkIds
  }],
  npcLinks: [{
    id,
    actorUuid,
    role,
    importance,
    districtId,
    locationId,
    notes
  }]
}
```

## Ownership

City Forge owns the embedded district/location/NPC-link records.

Foundry owns linked Actors, Scenes, and JournalEntries. City Forge never copies Actor system data or Scene/Journal content into its settlement records.

## Consumer guidance

- Campaign Forge can reference district/location ids for event targets.
- Atmosphere Forge can use district/location type and traits as context.
- Encounter Forge can use NPC links and local place context.
- Other modules should persist City Forge ids/UUIDs, not copies of the graph.
- Consumers should react to `pf2eCityForge.settlementUpdated` and request a fresh graph when relevant changed paths affect districts, locations, or NPC links.
