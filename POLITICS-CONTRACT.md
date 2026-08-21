# City Forge Politics Context Contract v1

## Purpose

City Forge 0.6.0 adds structured settlement politics without turning the module into a kingdom-management simulator.

The persistent settlement definition owns:

- government and public authority
- optional hidden / actual authority
- legal complexity and documentation
- individual laws and reusable punishments
- law-enforcement and defensive capacity
- organizations and factions
- links from those records to City Forge districts, locations, and NPC links

Temporary political crises, changing faction power, unrest, siege status, and similar campaign-state changes remain reserved for the dynamic settlement-state layer.

## Public API

```js
const city = game.modules.get("pf2e-city-forge")?.api;

const context = await city.politics.getContext(settlementId);
const factions = await city.politics.listFactions(settlementId);
const faction = await city.politics.getFaction(settlementId, factionId);
const laws = await city.politics.listLaws(settlementId);
const law = await city.politics.getLaw(settlementId, lawId);
```

## Politics Context shape

```js
{
  schema: "pf2e-city-forge/politics-context",
  version: 1,
  settlement: {
    id,
    uuid,
    name,
    revision
  },
  governance: {
    form,
    legitimacy,
    bureaucracy,
    succession,
    publicAuthority: { name, title, uuid },
    hiddenAuthority: { name, title, uuid },
    corruption: { level, notes },
    description
  },
  law: {
    complexity,
    documentation,
    notes,
    laws: [{
      id,
      name,
      category,
      status,
      districtId,
      districtName,
      punishmentId,
      punishmentName,
      description,
      notes
    }],
    punishments: [{
      id,
      name,
      severity,
      description
    }]
  },
  security: {
    type,
    watchSize,
    militiaSize,
    readiness,
    competence,
    commanderNpcId,
    commanderNpc,
    headquartersLocationId,
    headquartersLocation,
    fortifications,
    notes
  },
  factions: [{
    id,
    name,
    type,
    influence,
    visibility,
    governmentStance,
    leaderNpcId,
    leaderNpc,
    districtId,
    districtName,
    locationId,
    locationName,
    journalUuid,
    goals,
    methods,
    resources,
    territory,
    notes
  }]
}
```

The context is derived and deeply frozen. Consumers must not write City Forge flags directly.

## Pathfinder framing

The GM Core settlement guidance treats government, legal codes, enforcement, and influential organizations as distinct parts of a settlement.

City Forge follows that separation:

- official authority and actual hidden power are separate fields;
- law complexity is separate from how well laws are documented or known;
- enforcement can range from community self-policing through volunteer or professional watches to other systems;
- organizations, churches, and specialized factions exist independently of the official government and can conflict with it or with each other.

City Forge does not invent automatic mechanical bonuses for these descriptive structures.

## Reference ownership

City Forge politics may reference:

- Foundry Actors for public / hidden authorities
- City Forge NPC-link ids for faction leaders and security commanders
- City Forge district and location ids for jurisdiction or headquarters
- Foundry JournalEntry UUIDs for faction lore

Actor statistics, Journal content, Scene data, and NPC sheets remain owned by Foundry / PF2e.

## Future consumers

- Campaign Forge can target factions, laws, government transitions, or security changes.
- Encounter Forge can derive guard/watch context and local enforcement.
- Atmosphere Forge can use legal strictness, corruption, or faction control as narrative context.
- Dynamic Settlement State can later overlay temporary unrest, martial law, damaged defenses, faction influence shifts, or coups without rewriting the underlying definition.
