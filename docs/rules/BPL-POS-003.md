<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-POS-003 — Bay parity does not match unit length

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 §5.3.1, pos 00210, 00250; ISO 9711-1 (bay, row, tier numbering); design §8.1 (convention); open question Q-LOC-4 |

By the ISO 9711 convention a 20' container sits in an odd bay and a 40'/45' container in an even bay (the 40' position spans the two neighbouring odd bays). The MIG gives the position format but does not state this convention (Q-LOC-4), and vessels may have exceptions, so the default severity is warning. Only containers (EQD+CN) with a known length of 20 or 40 ft or more are checked: unknown or placeholder lengths, 10' and 30' units, other equipment kinds and non-ISO 9711 positions are skipped.

## Configuration

```json
{ "rules": { "BPL-POS-003": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-POS-003/pass-v2-unknown-length.edi`
- pass: `fixtures/rules/BPL-POS-003/pass-v3-parity-ok.edi`
- fail: `fixtures/rules/BPL-POS-003/fail-v2-40ft-in-odd-bay.edi`
- fail: `fixtures/rules/BPL-POS-003/fail-v3-20ft-in-even-bay.edi`
- fail: `fixtures/rules/BPL-POS-003/fail-v3-40ft-in-odd-bay.edi`
