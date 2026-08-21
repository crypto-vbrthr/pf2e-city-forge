import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const script = fs.readFileSync(path.join(root, "scripts", "ui", "settlement-editor.js"), "utf8");
const template = fs.readFileSync(path.join(root, "templates", "settlement-editor.hbs"), "utf8");
const css = fs.readFileSync(path.join(root, "styles", "city-forge.css"), "utf8");

test("0.6.1 settlement editor uses the wider desktop size", () => {
  assert.ok(script.includes("position: { width: 1200, height: 880 }"));
});

test("navigation is split into structure and content rows", () => {
  assert.ok(script.includes('{ id: "structure", tabs: tabs.slice(0, 6) }'));
  assert.ok(script.includes('{ id: "content", tabs: tabs.slice(6) }'));
  assert.ok(template.includes("{{#each tabRows}}"));
  assert.ok(template.includes('class="cf-tab-row"'));
});

test("tab navigation wraps instead of scrolling horizontally", () => {
  assert.ok(css.includes(".cf-tab-row"));
  assert.ok(css.includes("flex-wrap: wrap"));
  assert.ok(css.includes("overflow: visible"));
  assert.equal(css.includes("overflow-x: auto"), false);
});

test("active multi-row tabs use a complete rounded selection", () => {
  assert.ok(css.includes("border-radius: 7px"));
  const activeRule = css.match(/\.cf-tab-button\.is-active\s*\{([^}]*)\}/s)?.[1] ?? "";
  assert.ok(activeRule.includes("border-color:"));
  assert.equal(activeRule.includes("border-bottom: 0"), false);
  assert.equal(activeRule.includes("top: 1px"), false);
});
