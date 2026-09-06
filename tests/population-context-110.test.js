import test from "node:test";
import assert from "node:assert/strict";

import { createDefaultSettlement } from "../scripts/schema/settlement-schema.js";
import { PopulationService } from "../scripts/services/population-service.js";

test("Population Context v1 exposes a Crowd-friendly structured ancestry distribution", () => {
  const settlement = createDefaultSettlement({
    id: "crowd-city",
    revision: 5,
    definition: {
      identity: { name: "Crowd City", type: "town", level: 6 },
      population: {
        total: 2500,
        ancestries: [
          { id: "h", name: "Mensch", source: "pf2e", slug: "human", percentage: 80 },
          { id: "e", name: "Elf", source: "pf2e", slug: "elf", percentage: 10 },
          { id: "d", name: "Zwerg", source: "pf2e", slug: "dwarf", percentage: 6 }
        ],
        languages: ["Common"],
        religions: []
      }
    }
  });

  const context = PopulationService.getContext(settlement, {
    sceneUuid: "Scene.market",
    districtId: "market"
  });

  assert.equal(context.schema, "pf2e-city-forge/population-context");
  assert.equal(context.version, 1);
  assert.equal(context.settlement.id, "crowd-city");
  assert.equal(context.settlement.total, 2500);
  assert.equal(context.ancestries.find(entry => entry.key === "pf2e:human").percentage, 80);
  assert.equal(context.distribution.allocatedPercentage, 96);
  assert.equal(context.distribution.unallocatedPercentage, 4);
  assert.equal(context.distribution.effectiveOtherPercentage, 4);
  assert.equal(context.distribution.valid, true);
  assert.equal(context.weights.find(entry => entry.key === "other").percentage, 4);
  assert.equal(
    context.weights.reduce((sum, entry) => sum + entry.percentage, 0),
    100
  );
  assert.equal(context.scope.sceneUuid, "Scene.market");
  assert.equal(Object.isFrozen(context), true);
  assert.equal(Object.isFrozen(context.ancestries), true);
});

test("Population Context aggregates duplicate semantic ancestry rows and explicit Other", () => {
  const settlement = createDefaultSettlement({
    definition: {
      identity: { name: "Aggregate", type: "village", level: 3 },
      population: {
        total: 300,
        ancestries: [
          { id: "h1", name: "Human", source: "pf2e", slug: "human", percentage: 40 },
          { id: "h2", name: "Human", source: "pf2e", slug: "human", percentage: 35 },
          { id: "other", name: "Other", source: "other", slug: "other", percentage: 10 }
        ]
      }
    }
  });

  const context = PopulationService.getContext(settlement);
  const humans = context.ancestries.find(entry => entry.key === "pf2e:human");
  const other = context.ancestries.find(entry => entry.key === "other");

  assert.equal(humans.percentage, 75);
  assert.deepEqual(humans.rowIds, ["h1", "h2"]);
  assert.equal(other.percentage, 10);
  assert.equal(context.distribution.allocatedPercentage, 85);
  assert.equal(context.distribution.unallocatedPercentage, 15);
  assert.equal(context.distribution.explicitOtherPercentage, 10);
  assert.equal(context.distribution.effectiveOtherPercentage, 25);
  assert.equal(context.weights.find(entry => entry.key === "other").percentage, 25);
  assert.equal(context.weights.reduce((sum, entry) => sum + entry.percentage, 0), 100);
});
