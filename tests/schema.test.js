import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultSettlement } from "../scripts/schema/settlement-schema.js";
import { normalizeSettlement, validateSettlement } from "../scripts/schema/normalizer.js";

test("default settlement uses schema v7 and separates definition/state/links", () => {
  const settlement = createDefaultSettlement();
  assert.equal(settlement.schemaVersion, 7);
  assert.ok(settlement.definition);
  assert.ok(settlement.state);
  assert.ok(settlement.links);
  assert.equal(settlement.definition.economy.baseLevel.mode, "settlement");
  assert.deepEqual(settlement.definition.governance.publicAuthority, { name: "", title: "", uuid: null });
});

test("normalizer clamps level and normalizes CSV-compatible arrays", () => {
  const settlement = normalizeSettlement({
    definition: {
      identity: { name: "Ostwall", level: 99, type: "village", traits: "trade, logging, trade" },
      population: { languages: "Common, Dwarven" }
    }
  });
  assert.equal(settlement.definition.identity.level, 25);
  assert.deepEqual(settlement.definition.identity.traits, ["trade", "logging"]);
  assert.deepEqual(settlement.definition.population.languages, ["Common", "Dwarven"]);
});

test("market rule selectors and effects normalize canonically", () => {
  const settlement = normalizeSettlement({
    definition: {
      economy: {
        categoryRules: [{
          id: "weapons",
          selector: {
            itemTypes: "weapon, weapon",
            traitsAny: ["dwarf", "firearm"],
            rarities: ["uncommon", "bogus"]
          },
          effect: { type: "levelModifier", value: "4" }
        }],
        accessRules: [{
          selector: { sourceKinds: ["spell", "bogus"], traditions: "arcane, occult" },
          grant: "available"
        }]
      }
    }
  });
  const rule = settlement.definition.economy.categoryRules[0];
  assert.deepEqual(rule.selector.itemTypes, ["weapon"]);
  assert.deepEqual(rule.selector.traitsAny, ["dwarf", "firearm"]);
  assert.deepEqual(rule.selector.rarities, ["uncommon"]);
  assert.equal(rule.effect.value, 4);
  assert.deepEqual(settlement.definition.economy.accessRules[0].selector.sourceKinds, ["spell"]);
});

test("feature parameters normalize without storing localized preset prose", () => {
  const settlement = normalizeSettlement({
    definition: {
      features: [{
        id: "academy",
        type: "magical-academy",
        parameters: {
          itemTypes: "weapon, armor",
          traditions: "arcane, occult",
          grantUncommonAccess: true
        }
      }]
    }
  });
  const feature = settlement.definition.features[0];
  assert.equal(feature.type, "magical-academy");
  assert.deepEqual(feature.parameters.itemTypes, ["weapon", "armor"]);
  assert.deepEqual(feature.parameters.traditions, ["arcane", "occult"]);
  assert.equal(feature.parameters.grantUncommonAccess, true);
  assert.equal(feature.name, "");
});

test("full editor demographics preserve structured ancestry and religion fields", () => {
  const settlement = normalizeSettlement({
    definition: {
      population: {
        ancestries: [{ name: "Human", percentage: 72 }, { name: "Dwarf", percentage: "18" }],
        religions: [{ name: "Erastil", status: "prominent" }, "Abadar"]
      }
    }
  });
  assert.equal(settlement.definition.population.ancestries[0].percentage, 72);
  assert.equal(settlement.definition.population.ancestries[1].percentage, 18);
  assert.equal(settlement.definition.population.religions[0].status, "prominent");
  assert.equal(settlement.definition.population.religions[1].status, "common");
});

test("full editor geography and authority values normalize safely", () => {
  const settlement = normalizeSettlement({
    definition: {
      geography: { region: " Varisia ", terrain: "Coast", climate: "Temperate" },
      governance: { publicAuthority: "Mayor", hiddenAuthority: { name: "Guild", title: "Council" } }
    }
  });
  assert.equal(settlement.definition.geography.region, "Varisia");
  assert.equal(settlement.definition.geography.climate, "temperate");
  assert.equal(settlement.definition.governance.publicAuthority.name, "Mayor");
  assert.equal(settlement.definition.governance.hiddenAuthority.title, "Council");
});


test("ancestry percentages preserve fractional values", () => {
  const settlement = normalizeSettlement({
    definition: {
      population: {
        ancestries: [
          { name: "Human", percentage: "62.5" },
          { name: "Elf", percentage: 37.5 }
        ]
      }
    }
  });
  assert.equal(settlement.definition.population.ancestries[0].percentage, 62.5);
  assert.equal(settlement.definition.population.ancestries[1].percentage, 37.5);
});




test("legacy NaN ancestry percentages normalize to null", () => {
  const settlement = normalizeSettlement({
    definition: {
      population: {
        ancestries: [
          { name: "Menschen", percentage: NaN },
          { name: "Elfen", percentage: "NaN" }
        ]
      }
    }
  });

  assert.equal(settlement.definition.population.ancestries[0].percentage, null);
  assert.equal(settlement.definition.population.ancestries[1].percentage, null);
});

