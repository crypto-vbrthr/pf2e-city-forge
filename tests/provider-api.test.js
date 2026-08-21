import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const api = fs.readFileSync(path.join(root, "scripts", "api", "public-api.js"), "utf8");

test("public API advertises and exposes live market sources", () => {
  assert.ok(api.includes("marketProvider: true"));
  assert.ok(api.includes("marketSources: true"));
  assert.ok(api.includes("async getSources()"));
  assert.ok(api.includes("async getSource(sourceId)"));
  assert.ok(api.includes("async getContextForSource(sourceId)"));
});
