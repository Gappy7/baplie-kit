<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-HDR-005 — Dates impossible or in a format the MIG does not allow

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00030, pos 00180 (DTM 137, 132, 133, 136, 178); 2.2.1 p. 4, p. 10; open question Q-DTM-2 |

Message and port dates are checked for an allowed format qualifier (v3 port times 102, 203, 205, 303; message date 102, 203; v2 101, 201, 301), for a real calendar date and clock time, and for order: the arrival at the departure port (ATA, 178) must not be after its departure (ATD, 136), and the arrival at the next port (ETA, 132) must not be before the departure (ETD 133 or ATD 136). Port times are local (3.1.1 pos 00180; 2.2.1 p. 10) and the two ports may be in different time zones, so the ETA comparison allows the tolerance option (Q-DTM-2); values with and without a zone are not compared with each other. Two-digit-year values (v2) are checked for month, day and time only, and their order is not checked (no century is guessed).

## Options

| Option | Default | Description |
|---|---|---|
| `crossPortToleranceHours` | `24` | Hours by which the ETA at the next port may precede the departure time without a report; the two times are local to different ports. Configurable heuristic (no MIG limit), 24 covers any pair of time zones |

## Configuration

```json
{ "rules": { "BPL-HDR-005": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-HDR-005/pass-v2-dates-in-order.edi`
- pass: `fixtures/rules/BPL-HDR-005/pass-v3-dates-in-order.edi`
- pass: `fixtures/rules/BPL-HDR-005/pass-v3-eta-within-zone-tolerance.edi`
- fail: `fixtures/rules/BPL-HDR-005/fail-v2-impossible-month.edi`
- fail: `fixtures/rules/BPL-HDR-005/fail-v3-ata-after-atd.edi`
- fail: `fixtures/rules/BPL-HDR-005/fail-v3-eta-before-etd.edi`
- fail: `fixtures/rules/BPL-HDR-005/fail-v3-february-30.edi`
- fail: `fixtures/rules/BPL-HDR-005/fail-v3-impossible-date.edi`
- fail: `fixtures/rules/BPL-HDR-005/fail-v3-two-digit-year-format.edi`
