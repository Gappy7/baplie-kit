<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-RFR-002 — Reefer temperature outside plausible range

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00380-00390, §5.7; 2.2.1 pp. 20-21; open question Q-RFR-2 |

Set temperatures and range limits are converted to degrees Celsius (FAH: (F - 32) x 5/9) and compared with a plausible window. The MIG gives no limits; the defaults are the design bounds, from ultra-low-temperature units to warm ambient, and are a configurable heuristic (Q-RFR-2). The -999 value (plugged in, setting unknown) is never reported. Every instance of a time-dependent schedule is checked.

## Options

| Option | Default | Description |
|---|---|---|
| `maxCelsius` | `40` | Highest plausible temperature in CEL; configurable heuristic, no normative source |
| `minCelsius` | `-70` | Lowest plausible temperature in CEL; configurable heuristic, no normative source |

## Configuration

```json
{ "rules": { "BPL-RFR-002": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-RFR-002/pass-v2-plausible.edi`
- pass: `fixtures/rules/BPL-RFR-002/pass-v3-plausible.edi`
- fail: `fixtures/rules/BPL-RFR-002/fail-v2-implausible.edi`
- fail: `fixtures/rules/BPL-RFR-002/fail-v3-implausible.edi`
