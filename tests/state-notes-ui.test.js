import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const template = fs.readFileSync(path.join(root, "templates", "settlement-editor.hbs"), "utf8");
const css = fs.readFileSync(path.join(root, "styles", "city-forge.css"), "utf8");

test("dynamic condition notes use a full-width block field", () => {
  const matches = template.match(/class="cf-block-label cf-state-notes-wide"[^>]*>\{\{localize "CITYFORGE.Fields.Notes"\}\}<textarea data-cf-state-condition-notes/g) ?? [];
  assert.equal(matches.length, 2);
});

test("general dynamic-state notes use a full-width block field", () => {
  assert.ok(template.includes(
    'class="cf-block-label cf-state-notes-wide">{{localize "CITYFORGE.State.Notes"}}<textarea name="stateNotes"'
  ));
});

test("state note fields explicitly occupy the available width", () => {
  assert.ok(css.includes(".cf-state-notes-wide"));
  assert.ok(css.includes(".cf-state-notes-wide textarea"));
  assert.ok(css.includes("box-sizing: border-box"));
});
