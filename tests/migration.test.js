import test from "node:test";
import assert from "node:assert/strict";
import { MigrationRunner } from "../scripts/migrations/migration-runner.js";


test("schema 0-ish data migrates to schema 1", () => {
  const result = MigrationRunner.migrate({
    definition: { identity: { name: "Old Town", level: 5, type: "town" } }
  });
  assert.equal(result.schemaVersion, 1);
  assert.equal(result.definition.identity.name, "Old Town");
  assert.ok(result.definition.economy);
  assert.ok(result.state);
});

test("future schema is rejected", () => {
  assert.throws(() => MigrationRunner.migrate({ schemaVersion: 999 }), /newer than supported/);
});
