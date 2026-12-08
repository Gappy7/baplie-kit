<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-RFR-003 — Fahrenheit value that looks like Celsius

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00380-00390 (6411 CEL/FAH), §5.7; 2.2.1 pp. 20-21; open question Q-RFR-2 |

The unit of a temperature is CEL or FAH. Heuristic: a FAH value below the floor (default -15 F, about -26 C) is colder than almost all frozen cargo, while the same number is a very common Celsius frozen set point (-18, -20, -25), so the unit is probably wrong. The MIG gives no such limit (Q-RFR-2), hence a warning and a configurable floor. Set temperatures and range limits of every schedule instance are checked; -999 is skipped. Values in CEL are never reported here (see BPL-RFR-002 for range).

## Options

| Option | Default | Description |
|---|---|---|
| `fahFloor` | `-15` | FAH values below this are reported; -15 F is about -26 C, colder than almost all frozen cargo; configurable heuristic |

## Configuration

```json
{ "rules": { "BPL-RFR-003": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-RFR-003/pass-v2-fahrenheit-plausible.edi`
- pass: `fixtures/rules/BPL-RFR-003/pass-v3-fahrenheit-plausible.edi`
- fail: `fixtures/rules/BPL-RFR-003/fail-v2-celsius-sent-as-fahrenheit.edi`
- fail: `fixtures/rules/BPL-RFR-003/fail-v3-celsius-sent-as-fahrenheit.edi`
