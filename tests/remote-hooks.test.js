import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const main = fs.readFileSync(path.join(root, "scripts", "main.js"), "utf8");

test("City Forge relays settlement document changes to remote consumers", () => {
  assert.ok(main.includes('Hooks.on("createJournalEntry"'));
  assert.ok(main.includes('Hooks.on("updateJournalEntry"'));
  assert.ok(main.includes('Hooks.on("deleteJournalEntry"'));
  assert.ok(main.includes('remote: true'));
  assert.ok(main.includes('if (userId && userId === game.user?.id) return'));
});
