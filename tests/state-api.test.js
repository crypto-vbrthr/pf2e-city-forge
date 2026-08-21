import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const api = fs.readFileSync(path.join(root, "scripts", "api", "public-api.js"), "utf8");

test("public API advertises dynamic state and State Context capabilities", () => {
  for (const capability of [
    "dynamicState: true",
    "stateContext: true",
    "stateConditions: true",
    "factionState: true"
  ]) assert.ok(api.includes(capability));

  assert.ok(api.includes("state: Object.freeze"));
  assert.ok(api.includes("async getEffectiveDimensions(settlementId)"));
  assert.ok(api.includes("async listConditions(settlementId"));
  assert.ok(api.includes("async listFactionState(settlementId)"));
});
