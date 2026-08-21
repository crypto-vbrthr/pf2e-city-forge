import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const api = fs.readFileSync(path.join(root, "scripts", "api", "public-api.js"), "utf8");

test("public API advertises district, location, and NPC-link capabilities", () => {
  assert.ok(api.includes("districts: true"));
  assert.ok(api.includes("locations: true"));
  assert.ok(api.includes("npcLinks: true"));
  assert.ok(api.includes("async getGraph(settlementId)"));
  assert.ok(api.includes("async listDistricts(settlementId)"));
  assert.ok(api.includes("async listLocations(settlementId"));
  assert.ok(api.includes("async listNpcLinks(settlementId"));
});
