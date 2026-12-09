<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-EQD-002 — ISO 6346 owner, category or serial format invalid

| | |
|---|---|
| Default severity | warning |
| Applies to | v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00250 (C237.8260, 1131 6346); design §8.2, §11.4; open question Q-EQD-6 |

An id declared as ISO 6346 (1131 6346) must be three owner letters, a category letter U, J, Z or R, six serial digits and a check digit. The MIG only says "ISO 6346 id" and lists no category letters (Q-EQD-6), so the rule follows design §11.4 and defaults to warning. Ids declared non-ISO (CNID), TBN, break-bulk and missing ids are never checked, and so are v2 ids: v2 cannot declare an id non-ISO (Q-V2-EQD-3), so an odd-looking id there may be deliberate. The check digit is BPL-EQD-001.

## Configuration

```json
{ "rules": { "BPL-EQD-002": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-EQD-002/pass-valid-non-iso-and-tbn.edi`
- fail: `fixtures/rules/BPL-EQD-002/fail-bad-category.edi`
- fail: `fixtures/rules/BPL-EQD-002/fail-bad-owner.edi`
- fail: `fixtures/rules/BPL-EQD-002/fail-short-serial.edi`
