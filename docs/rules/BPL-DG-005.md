<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-DG-005 — Explosives or radioactive material on board

| | |
|---|---|
| Default severity | info |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00450 (DGS C205 8351); 2.2.1 p. 29; IMDG Code part 2 |

Class 1 (explosives, divisions 1.1-1.6) and class 7 (radioactive material) have the strictest stowage and handling requirements, so each such unit is flagged for information. Only the primary class of an IMDG DGS is considered: subsidiary risk labels are not (v2 does not say whether the primary class is repeated, Q-V2-DGS-1), and CFR 49 goods have no IMDG class.

## Configuration

```json
{ "rules": { "BPL-DG-005": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-DG-005/pass-v2-other-classes.edi`
- pass: `fixtures/rules/BPL-DG-005/pass-v3-other-classes.edi`
- fail: `fixtures/rules/BPL-DG-005/fail-v2-class-1.edi`
- fail: `fixtures/rules/BPL-DG-005/fail-v3-class-1-and-7.edi`
