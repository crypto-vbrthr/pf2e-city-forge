import test from "node:test";
import assert from "node:assert/strict";
import { MigrationRunner } from "../scripts/migrations/migration-runner.js";


test("migration upgrades v1 settlements to schema v2 without losing core values", () => {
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
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.id, "legacy");
  assert.equal(migrated.revision, 4);
  assert.equal(migrated.definition.identity.name, "Legacy Town");
  assert.equal(migrated.definition.population.religions[0].status, "common");
  assert.deepEqual(migrated.definition.governance.publicAuthority, { name: "", title: "", uuid: null });
});

test("migration rejects future schemas", () => {
  assert.throws(() => MigrationRunner.migrate({ schemaVersion: 999 }), /newer than supported schema/);
});
