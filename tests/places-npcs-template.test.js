import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const editorScript = fs.readFileSync(path.join(root, "scripts", "ui", "settlement-editor.js"), "utf8");
const template = fs.readFileSync(path.join(root, "templates", "settlement-editor.hbs"), "utf8");

test("0.6.0 editor uses the canonical installed template path", () => {
  assert.ok(editorScript.includes('templates/settlement-editor.hbs'));
  assert.equal(editorScript.includes('settlement-editor-v5.hbs'), false);
});

test("canonical editor template contains Places and NPC panels", () => {
  assert.ok(template.includes('data-cf-panel="places"'));
  assert.ok(template.includes('data-cf-panel="npcs"'));
  assert.ok(template.includes('data-cf-add-row="district"'));
  assert.ok(template.includes('data-cf-add-row="location"'));
  assert.ok(template.includes('data-cf-add-row="npc"'));
});

test("editor reports an incomplete installed template instead of silently showing empty tabs", () => {
  assert.ok(editorScript.includes('missingPanels'));
  assert.ok(editorScript.includes('CITYFORGE.Errors.StaleEditorTemplate'));
});
