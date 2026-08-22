import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultSettlement } from "../scripts/schema/settlement-schema.js";
import { SettlementService } from "../scripts/services/settlement-service.js";
import { StatePatchService } from "../scripts/services/state-patch-service.js";

function base() {
  return createDefaultSettlement({
    id: "revision-city",
    revision: 7,
    definition: { identity: { name: "Revision City", type: "town", level: 5 } }
  });
}

test("State Patch expectedRevision fails closed on stale caller state", async () => {
  const originalGet = SettlementService.get;
  SettlementService.get = async () => ({ settlement: base() });

  try {
    await assert.rejects(
      () => StatePatchService.apply("revision-city", {
        dimensions: { mood: "poor" }
      }, {
        expectedRevision: 6
      }),
      error => {
        assert.equal(error.code, "CITY_FORGE_REVISION_CONFLICT");
        assert.equal(error.expectedRevision, 6);
        assert.equal(error.actualRevision, 7);
        return true;
      }
    );
  } finally {
    SettlementService.get = originalGet;
  }
});

test("a no-op State Patch does not persist, increment revision, or emit statePatched", async () => {
  const originalGet = SettlementService.get;
  const originalUpdate = SettlementService.update;
  const settlement = base();
  let updates = 0;
  let hookCalls = 0;
  const previousHooks = globalThis.Hooks;

  SettlementService.get = async () => ({ settlement });
  SettlementService.update = async () => {
    updates += 1;
    throw new Error("no-op must not update");
  };
  globalThis.Hooks = {
    callAll() {
      hookCalls += 1;
    }
  };

  try {
    const result = await StatePatchService.apply("revision-city", {
      dimensions: { mood: "normal" }
    });

    assert.equal(result.noop, true);
    assert.equal(result.revision, 7);
    assert.deepEqual(result.changedPaths, []);
    assert.equal(updates, 0);
    assert.equal(hookCalls, 0);
  } finally {
    SettlementService.get = originalGet;
    SettlementService.update = originalUpdate;
    globalThis.Hooks = previousHooks;
  }
});

test("persisted State Patch writes with the revision it actually read", async () => {
  const originalGet = SettlementService.get;
  const originalUpdate = SettlementService.update;
  const settlement = base();
  let options = null;

  SettlementService.get = async () => ({ settlement });
  SettlementService.update = async (_id, next, receivedOptions) => {
    options = receivedOptions;
    const updated = structuredClone(next);
    updated.revision = 8;
    return { settlement: updated };
  };

  try {
    const result = await StatePatchService.apply("revision-city", {
      dimensions: { mood: "poor" }
    });

    assert.deepEqual(options, { expectedRevision: 7 });
    assert.equal(result.noop, false);
    assert.equal(result.revision, 8);
  } finally {
    SettlementService.get = originalGet;
    SettlementService.update = originalUpdate;
  }
});
