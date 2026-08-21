import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const main = fs.readFileSync(path.join(root, "scripts", "main.js"), "utf8");
const debug = fs.readFileSync(path.join(root, "scripts", "utils", "debug.js"), "utf8");

test("debug logging is opt-in and uses a stable console prefix", () => {
  assert.ok(main.includes('game.settings.register(MODULE_ID, "debugLogging"'));
  assert.ok(main.includes("default: false"));
  assert.ok(debug.includes("[CityForge:AncestryDebug]"));
});
