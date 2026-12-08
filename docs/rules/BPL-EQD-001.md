<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-EQD-001 — ISO 6346 check digit invalid

| | |
|---|---|
| Default severity | error |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00250 (C237.8260, 1131 6346); 2.2.1 p. 25 (EQD) |

An id declared as ISO 6346 must carry the check digit computed from owner code, category and serial. A wrong digit is usually a keying error and makes the unit unmatched in other systems. Ids that are not ISO 6346 (non-ISO, TBN, break-bulk, missing) are never checked.

## Configuration

```json
{ "rules": { "BPL-EQD-001": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-EQD-001/pass-valid-and-non-iso.edi`
- fail: `fixtures/rules/BPL-EQD-001/fail-bad-check-digit-v2.edi`
- fail: `fixtures/rules/BPL-EQD-001/fail-bad-check-digit.edi`
