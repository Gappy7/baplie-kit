<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-EQD-006 — Full/empty indicator missing

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00250 (EQD 8169); 2.2.1 p. 25 |

EQD 8169 (5 full, 4 empty) is required for containers and supporting equipment (chassis, trailers) and blank for break-bulk and blocks (3.1.1 pos 00250; 2.2.1 p. 25). Without it weights, VGM and discharge planning cannot tell whether the unit is loaded. Break-bulk, blocks and on-board equipment are not checked. A code that is present but unknown is already reported by the parser.

## Configuration

```json
{ "rules": { "BPL-EQD-006": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-EQD-006/pass-v2-full-empty-and-breakbulk.edi`
- pass: `fixtures/rules/BPL-EQD-006/pass-v3-full-empty-and-breakbulk.edi`
- fail: `fixtures/rules/BPL-EQD-006/fail-v2-indicator-missing.edi`
- fail: `fixtures/rules/BPL-EQD-006/fail-v3-indicator-missing.edi`
