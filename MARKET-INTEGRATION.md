# Market integration contract

City Forge owns settlement data. Market Forge or another market module owns market inventory, transactions, carts and concrete offers.

City Forge 0.2.0 keeps the public Economy Context contract at version 1 even though the internal settlement storage schema advances to v2.

The supported integration boundary is:

```js
const city = game.modules.get("pf2e-city-forge")?.api;
const context = await city?.economy.getContext(settlementId, { marketId: "default" });
```

A consumer may map the returned context into its own profile, but it must not write into the returned object or directly mutate City Forge Journal flags.

The intended direction remains:

```text
Settlement definition + state
            |
            v
      EconomyService
            |
            v
 SettlementEconomyContext
            |
            v
  Market Forge provider
            |
            v
      Market Profile
```

0.2.0 adds more source data to the settlement economy editor (wealth, imports, exports and spellcasting-service configuration), but intentionally does not yet expose category rules, Access rules or special sub-markets in the UI. Those belong to the 0.3.0 Economy & Features milestone.

City Forge therefore has no dependency on Market Forge.
