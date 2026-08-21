# PF2e City Forge 0.7.1

City Forge stores Pathfinder 2e settlements as structured Foundry world data and exposes stable read-only contexts to other Forge modules.

## 0.7.0: Dynamic Settlement State

0.7.0 separates what a settlement **is** from what is **happening to it right now**.

### Six state dimensions

Every settlement has editable baseline values for:

- prosperity
- supply
- security
- order
- mood
- health

Each uses the scale:

`very poor · poor · normal · good · very good`

### Conditions and events

The new State tab supports temporary conditions such as:

- supply shortage
- unrest
- siege
- epidemic
- economic boom
- festival
- disaster
- security crackdown
- occupation
- recovery / reconstruction
- custom conditions

Each condition can be enabled or disabled and shifts any combination of the six state dimensions from `-2` to `+2`.

Multiple active conditions stack. The editor shows the effective result live while values are edited.

Condition severity is descriptive. It does not silently change the configured shifts.

### Active threats

Threats remain part of the durable settlement definition.

The State tab marks which of those threats are currently active.

### Temporary faction shifts

Existing factions can temporarily gain or lose influence and can receive a temporary stance override toward the government.

The underlying faction definition remains unchanged.

### Temporary market and access rules

The State tab exposes the existing Market Rule and Access Rule engines as temporary overlays.

Those overlays are merged into `SettlementEconomyContext`, so **Market Forge 0.2.0 requires no update**. A live-linked market sees the temporary state after the settlement is saved.

### State Context v1

```js
const context = await game.modules
  .get("pf2e-city-forge")
  .api.state.getContext(settlementId);
```

Additional read-only methods:

```js
api.state.getEffectiveDimensions(settlementId);
api.state.listConditions(settlementId, { activeOnly: true });
api.state.listFactionState(settlementId);
```

See `STATE-CONTRACT.md` for the full contract.

## Schema and compatibility

- Settlement schema: v6
- Public API: v1
- Economy Context: v1
- Location Graph: v1
- Politics Context: v1
- State Context: v1
- Market Forge 0.2.0: compatible, no update required

Existing v5 state values migrate unchanged into the new v6 baseline.

## Timing

Conditions do not yet have calendar dates or automatic expiry.

That is intentionally deferred to the planned Calendar / Campaign integration block, so City Forge does not hard-code a time model before Calendar Forge is available.


## 0.7.1 UI polish

The note field on each dynamic state condition and the general state-notes field now span the full available width instead of using the browser's intrinsic textarea width.
