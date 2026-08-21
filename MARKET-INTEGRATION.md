# Market integration contract

City Forge owns settlement data. Market Forge or another market module owns market inventory, transactions, carts and concrete offers.

The only supported integration boundary in 0.1.0 is:

```js
const city = game.modules.get("pf2e-city-forge")?.api;
const context = await city?.economy.getContext(settlementId, { marketId: "default" });
```

A consumer may map the returned context into its own profile, but it must not write into the returned object or directly mutate City Forge Journal flags.

The intended future direction is:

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

City Forge therefore has no dependency on Market Forge.
