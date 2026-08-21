import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultSettlement } from "../scripts/schema/settlement-schema.js";
import { IntegrationContextService } from "../scripts/services/integration-context-service.js";

function settlement() {
  return createDefaultSettlement({
    id: "settlement-1",
    revision: 9,
    definition: {
      identity: {
        name: "Ostwall",
        level: 4,
        type: "village",
        traits: ["logging"]
      },
      geography: {
        region: "Varisia",
        terrain: "forest",
        climate: "temperate",
        notes: "Foothills"
      },
      districts: [{
        id: "market",
        name: "Market District",
        type: "market",
        sceneUuid: "Scene.market"
      }],
      locations: [{
        id: "inn",
        name: "The Stag",
        type: "inn",
        districtId: "market",
        sceneUuid: "Scene.inn",
        traits: ["busy"]
      }],
      npcs: [{
        id: "reeve",
        actorUuid: "Actor.reeve",
        role: "Reeve",
        districtId: "market",
        locationId: "inn"
      }],
      factions: [{
        id: "elders",
        name: "Council of Elders",
        type: "civic",
        influence: "significant",
        visibility: "public",
        governmentStance: "supportive"
      }],
      law: {
        laws: [{ id: "curfew", name: "Curfew", category: "civic", status: "enforced" }]
      },
      threats: [{ id: "wolves", name: "Wolf Packs" }]
    },
    state: {
      mood: "poor",
      conditions: [{
        id: "festival",
        enabled: true,
        type: "festival",
        label: "Harvest Festival",
        effects: { mood: 2 }
      }],
      factionModifiers: [{
        id: "elders-shift",
        factionId: "elders",
        influenceShift: 1,
        stanceOverride: "neutral"
      }],
      activeThreats: ["wolves"]
    },
    links: {
      journalUuid: "JournalEntry.city",
      sceneUuids: ["Scene.overview"]
    }
  });
}

test("Weather Context exposes only City-owned geography/place hints", () => {
  const context = IntegrationContextService.getWeatherContext(settlement(), {
    locationId: "inn"
  });

  assert.equal(context.schema, "pf2e-city-forge/weather-context");
  assert.equal(context.settlement.name, "Ostwall");
  assert.equal(context.geography.climate, "temperate");
  assert.equal(context.scope.location.id, "inn");
  assert.equal(context.scope.district.id, "market");
  assert.deepEqual(context.ownership.weatherForge, [
    "current-weather", "forecast", "weather-history", "weather-effects"
  ]);
  assert.equal(Object.hasOwn(context, "currentWeather"), false);
});

test("Atmosphere Context combines place, effective state and civic context", () => {
  const context = IntegrationContextService.getAtmosphereContext(settlement(), {
    districtId: "market"
  });

  assert.equal(context.schema, "pf2e-city-forge/atmosphere-context");
  assert.equal(context.scope.district.name, "Market District");
  assert.equal(context.state.dimensions.mood.value, "good");
  assert.equal(context.state.activeThreats[0].id, "wolves");
  assert.equal(context.civic.factions[0].effectiveInfluence, "major");
  assert.equal(context.civic.factions[0].effectiveStance, "neutral");
});

test("Campaign Context exposes stable target ids and the state-patch contract", () => {
  const context = IntegrationContextService.getCampaignContext(settlement());

  assert.equal(context.schema, "pf2e-city-forge/campaign-context");
  assert.equal(context.targets.districts[0].id, "market");
  assert.equal(context.targets.locations[0].id, "inn");
  assert.equal(context.targets.npcLinks[0].id, "reeve");
  assert.equal(context.targets.factions[0].id, "elders");
  assert.equal(context.targets.laws[0].id, "curfew");
  assert.equal(context.targets.threats[0].active, true);
  assert.equal(context.mutation.version, 1);
  assert.ok(context.mutation.api.includes("api.state.applyPatch"));
});

test("scene resolution prefers location over district over settlement links", () => {
  const city = settlement();
  city.definition.districts[0].sceneUuid = "Scene.shared";
  city.definition.locations[0].sceneUuid = "Scene.shared";
  city.links.sceneUuids = ["Scene.shared"];

  const matches = IntegrationContextService.resolveScene([city], "Scene.shared");
  assert.deepEqual(matches.map((entry) => entry.scope), [
    "location", "district", "settlement"
  ]);
  assert.equal(IntegrationContextService.bestSceneMatch([city], "Scene.shared").scope, "location");
});

test("optional integration status reports activity without claiming compatibility", () => {
  const previousGame = globalThis.game;
  globalThis.game = {
    modules: new Map([
      ["campaign-forge", { active: true, api: { version: 1 } }],
      ["pf2e-weather-forge", { active: false }],
      ["pf2e-atmosphere-forge", { active: true }]
    ])
  };

  try {
    const status = IntegrationContextService.getStatus();
    assert.equal(status.campaign.active, true);
    assert.equal(status.campaign.apiExposed, true);
    assert.equal(status.weather.installed, true);
    assert.equal(status.weather.active, false);
    assert.equal(status.atmosphere.active, true);
    assert.equal(status.atmosphere.apiExposed, false);
    assert.equal(Object.hasOwn(status.campaign, "compatible"), false);
  } finally {
    globalThis.game = previousGame;
  }
});
