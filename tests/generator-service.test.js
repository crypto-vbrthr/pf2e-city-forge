import test from "node:test";
import assert from "node:assert/strict";

import { GENERATOR_TEMPLATE_IDS } from "../scripts/schema/generator-schema.js";
import { SettlementGeneratorService } from "../scripts/services/settlement-generator-service.js";
import { SettlementTemplateService } from "../scripts/services/settlement-template-service.js";

test("every built-in template creates a valid named settlement inside its normal type level range", async () => {
  for (const id of GENERATOR_TEMPLATE_IDS) {
    const defaults = await SettlementGeneratorService.getDefaults(`builtin:${id}`, `seed-${id}`);
    const preview = await SettlementGeneratorService.generate({
      ...defaults,
      name: `Test ${id}`
    });

    assert.equal(preview.validation.valid, true, id);
    assert.equal(
      preview.validation.warnings.some((entry) => entry.code === "unusual-level-for-type"),
      false,
      id
    );
    assert.equal(preview.settlement.links.journalUuid, null);
    assert.deepEqual(preview.settlement.links.sceneUuids, []);
  }
});

test("port template creates useful starter places and economy without Foundry links", async () => {
  const settlement = await SettlementTemplateService.instantiate("builtin:port", {
    name: "Harbor Test",
    type: "town",
    level: 6,
    population: 2400,
    climate: "coastal",
    terrain: "coast",
    seed: "port-test"
  });

  assert.equal(settlement.definition.geography.climate, "coastal");
  assert.ok(settlement.definition.districts.some((entry) => entry.type === "docks"));
  assert.ok(settlement.definition.locations.some((entry) => entry.traits.includes("dock")));
  assert.ok(settlement.definition.economy.industries.length >= 2);

  for (const district of settlement.definition.districts) {
    assert.equal(district.sceneUuid, null);
    assert.equal(district.journalUuid, null);
  }
  for (const location of settlement.definition.locations) {
    assert.equal(location.sceneUuid, null);
    assert.equal(location.journalUuid, null);
  }
});

test("content switches can create a deliberately sparse generated settlement", async () => {
  const preview = await SettlementGeneratorService.generate({
    ...(await SettlementGeneratorService.getDefaults("builtin:trade", "sparse")),
    name: "Sparse Town",
    includePlaces: false,
    includePolitics: false,
    includeEconomy: false,
    includeFeatures: false
  });

  assert.equal(preview.settlement.definition.districts.length, 0);
  assert.equal(preview.settlement.definition.locations.length, 0);
  assert.equal(preview.settlement.definition.factions.length, 0);
  assert.equal(preview.settlement.definition.economy.industries.length, 0);
  assert.equal(preview.settlement.definition.features.length, 0);
});
