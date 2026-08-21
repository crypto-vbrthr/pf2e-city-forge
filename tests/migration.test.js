import test from "node:test";
import assert from "node:assert/strict";
import { MigrationRunner } from "../scripts/migrations/migration-runner.js";

test("migration upgrades v1 settlements to schema v3 without losing core values", () => {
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
  assert.equal(migrated.schemaVersion, 3);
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
