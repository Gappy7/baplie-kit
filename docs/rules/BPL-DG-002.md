<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-DG-002 — Invalid UN number format

| | |
|---|---|
| Default severity | error |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00450 (DGS C234 7124); 2.2.1 p. 29 (n4) |

The UN number in DGS C234 (7124) is exactly four digits, leading zeros included (0004). This holds for IMDG and for US CFR 49 goods (for CFR the NA prefix goes in 8078, not in the number). Only the format is checked, not that the number exists: no UN number list is shipped. In BAPLIE 2 the number is optional, so a DGS without one is not reported.

## Configuration

```json
{ "rules": { "BPL-DG-002": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-DG-002/pass-v2-un-number.edi`
- pass: `fixtures/rules/BPL-DG-002/pass-v3-un-numbers.edi`
- fail: `fixtures/rules/BPL-DG-002/fail-v2-un-number-length.edi`
- fail: `fixtures/rules/BPL-DG-002/fail-v3-un-number-length.edi`
