import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const constants = fs.readFileSync(path.join(root, "scripts", "constants.js"), "utf8");
const repository = fs.readFileSync(path.join(root, "scripts", "repository", "settlement-repository.js"), "utf8");

test("export format v1 is explicit and future import versions fail closed", () => {
  assert.match(constants, /EXPORT_FORMAT_VERSION = 1/);
  assert.match(repository, /formatVersion: EXPORT_FORMAT_VERSION/);
  assert.match(repository, /formatVersion > EXPORT_FORMAT_VERSION/);
  assert.match(repository, /UnsupportedImportVersion/);
});
