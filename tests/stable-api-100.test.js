import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const constants = fs.readFileSync(path.join(root, "scripts", "constants.js"), "utf8");
const api = fs.readFileSync(path.join(root, "scripts", "api", "public-api.js"), "utf8");
const docs = fs.readFileSync(path.join(root, "STABLE-API-CONTRACT.md"), "utf8");

test("1.0.0 declares API v1 stable and publishes a contract registry", () => {
  assert.match(constants, /API_STABILITY = "stable"/);
  assert.match(constants, /CONTRACT_VERSIONS/);
  assert.match(api, /stability: API_STABILITY/);
  assert.match(api, /contracts: CONTRACT_VERSIONS/);
  assert.match(api, /stablePublicApi: true/);
  assert.match(api, /supports\(capability\)/);
});

test("stable public hooks are centralized and exposed", () => {
  for (const hook of [
    "pf2eCityForge.ready",
    "pf2eCityForge.integrationReady",
    "pf2eCityForge.settlementCreated",
    "pf2eCityForge.settlementUpdated",
    "pf2eCityForge.settlementDeleted",
    "pf2eCityForge.statePatched",
    "pf2eCityForge.templateChanged"
  ]) assert.ok(constants.includes(hook), hook);
  assert.match(api, /hooks: PUBLIC_HOOKS/);
});

test("stable API documentation freezes v1 meanings for the 1.x line", () => {
  assert.match(docs, /Public API v1 \*\*stable\*\*/);
  assert.match(docs, /breaking change requires a new public API version/i);
  assert.match(docs, /Consumers should ignore unknown fields/i);
});
