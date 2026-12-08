<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-POS-004 — 40' position overlaps an occupied 20' position

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 §5.3.1, pos 00210; ISO 9711-1 (bay, row, tier numbering); README §8.1 (convention); open question Q-LOC-4 |

A unit in an even bay (a 40'/45' position) spans the two neighbouring odd bays, so it cannot share row and tier with a unit in either of them. The MIG gives the position format but does not state the bay convention (Q-LOC-4), so the default severity is warning. Break-bulk, blocks and on-board equipment are skipped, as are 20' units declared in an even bay and 40' units declared in an odd bay (BPL-POS-003 reports those); units of unknown length are treated as the bay implies. One finding per 40' cell.

## Configuration

```json
{ "rules": { "BPL-POS-004": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-POS-004/pass-v2-twenties-only.edi`
- pass: `fixtures/rules/BPL-POS-004/pass-v3-breakbulk-over-twenty.edi`
- pass: `fixtures/rules/BPL-POS-004/pass-v3-no-shared-cell.edi`
- fail: `fixtures/rules/BPL-POS-004/fail-v2-forty-over-twenty.edi`
- fail: `fixtures/rules/BPL-POS-004/fail-v3-forty-over-twenty.edi`
- fail: `fixtures/rules/BPL-POS-004/fail-v3-forty-over-two-twenties.edi`
