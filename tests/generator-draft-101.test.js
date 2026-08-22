import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const app = fs.readFileSync(path.join(root, "scripts", "ui", "settlement-generator.js"), "utf8");

test("generator synchronizes name and region on input so rerenders cannot discard in-progress text", () => {
  assert.match(app, /const liveInputs = \[/);
  assert.match(app, /"\[name='name'\]"/);
  assert.match(app, /"\[name='region'\]"/);
  assert.match(app, /input\?\.addEventListener\("input", \(\) => this\.#captureForm\(\)/);
  assert.match(app, /input\?\.addEventListener\("change", \(\) => this\.#captureForm\(\)/);
});

test("all generator actions still capture the current DOM before preview, reroll, or create", () => {
  const captures = app.match(/this\.#captureForm\(\);/g) ?? [];
  assert.ok(captures.length >= 4);
  assert.match(app, /static async _onPreview/);
  assert.match(app, /static async _onReroll/);
  assert.match(app, /static async _onCreate/);
});
