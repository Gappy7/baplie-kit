<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-PRT-001 — Port of loading or discharge missing

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00340 (SG8 LOC 9, 11); 2.2.1 p. 22 (LOC 9, 11); open question Q-LOC-8 |

Each unit that is moved carries its port of loading (LOC+9) and its port of discharge (LOC+11). v2 states "at least POL and POD" (2.2.1 p. 22); v3 makes the route group optional (SG8 is conditional, 3.1.1 pos 00330) and does not say the ports are required (Q-LOC-8), so the default severity is warning, not the design spec's error. Containers, break-bulk and supporting equipment (chassis, trailers) are checked; blocks and on-board equipment are not. A unit sent in several cells (v2 puts its data on the leading cell, 2.2.1 p. 13) is satisfied when any of its cells carries the port.

## Configuration

```json
{ "rules": { "BPL-PRT-001": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-PRT-001/pass-v2-breakbulk-second-cell.edi`
- pass: `fixtures/rules/BPL-PRT-001/pass-v2-ports-present.edi`
- pass: `fixtures/rules/BPL-PRT-001/pass-v3-ports-present.edi`
- fail: `fixtures/rules/BPL-PRT-001/fail-v2-discharge-missing.edi`
- fail: `fixtures/rules/BPL-PRT-001/fail-v3-both-ports-missing.edi`
- fail: `fixtures/rules/BPL-PRT-001/fail-v3-discharge-missing.edi`
