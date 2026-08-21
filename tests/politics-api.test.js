import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const api = fs.readFileSync(path.join(root, "scripts", "api", "public-api.js"), "utf8");

test("public API advertises political capabilities and Politics Context methods", () => {
  for (const capability of ["government: true", "law: true", "security: true", "factions: true", "politicsContext: true"]) {
    assert.ok(api.includes(capability));
  }
  assert.ok(api.includes("politics: Object.freeze"));
  assert.ok(api.includes("async getContext(settlementId)"));
  assert.ok(api.includes("async listFactions(settlementId)"));
  assert.ok(api.includes("async listLaws(settlementId)"));
});
