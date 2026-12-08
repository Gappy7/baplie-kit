<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-WGT-002 — Weight out of plausible range

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00270; 2.2.1 p. 18; ISO 668 (maximum gross mass); open question Q-WGT-1 |

Gross and verified masses are compared with a plausible range for the container length. The upper bound defaults to 30 480 kg, the historical ISO 668 maximum gross mass; later editions of ISO 668 (7th edition, 2020, Amd 1:2022) are reported to rate some 20' and 40' types higher (36 000 kg), which could not be verified against the standard text, so a legitimate heavy-duty container may be flagged: raise maxGrossKg for such fleets; the lower bounds are configurable heuristics near the lightest empty 20' and 40' tare (the MIG states no limits, Q-WGT-1), so the default severity is warning. Masses are compared in kilograms: core has already converted KGM, LBR and TNE. Only containers (EQD+CN) are checked; the lower bound needs a known length of 20 ft (or 40 ft and more), the upper bound applies to every container.

## Options

| Option | Default | Description |
|---|---|---|
| `maxGrossKg` | `30480` | Upper bound in kg, any container. Default 30 480: the historical ISO 668 maximum gross mass. ISO 668:2020 (Amd 1:2022) is reported to allow up to 36 000 kg for some types, not verified against the standard; the default may flag legitimate heavy-duty containers |
| `minKg20` | `1500` | Lower bound in kg for a 20' container; configurable heuristic below the lightest 20' tare |
| `minKg40` | `2500` | Lower bound in kg for a 40' or longer container; configurable heuristic below the lightest 40' tare |

## Configuration

```json
{ "rules": { "BPL-WGT-002": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-WGT-002/pass-v2-lbr-in-range.edi`
- pass: `fixtures/rules/BPL-WGT-002/pass-v3-in-range.edi`
- fail: `fixtures/rules/BPL-WGT-002/fail-v2-lbr-above-max.edi`
- fail: `fixtures/rules/BPL-WGT-002/fail-v3-above-max-and-below-min.edi`
