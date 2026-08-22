import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const api = fs.readFileSync(path.join(root, "scripts", "api", "public-api.js"), "utf8");
const main = fs.readFileSync(path.join(root, "scripts", "main.js"), "utf8");
const editor = fs.readFileSync(path.join(root, "scripts", "ui", "settlement-editor.js"), "utf8");
const template = fs.readFileSync(path.join(root, "templates", "settlement-editor.hbs"), "utf8");

test("public API exposes optional integration and state-patch capabilities", () => {
  for (const token of [
    "integrationContext: true",
    "sceneResolution: true",
    "campaignIntegration: true",
    "weatherIntegration: true",
    "atmosphereIntegration: true",
    "statePatch: true"
  ]) assert.ok(api.includes(token));

  assert.ok(api.includes("integrations: Object.freeze"));
  assert.ok(api.includes("async resolveScene(sceneUuid)"));
  assert.ok(api.includes("async getContextForScene(sceneUuid, consumer"));
  assert.ok(api.includes("async applyPatch(settlementId, patch"));
  assert.ok(api.includes("async applyStatePatch(settlementId, patch"));
});

test("City Forge announces the optional integration surface through the canonical stable hook registry", () => {
  assert.ok(main.includes("Hooks.callAll(PUBLIC_HOOKS.integrationReady"));
});

test("overview exposes compact active/inactive integration status without adding another tab", () => {
  assert.ok(editor.includes("IntegrationContextService.getStatus()"));
  assert.ok(template.includes("CITYFORGE.Integrations.Title"));
  assert.ok(template.includes("cf-integration-chip"));
  assert.equal(template.includes('data-cf-panel="integrations"'), false);
});
