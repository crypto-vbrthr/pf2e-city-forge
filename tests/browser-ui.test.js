import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

test("settlement browser uses structured identity cards", () => {
  const template = fs.readFileSync(path.join(root, "templates", "settlement-browser.hbs"), "utf8");
  const css = fs.readFileSync(path.join(root, "styles", "city-forge.css"), "utf8");

  assert.ok(template.includes("cf-settlement-icon"));
  assert.ok(template.includes("cf-type-badge"));
  assert.ok(template.includes("cf-settlement-stats"));
  assert.equal(template.includes("cf-revision"), false);
  assert.ok(css.includes("align-items: flex-start"));
  assert.ok(css.includes("min-height: 100%"));
  assert.ok(css.includes("height: 100%"));
  assert.ok(css.includes("align-self: stretch"));
  assert.ok(css.includes("justify-content: center"));
  assert.ok(css.includes("cf-card-actions"));
});
