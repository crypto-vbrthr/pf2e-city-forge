import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultSettlement } from "../scripts/schema/settlement-schema.js";
import { SettlementService } from "../scripts/services/settlement-service.js";
import { StatePatchService } from "../scripts/services/state-patch-service.js";

function baseSettlement() {
  return createDefaultSettlement({
    id: "settlement-1",
    revision: 4,
    definition: {
      identity: { name: "Patchtown", level: 4, type: "village" },
      factions: [{ id: "guild", name: "Guild", influence: "local" }],
      threats: [{ id: "raiders", name: "Raiders" }]
    }
  });
}

test("State Patch changes only dynamic state and records campaign provenance", async () => {
  const originalGet = SettlementService.get;
  const originalUpdate = SettlementService.update;
  const settlement = baseSettlement();
  let persisted = null;

  SettlementService.get = async () => ({ settlement });
  let updateOptions = null;
  SettlementService.update = async (_id, next, options) => {
    updateOptions = options;
    persisted = structuredClone(next);
    persisted.revision = settlement.revision + 1;
    return { settlement: persisted };
  };

  try {
    const result = await StatePatchService.apply("settlement-1", {
      dimensions: { supply: "poor" },
      conditions: {
        upsert: [{
          id: "blockade",
          type: "siege",
          enabled: true,
          label: "Blockade",
          effects: { supply: -2, mood: -1 }
        }]
      },
      marketRules: {
        upsert: [{
          id: "war-prices",
          label: "War prices",
          selector: { itemTypes: ["weapon"] },
          effect: { type: "priceMultiplier", value: 1.25 }
        }]
      },
      accessRules: {
        upsert: [{
          id: "arsenal",
          label: "Arsenal access",
          selector: { itemTypes: ["weapon"], rarities: ["uncommon"] },
          grant: "available"
        }]
      },
      factionModifiers: {
        upsert: [{
          id: "guild-shift",
          factionId: "guild",
          influenceShift: 2,
          stanceOverride: "opposed"
        }]
      },
      activeThreats: { add: ["raiders"] }
    }, {
      source: {
        type: "campaign",
        id: "event-blockade",
        label: "Blockade Event"
      }
    });

    assert.equal(result.version, 1);
    assert.equal(result.dryRun, false);
    assert.equal(result.revision, 5);
    assert.equal(result.noop, false);
    assert.deepEqual(updateOptions, { expectedRevision: 4 });
    assert.equal(persisted.definition.identity.name, "Patchtown");
    assert.equal(persisted.state.supply, "poor");
    assert.equal(persisted.state.conditions[0].source.type, "campaign");
    assert.equal(persisted.state.conditions[0].source.id, "event-blockade");
    assert.equal(persisted.state.modifiers[0].source.id, "event-blockade");
    assert.equal(persisted.state.accessModifiers[0].source.id, "event-blockade");
    assert.equal(persisted.state.factionModifiers[0].source.id, "event-blockade");
    assert.deepEqual(persisted.state.activeThreats, ["raiders"]);
    assert.ok(result.changedPaths.some((path) => path.startsWith("state.conditions")));
  } finally {
    SettlementService.get = originalGet;
    SettlementService.update = originalUpdate;
  }
});

test("State Patch dry-run produces context without persisting", async () => {
  const originalGet = SettlementService.get;
  const originalUpdate = SettlementService.update;
  const settlement = baseSettlement();
  let updates = 0;

  SettlementService.get = async () => ({ settlement });
  SettlementService.update = async () => {
    updates += 1;
    throw new Error("dry-run must not update");
  };

  try {
    const result = await StatePatchService.apply("settlement-1", {
      dimensions: { mood: "good" },
      activeThreats: { set: ["raiders"] }
    }, {
      dryRun: true,
      source: { type: "campaign", id: "preview" }
    });

    assert.equal(result.dryRun, true);
    assert.equal(result.revision, 4);
    assert.equal(result.state.dimensions.mood.base, "good");
    assert.equal(result.state.activeThreats[0].id, "raiders");
    assert.equal(updates, 0);
  } finally {
    SettlementService.get = originalGet;
    SettlementService.update = originalUpdate;
  }
});

test("State Patch ignores definition-shaped fields outside its whitelist", async () => {
  const originalGet = SettlementService.get;
  const settlement = baseSettlement();

  SettlementService.get = async () => ({ settlement });

  try {
    const result = await StatePatchService.apply("settlement-1", {
      definition: {
        identity: { name: "Hijacked" }
      },
      dimensions: { order: "poor" }
    }, {
      dryRun: true
    });

    assert.equal(result.state.settlement.name, "Patchtown");
    assert.equal(result.state.dimensions.order.base, "poor");
  } finally {
    SettlementService.get = originalGet;
  }
});
