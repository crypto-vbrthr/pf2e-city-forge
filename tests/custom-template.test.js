import test from "node:test";
import assert from "node:assert/strict";

import { createDefaultSettlement } from "../scripts/schema/settlement-schema.js";
import { SettlementTemplateService } from "../scripts/services/settlement-template-service.js";

test("custom templates preserve reusable structure but strip campaign/world links and dynamic state", async () => {
  const settings = new Map([["customTemplates", []]]);
  const previousGame = globalThis.game;

  globalThis.game = {
    user: { isGM: true },
    i18n: {
      localize: key => key,
      format: (_key, data) => data.name
    },
    settings: {
      settings: new Map(),
      get: (_module, key) => settings.get(key),
      set: async (_module, key, value) => {
        settings.set(key, structuredClone(value));
        return value;
      }
    }
  };

  try {
    const settlement = createDefaultSettlement({
      definition: {
        identity: { name: "Template Source", type: "town", level: 6, image: "source.webp" },
        geography: { region: "Varisia", terrain: "coast", climate: "mediterranean" },
        population: { total: 2100 },
        districts: [{
          id: "old-district",
          name: "Harbor",
          type: "docks",
          sceneUuid: "Scene.harbor",
          journalUuid: "JournalEntry.harbor"
        }],
        locations: [{
          id: "old-location",
          name: "Pier",
          type: "other",
          districtId: "old-district",
          sceneUuid: "Scene.pier",
          journalUuid: "JournalEntry.pier"
        }],
        factions: [{
          id: "old-faction",
          name: "Guild",
          type: "guild",
          influence: "significant",
          districtId: "old-district",
          locationId: "old-location",
          journalUuid: "JournalEntry.guild"
        }]
      },
      state: {
        mood: "poor",
        conditions: [{ id: "crisis", enabled: true, type: "unrest", label: "Crisis" }]
      },
      links: {
        journalUuid: "JournalEntry.source",
        sceneUuids: ["Scene.source"]
      }
    });

    const saved = await SettlementTemplateService.saveFromSettlement(settlement, "Harbor Template");
    assert.equal(saved.kind, "custom");

    const clone = await SettlementTemplateService.instantiate(saved.id, {
      name: "New Harbor",
      type: "town",
      level: 6,
      population: 2200,
      climate: "mediterranean",
      terrain: "coast"
    });

    assert.equal(clone.definition.identity.name, "New Harbor");
    assert.equal(clone.definition.identity.image, "");
    assert.equal(clone.definition.districts[0].sceneUuid, null);
    assert.equal(clone.definition.locations[0].journalUuid, null);
    assert.equal(clone.definition.factions[0].journalUuid, null);
    assert.notEqual(clone.definition.districts[0].id, "old-district");
    assert.equal(clone.definition.locations[0].districtId, clone.definition.districts[0].id);
    assert.equal(clone.state.mood, "normal");
    assert.equal(clone.state.conditions.length, 0);
    assert.equal(clone.links.journalUuid, null);
  } finally {
    globalThis.game = previousGame;
  }
});
