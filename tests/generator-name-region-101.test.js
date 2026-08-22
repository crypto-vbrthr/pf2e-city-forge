import test from "node:test";
import assert from "node:assert/strict";

import { SettlementGeneratorService } from "../scripts/services/settlement-generator-service.js";

test("generator preserves explicitly edited name and region in preview settlement data", async () => {
  const defaults = await SettlementGeneratorService.getDefaults("builtin:port", "name-region");
  const preview = await SettlementGeneratorService.generate({
    ...defaults,
    name: "Neu-Hafen",
    region: "Varisia, Südküste"
  });

  assert.equal(preview.options.name, "Neu-Hafen");
  assert.equal(preview.options.region, "Varisia, Südküste");
  assert.equal(preview.settlement.definition.identity.name, "Neu-Hafen");
  assert.equal(preview.settlement.definition.geography.region, "Varisia, Südküste");
});
