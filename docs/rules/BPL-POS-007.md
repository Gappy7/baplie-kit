<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-POS-007 — Same equipment id at two positions

| | |
|---|---|
| Default severity | error |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00250 (C237.8260: every unit on board has a unique id); 2.2.1 p. 25, p. 35 |

A unit is on board once: the same equipment id in two units is a duplicated line or a stale position after a restow. One finding per id, on the second unit, listing every position. Break-bulk and blocks are skipped because one piece legitimately appears in each cell it occupies (v2 repeats the same EQD+BB per cell, 2.2.1 p. 35). Units without an id are not compared.

## Configuration

```json
{ "rules": { "BPL-POS-007": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-POS-007/pass-v2-breakbulk-in-three-cells.edi`
- pass: `fixtures/rules/BPL-POS-007/pass-v3-distinct-ids.edi`
- fail: `fixtures/rules/BPL-POS-007/fail-v2-two-positions.edi`
- fail: `fixtures/rules/BPL-POS-007/fail-v3-same-tbn-twice.edi`
- fail: `fixtures/rules/BPL-POS-007/fail-v3-two-positions.edi`
