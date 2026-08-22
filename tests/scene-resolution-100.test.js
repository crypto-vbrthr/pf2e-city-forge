import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultSettlement } from "../scripts/schema/settlement-schema.js";
import { IntegrationContextService } from "../scripts/services/integration-context-service.js";

function settlement(id, name) {
  return createDefaultSettlement({
    id,
    definition: {
      identity: { name, type: "town", level: 5 },
      locations: [{
        id: `${id}-location`,
        name: "Shared Scene Location",
        type: "other",
        sceneUuid: "Scene.shared"
      }]
    }
  });
}

test("detailed Scene resolution reports equally-specific ambiguity without changing best-match ordering", () => {
  const result = IntegrationContextService.getSceneResolution([
    settlement("alpha", "Alpha"),
    settlement("beta", "Beta")
  ], "Scene.shared");

  assert.equal(result.schema, "pf2e-city-forge/scene-resolution");
  assert.equal(result.version, 1);
  assert.equal(result.matches.length, 2);
  assert.equal(result.best.settlement.name, "Alpha");
  assert.equal(result.ambiguous, true);
  assert.equal(result.equallySpecific.length, 2);
  assert.ok(Object.isFrozen(result));
});

test("unmatched Scene resolution is explicit and non-ambiguous", () => {
  const result = IntegrationContextService.getSceneResolution([
    settlement("alpha", "Alpha")
  ], "Scene.missing");

  assert.deepEqual(result.matches, []);
  assert.equal(result.best, null);
  assert.equal(result.ambiguous, false);
  assert.deepEqual(result.equallySpecific, []);
});
