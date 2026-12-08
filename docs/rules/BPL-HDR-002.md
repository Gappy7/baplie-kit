<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-HDR-002 — IMO number check digit invalid

| | |
|---|---|
| Default severity | error |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00130 (TDT C222, list IMO); 2.2.1 p. 7 (C222.1131 146) |

An IMO number has seven digits; the last is a check digit: the first six digits are multiplied by 7, 6, 5, 4, 3, 2 and the sum modulo 10 must equal the seventh (IMO Resolution A.600(15); the MIG only says that the id is the IMO number). A value that is not seven digits is reported as well. Only the id sent as IMO is checked, never a call sign. In v2 a vessel id with list ZZZ is not mapped (Q-V2-TDT-1) and so not checked.

## Configuration

```json
{ "rules": { "BPL-HDR-002": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-HDR-002/pass-v2-valid-imo.edi`
- pass: `fixtures/rules/BPL-HDR-002/pass-v3-valid-imo.edi`
- fail: `fixtures/rules/BPL-HDR-002/fail-v2-bad-check-digit.edi`
- fail: `fixtures/rules/BPL-HDR-002/fail-v3-bad-check-digit.edi`
- fail: `fixtures/rules/BPL-HDR-002/fail-v3-six-digits.edi`
