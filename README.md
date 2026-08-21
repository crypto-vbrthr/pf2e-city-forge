# PF2e City Forge 0.4.0

City Forge stores Pathfinder 2e settlements as structured world data in Foundry VTT.

## 0.4.0: Market Forge Provider Integration Contract

0.4.0 turns the existing economy API into a first-class live market-provider contract without adding a dependency on Market Forge.

### New public capabilities

```js
const api = game.modules.get("pf2e-city-forge")?.api;

api.capabilities.marketProvider === true;
api.capabilities.marketSources === true;

const sources = await api.economy.getSources();
const source = await api.economy.getSource(sources[0].id);
const context = await api.economy.getContextForSource(source.id);
const result = api.economy.evaluateContext(context, marketSubject);
```

A source is a stable pairing of:

- settlement
- market within that settlement
- current settlement revision

The virtual default market is always exposed, while future special markets are returned automatically when enabled.

### Ownership boundary

City Forge owns settlement truth, economy rules, access rules, features, and current state.

Consumer modules such as Market Forge own catalog sources, concrete prices, carts, transactions, inventory mutation, receipts, and authoritative checkout.

City Forge never imports or writes Market Forge data.

### Live updates

City Forge continues to emit:

- `pf2eCityForge.ready`
- `pf2eCityForge.settlementCreated`
- `pf2eCityForge.settlementUpdated`
- `pf2eCityForge.settlementDeleted`

These hooks are relayed to remote Foundry clients when the underlying settlement JournalEntry changes, so an already-open consumer window can invalidate its live provider session without waiting for a reopen.

## Compatibility

- Foundry VTT: minimum/verified 13
- PF2e system: minimum 8.0.0
- City Forge API: 1
- Settlement schema: 3
- Economy context: 1
- Market rule schema: 1
- Market subject schema: 1
