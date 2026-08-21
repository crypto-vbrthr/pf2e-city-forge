# PF2e City Forge 0.6.1

City Forge stores Pathfinder 2e settlements as structured Foundry world data and exposes stable read-only contracts to other Forge modules.

## 0.6.0: Government, Law, Security & Factions

This release completes the settlement's baseline civic and political definition.

### Government

The Government tab now records:

- government form
- legitimacy
- bureaucracy
- succession / transfer of power
- official authority
- optional hidden / actual authority
- Actor UUID links for both authorities
- corruption level and notes
- general description of the power structure

Formal authority and actual control deliberately remain separate.

### Law & Security

The new Law & Security tab records:

- legal complexity
- how well the rules are documented or known
- structured laws
- optional district-specific jurisdiction
- reusable punishment definitions
- enforcement status per law
- type of law-enforcement system
- standing watch and militia sizes
- readiness and competence
- linked commanding NPC
- linked headquarters / watch-house location
- fortifications
- security notes

Deleting a referenced district, location, NPC link, or punishment clears the broken reference rather than deleting the dependent record.

### Factions

The new Factions tab supports embedded settlement factions with:

- name and type
- baseline influence
- public / discreet / secret visibility
- baseline stance toward the official government
- linked leader NPC
- headquarters district and location
- optional JournalEntry link
- goals
- methods
- resources
- territory / sphere of influence
- notes

This is the settlement-definition baseline. Temporary political swings are intentionally deferred to Dynamic Settlement State.

## Politics Context v1

```js
const context = await game.modules
  .get("pf2e-city-forge")
  .api.politics.getContext(settlementId);
```

See `POLITICS-CONTRACT.md` for the full read-only contract.

## Existing contracts

- Settlement schema: v5
- Public API: v1
- Economy Context: v1
- Market Provider contract: compatible with Market Forge 0.2.0
- Location Graph: v1
- Politics Context: v1

## Migration

Existing schema v4 settlements migrate automatically.

The migration preserves old text/array placeholders where possible:

- simple law strings become structured law records
- punishment strings become structured punishment records
- old security sizes/readiness/fortifications are preserved
- existing faction strings become faction records
- newly introduced political classifications use neutral defaults rather than assuming facts that were not stored previously


## 0.6.1 navigation polish

The settlement editor now opens at 1200×880 and groups its navigation into two rows.

Structure:
`Overview · Geography · Population · Government · Law & Security · Economy`

Content:
`Features · Places · NPCs · Factions · Threats`

Horizontal tab scrolling has been removed. Both rows can wrap again on narrower windows.
