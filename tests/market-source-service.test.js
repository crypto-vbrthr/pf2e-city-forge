import test from "node:test";
import assert from "node:assert/strict";
import { MarketSourceService } from "../scripts/services/market-source-service.js";

test("market source ids round-trip settlement and market ids", () => {
  const id = MarketSourceService.createSourceId("settlement-abc", "default");
  assert.equal(id, "settlement-abc::default");
  assert.deepEqual(MarketSourceService.parseSourceId(id), {
    settlementId: "settlement-abc",
    marketId: "default"
  });
});

test("market source parser rejects malformed values", () => {
  assert.equal(MarketSourceService.parseSourceId(""), null);
  assert.equal(MarketSourceService.parseSourceId("settlement-only"), null);
});
