<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-DG-001 — Invalid IMDG class

| | |
|---|---|
| Default severity | error |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00450 (DGS C205 8351); 2.2.1 p. 29; IMDG Code part 2; open question Q-DG-1 |

For regulation IMD the class in DGS C205 (8351) is an IMDG class or division: 1.1-1.6, 2.1-2.3, 3, 4.1-4.3, 5.1-5.2, 6.1-6.2, 7, 8 or 9. A class 1 division followed by a compatibility group letter (1.4S) is tolerated: the MIG does not say whether it is allowed (Q-DG-1). US CFR 49 goods (regulation CFR, e.g. COMB) are not IMDG classes and are not checked. A DGS without a class is a syntax problem reported by the parser, not here. Subsidiary risk labels are not checked: v2 does not state whether the primary class is repeated (Q-V2-DGS-1).

## Configuration

```json
{ "rules": { "BPL-DG-001": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-DG-001/pass-v2-classes.edi`
- pass: `fixtures/rules/BPL-DG-001/pass-v3-classes.edi`
- fail: `fixtures/rules/BPL-DG-001/fail-v2-unknown-class.edi`
- fail: `fixtures/rules/BPL-DG-001/fail-v3-unknown-class.edi`
