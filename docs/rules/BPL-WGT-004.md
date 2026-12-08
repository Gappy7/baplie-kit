<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-WGT-004 — VGM deviates from declared gross weight

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00270, §5.11; 2.2.1 p. 18; open question Q-WGT-2 |

When a unit declares both a gross weight and a verified gross mass, the two normally agree closely. The MIG sets no tolerance (Q-WGT-2), so the allowed deviation is a configurable heuristic, relative to the gross weight. Units that declare only one of the two are not checked. BAPLIE 2 allows exactly one of WT and VGM per unit (Q-V2-MEA-1), so in practice this rule fires for BAPLIE 3 (AET and VGM together).

## Options

| Option | Default | Description |
|---|---|---|
| `maxDeviationPct` | `5` | Allowed |VGM - gross| as a percentage of the gross weight; configurable heuristic, no normative source |

## Configuration

```json
{ "rules": { "BPL-WGT-004": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-WGT-004/pass-v2-single-mass.edi`
- pass: `fixtures/rules/BPL-WGT-004/pass-v3-close-or-single.edi`
- fail: `fixtures/rules/BPL-WGT-004/fail-v2-wt-and-vgm-deviate.edi`
- fail: `fixtures/rules/BPL-WGT-004/fail-v3-vgm-deviates.edi`
