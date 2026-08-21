import test from "node:test";
import assert from "node:assert/strict";
import { MigrationRunner } from "../scripts/migrations/migration-runner.js";

test("migration upgrades v1 settlements to schema v7 without losing core values", () => {
  const migrated = MigrationRunner.migrate({
    schemaVersion: 1,
    id: "legacy",
    revision: 4,
    definition: {
      identity: { name: "Legacy Town", level: 5, type: "town" },
      population: { religions: ["Abadar"] },
      governance: { publicAuthority: null }
    }
  });
  assert.equal(migrated.schemaVersion, 7);
  assert.equal(migrated.id, "legacy");
  assert.equal(migrated.revision, 4);
  assert.equal(migrated.definition.identity.name, "Legacy Town");
  assert.equal(migrated.definition.population.religions[0].status, "common");
  assert.deepEqual(migrated.definition.governance.publicAuthority, { name: "", title: "", uuid: null });
});

test("migration upgrades v2 raw economy rules into canonical v3 selectors", () => {
  const migrated = MigrationRunner.migrate({
    schemaVersion: 2,
    definition: {
      identity: { name: "Rule Town", level: 4, type: "village" },
      economy: {
        categoryRules: [{
          id: "alchemy",
          label: "Alchemy",
          selector: { categories: "consumable, equipment" },
          effect: { type: "levelModifier", value: "2" }
        }]
      }
    }
  });
  const rule = migrated.definition.economy.categoryRules[0];
  assert.deepEqual(rule.selector.categories, ["consumable", "equipment"]);
  assert.equal(rule.effect.value, 2);
});

test("migration rejects future schemas", () => {
  assert.throws(() => MigrationRunner.migrate({ schemaVersion: 999 }), /newer than supported schema/);
});

test("migration upgrades schema v3 settlements with embedded place arrays to v6", () => {
  const migrated = MigrationRunner.migrate({
    schemaVersion: 3,
    definition: {
      identity: { name: "Harbor Town", level: 5, type: "town" },
      districts: [{ id: "docks", name: "Docks", type: "docks" }],
      locations: [{ id: "warehouse", name: "Warehouse", districtId: "docks" }],
      npcs: [{ actorUuid: "Actor.harbor", role: "Harbormaster", locationId: "warehouse" }]
    }
  });
  assert.equal(migrated.schemaVersion, 7);
  assert.equal(migrated.definition.locations[0].districtId, "docks");
  assert.equal(migrated.definition.npcs[0].districtId, "docks");
});


test("migration upgrades schema v4 political placeholders to structured schema v7", () => {
  const migrated = MigrationRunner.migrate({
    schemaVersion: 4,
    definition: {
      identity: { name: "Old Borough", level: 3, type: "village" },
      governance: {
        form: "Mayor",
        publicAuthority: { name: "Mira", title: "Mayor" }
      },
      law: {
        complexity: "simple",
        laws: ["No theft"],
        punishments: ["Fine"]
      },
      security: {
        type: "",
        watchSize: 6,
        militiaSize: 20,
        readiness: "normal",
        fortifications: ["wooden palisade"]
      },
      factions: ["Merchant Council"]
    }
  });

  assert.equal(migrated.schemaVersion, 7);
  assert.equal(migrated.definition.governance.legitimacy, "unknown");
  assert.equal(migrated.definition.law.laws[0].name, "No theft");
  assert.equal(migrated.definition.law.punishments[0].name, "Fine");
  assert.equal(migrated.definition.security.type, "other");
  assert.deepEqual(migrated.definition.security.fortifications, ["wooden palisade"]);
  assert.equal(migrated.definition.factions[0].name, "Merchant Council");
});



test("migration upgrades schema v5 state values to schema v7 without changing the old baseline", () => {
  const migrated = MigrationRunner.migrate({
    schemaVersion: 5,
    definition: {
      identity: { name: "Old State", level: 4, type: "village" }
    },
    state: {
      prosperity: "good",
      supply: "poor",
      security: "normal",
      order: "poor",
      mood: "good",
      health: "normal",
      modifiers: [],
      activeThreats: [],
      notes: "Existing state"
    }
  });

  assert.equal(migrated.schemaVersion, 7);
  assert.equal(migrated.state.prosperity, "good");
  assert.equal(migrated.state.supply, "poor");
  assert.equal(migrated.state.order, "poor");
  assert.deepEqual(migrated.state.conditions, []);
  assert.deepEqual(migrated.state.accessModifiers, []);
  assert.deepEqual(migrated.state.factionModifiers, []);
  assert.equal(migrated.state.notes, "Existing state");
});


test("migration upgrades v6 free-text climate to v7 canonical climate id", () => {
  const migrated = MigrationRunner.migrate({
    schemaVersion: 6,
    definition: {
      identity: { name: "Coasttown", level: 4, type: "village" },
      geography: { region: "Varisia", terrain: "Küste", climate: "Maritim" }
    }
  });

  assert.equal(migrated.schemaVersion, 7);
  assert.equal(migrated.definition.geography.climate, "coastal");
  assert.equal(migrated.definition.geography.climateLegacy, "");
});

test("migration preserves an unknown v6 climate string as legacy data", () => {
  const migrated = MigrationRunner.migrate({
    schemaVersion: 6,
    definition: {
      identity: { name: "Oddtown", level: 4, type: "village" },
      geography: { climate: "Traumnebel" }
    }
  });

  assert.equal(migrated.schemaVersion, 7);
  assert.equal(migrated.definition.geography.climate, "");
  assert.equal(migrated.definition.geography.climateLegacy, "Traumnebel");
});
