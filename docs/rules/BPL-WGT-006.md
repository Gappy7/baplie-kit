<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-WGT-006 — Heavy unit stowed over a much lighter one

| | |
|---|---|
| Default severity | info |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00270 (BRK), §5.3.1; ISO 9711-1; design §11.5 |

Stowage practice puts heavy containers low in a stack. A unit that is more than the configured ratio heavier than the unit directly below it (next tier, same stack and deck section) is reported for information only: the plan may be deliberate and the MIG sets no stacking rule, so this is a configurable heuristic. Only locations holding exactly one container with a declared mass are compared; unknown masses, gaps in the stack, hold/deck boundaries and other equipment kinds are skipped. The finding is reported at the upper unit.

## Options

| Option | Default | Description |
|---|---|---|
| `minExcessKg` | `5000` | and exceed it by at least this many kg, to ignore small absolute differences; configurable heuristic |
| `ratio` | `1.5` | Upper mass must exceed lower mass times this ratio; configurable heuristic |

## Configuration

```json
{ "rules": { "BPL-WGT-006": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-WGT-006/pass-v2-heavy-below.edi`
- pass: `fixtures/rules/BPL-WGT-006/pass-v3-heavy-below.edi`
- fail: `fixtures/rules/BPL-WGT-006/fail-v2-heavy-over-light.edi`
- fail: `fixtures/rules/BPL-WGT-006/fail-v3-heavy-over-light.edi`
