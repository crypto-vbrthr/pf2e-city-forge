import test from "node:test";
import assert from "node:assert/strict";

import { AncestryCatalogService } from "../scripts/services/ancestry-catalog-service.js";

test("ancestry catalog is discovered from the PF2e system pack and exposes stable slugs", async () => {
  const previousGame = globalThis.game;
  const pack = {
    collection: "pf2e.ancestries",
    documentName: "Item",
    metadata: { name: "ancestries", packageName: "pf2e", type: "Item" },
    async getIndex() {
      return [
        { _id: "h", name: "Mensch", system: { slug: "human" } },
        { _id: "e", name: "Elf", system: { slug: "elf" } }
      ];
    }
  };

  globalThis.game = {
    i18n: { lang: "de" },
    packs: {
      get(id) { return id === "pf2e.ancestries" ? pack : null; },
      *[Symbol.iterator]() { yield pack; }
    }
  };

  try {
    AncestryCatalogService.clearCache();
    const catalog = await AncestryCatalogService.list();

    assert.deepEqual(catalog.map(entry => entry.key), ["pf2e:elf", "pf2e:human"]);
    assert.equal(catalog.find(entry => entry.slug === "human").name, "Mensch");
    assert.equal(
      catalog.find(entry => entry.slug === "human").uuid,
      "Compendium.pf2e.ancestries.Item.h"
    );
  } finally {
    AncestryCatalogService.clearCache();
    globalThis.game = previousGame;
  }
});

test("ancestry catalog fails soft when the PF2e ancestry pack is unavailable", async () => {
  const previousGame = globalThis.game;
  globalThis.game = {
    packs: {
      get() { return null; },
      *[Symbol.iterator]() {}
    }
  };

  try {
    AncestryCatalogService.clearCache();
    assert.deepEqual(await AncestryCatalogService.list(), []);
  } finally {
    AncestryCatalogService.clearCache();
    globalThis.game = previousGame;
  }
});
