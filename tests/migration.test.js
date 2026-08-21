import test from "node:test";
import assert from "node:assert/strict";
import { MigrationRunner } from "../scripts/migrations/migration-runner.js";

test("migration upgrades v1 settlements to schema v5 without losing core values", () => {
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
  assert.equal(migrated.schemaVersion, 5);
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

test("migration upgrades schema v3 settlements with embedded place arrays to v5", () => {
  const migrated = MigrationRunner.migrate({
    schemaVersion: 3,
    definition: {
      identity: { name: "Harbor Town", level: 5, type: "town" },
      districts: [{ id: "docks", name: "Docks", type: "docks" }],
      locations: [{ id: "warehouse", name: "Warehouse", districtId: "docks" }],
      npcs: [{ actorUuid: "Actor.harbor", role: "Harbormaster", locationId: "warehouse" }]
    }
  });
  assert.equal(migrated.schemaVersion, 5);
  assert.equal(migrated.definition.locations[0].districtId, "docks");
  assert.equal(migrated.definition.npcs[0].districtId, "docks");
});


test("migration upgrades schema v4 political placeholders to structured schema v5", () => {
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

  assert.equal(migrated.schemaVersion, 5);
  assert.equal(migrated.definition.governance.legitimacy, "unknown");
  assert.equal(migrated.definition.law.laws[0].name, "No theft");
  assert.equal(migrated.definition.law.punishments[0].name, "Fine");
  assert.equal(migrated.definition.security.type, "other");
  assert.deepEqual(migrated.definition.security.fortifications, ["wooden palisade"]);
  assert.equal(migrated.definition.factions[0].name, "Merchant Council");
});

