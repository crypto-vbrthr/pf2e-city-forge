import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const editor = fs.readFileSync(path.join(root, "scripts", "ui", "settlement-editor.js"), "utf8");
const template = fs.readFileSync(path.join(root, "templates", "settlement-editor.hbs"), "utf8");

test("official and hidden authority Actor fields declare their paired name inputs", () => {
  assert.match(
    template,
    /name="publicAuthorityUuid"[^>]*data-cf-authority-name-field="publicAuthorityName"/
  );
  assert.match(
    template,
    /name="hiddenAuthorityUuid"[^>]*data-cf-authority-name-field="hiddenAuthorityName"/
  );
});

test("Actor drop on an authority UUID hydrates the paired name field", () => {
  assert.match(editor, /target\.matches\("\[data-cf-authority-name-field\]"\)/);
  assert.match(editor, /await this\._hydrateAuthorityField\(target, data\.uuid\)/);
  assert.match(editor, /const actor = await foundry\.utils\.fromUuid\(actorUuid\)/);
  assert.match(editor, /if \(actor\?\.name\) nameInput\.value = actor\.name/);
});

test("manual authority UUID change also refreshes the paired name when resolvable", () => {
  assert.match(editor, /const authorityActorUuid = event\.target\.closest\("\[data-cf-authority-name-field\]"\)/);
  assert.match(editor, /await this\._hydrateAuthorityField\(authorityActorUuid, authorityActorUuid\.value\)/);
});

test("authority hydration does not modify title/role fields", () => {
  const helper = editor.slice(editor.indexOf("async _hydrateAuthorityField"), editor.indexOf("_collectDistrictReferences"));
  assert.doesNotMatch(helper, /AuthorityTitle/);
  assert.doesNotMatch(helper, /titleInput/);
});
