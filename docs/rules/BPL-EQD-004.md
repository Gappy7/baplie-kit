<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-EQD-004 — Size-type code malformed

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00250 (C224.8155); 2.2.1 p. 25; open question Q-EQD-7 |

The size-type is 4 characters (upper-case letters and digits); only the first two are mandatory, so characters 3–4 may be % when unknown, and v2 accepts the placeholders 9999, x999 and xx99. The MIG ships no list of ISO 6346 size-type codes, so a code that is well formed but unknown cannot be told from a valid one without reference data (Q-EQD-7); only the format is checked and the default severity is warning. Units without a size-type (break-bulk, blocks) are skipped.

## Configuration

```json
{ "rules": { "BPL-EQD-004": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-EQD-004/pass-v2-placeholders.edi`
- pass: `fixtures/rules/BPL-EQD-004/pass-v3-sizes-and-partial.edi`
- fail: `fixtures/rules/BPL-EQD-004/fail-v2-lower-case.edi`
- fail: `fixtures/rules/BPL-EQD-004/fail-v3-placeholder-in-length.edi`
- fail: `fixtures/rules/BPL-EQD-004/fail-v3-three-characters.edi`