test("ancestry percentages accept German decimal comma input", () => {
  const settlement = normalizeSettlement({
    definition: {
      population: {
        ancestries: [
          { name: "Menschen", percentage: "62,5" },
          { name: "Elfen", percentage: "37.5" }
        ]
      }
    }
  });

  assert.equal(settlement.definition.population.ancestries[0].percentage, 62.5);
  assert.equal(settlement.definition.population.ancestries[1].percentage, 37.5);
});

test("normalizer repairs 0.3.1 JSON-array ancestry rows", () => {
  const settlement = normalizeSettlement({
    definition: {
      population: {
        ancestries: [{
          id: '["human","elf","orc"]',
          name: '["Menschen","Elfen","Orks"]',
          percentage: '["50","30","20"]'
        }]
      }
    }
  });

  assert.equal(settlement.definition.population.ancestries.length, 3);
  assert.deepEqual(
    settlement.definition.population.ancestries.map((entry) => entry.name),
    ["Menschen", "Elfen", "Orks"]
  );
  assert.deepEqual(
    settlement.definition.population.ancestries.map((entry) => entry.percentage),
    [50, 30, 20]
  );
});


test("districts and locations normalize as embedded structured records", () => {
  const settlement = normalizeSettlement({
    definition: {
      districts: [{ id: "old-town", name: " Old Town ", type: "commercial", traits: "busy, old" }],
      locations: [{
        id: "red-lion",
        name: " Red Lion ",
        type: "tavern",
        districtId: "old-town",
        traits: ["social"],
        sceneUuid: "Scene.abc",
        journalUuid: "JournalEntry.def"
      }]
    }
  });

  assert.equal(settlement.definition.districts[0].name, "Old Town");
  assert.deepEqual(settlement.definition.districts[0].traits, ["busy", "old"]);
  assert.equal(settlement.definition.locations[0].districtId, "old-town");
  assert.equal(settlement.definition.locations[0].sceneUuid, "Scene.abc");
});

test("invalid district references are cleared and NPC location assignment keeps graph consistency", () => {
  const settlement = normalizeSettlement({
    definition: {
      districts: [{ id: "harbor", name: "Harbor", type: "docks" }],
      locations: [
        { id: "inn", name: "Dockside Inn", districtId: "harbor" },
        { id: "orphan", name: "Outside", districtId: "missing" }
      ],
      npcs: [
        { actorUuid: "Actor.one", districtId: "missing", locationId: "inn", role: "Innkeeper" },
        { actorUuid: "Actor.two", districtId: "missing", locationId: "missing", role: "Traveler" }
      ]
    }
  });

  assert.equal(settlement.definition.locations[1].districtId, null);
  assert.equal(settlement.definition.npcs[0].districtId, "harbor");
  assert.equal(settlement.definition.npcs[0].locationId, "inn");
  assert.equal(settlement.definition.npcs[1].districtId, null);
  assert.equal(settlement.definition.npcs[1].locationId, null);
});

test("NPC links store only Foundry Actor reference and local settlement metadata", () => {
  const settlement = normalizeSettlement({
    definition: {
      npcs: [{
        id: "npc-one",
        actorUuid: "Actor.abc",
        role: "Mayor",
        importance: "leader",
        notes: "Public authority",
        hp: 999,
        ac: 99
      }]
    }
  });
  const link = settlement.definition.npcs[0];
  assert.equal(link.actorUuid, "Actor.abc");
  assert.equal(link.role, "Mayor");
  assert.equal(link.importance, "leader");
  assert.equal(Object.prototype.hasOwnProperty.call(link, "hp"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(link, "ac"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(link, "system"), false);
});

test("validation warns but does not reject unusual settlement level", () => {
  const result = validateSettlement({
    definition: { identity: { name: "Odd Village", type: "village", level: 7 } }
  });
  assert.equal(result.valid, true);
  assert.equal(result.warnings[0].code, "unusual-level-for-type");
});

test("validation warns if ancestry percentages exceed 100", () => {
  const result = validateSettlement({
    definition: {
      identity: { name: "Crowded", type: "town", level: 5 },
      population: { ancestries: [{ name: "Human", percentage: 70 }, { name: "Elf", percentage: 40 }] }
    }
  });
  assert.equal(result.valid, true);
  assert.ok(result.warnings.some((warning) => warning.code === "ancestry-percent-over-100"));
});

test("validation warns for incomplete rule-bearing feature presets", () => {
  const result = validateSettlement({
    definition: {
      identity: { name: "Feature Town", type: "town", level: 5 },
      features: [
        { type: "artisan-city" },
        { type: "magical-academy" }
      ]
    }
  });
  assert.ok(result.warnings.some((warning) => warning.code === "artisan-city-missing-category"));
  assert.ok(result.warnings.some((warning) => warning.code === "magical-academy-missing-tradition"));
});

test("validation requires a name", () => {
  const result = validateSettlement({});
  assert.equal(result.valid, false);
  assert.equal(result.errors[0].code, "name-required");
});
