<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-POS-008 — Blocked location is occupied

| | |
|---|---|
| Default severity | warning |
| Applies to | v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00200, 00220, §5.3.2; open question Q-BLK-3 |

A blocked location (FTX+AGW with a reason) is sent with CNT+8:0 and no equipment (§5.3.2). A location that carries both a block reason and a unit is contradictory, but the MIG does not say whether it is an error, for instance a reservation on top of a unit (Q-BLK-3), hence a warning. BAPLIE 2 has no blocked-location construct, so the rule is v3 only.

## Configuration

```json
{ "rules": { "BPL-POS-008": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-POS-008/pass-v3-blocked-and-empty.edi`
- fail: `fixtures/rules/BPL-POS-008/fail-v3-blocked-then-occupied-in-second-group.edi`
- fail: `fixtures/rules/BPL-POS-008/fail-v3-blocked-with-unit.edi`
