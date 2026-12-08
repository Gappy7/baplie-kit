<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-POS-002 — Two equipment in the same cell

| | |
|---|---|
| Default severity | error |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00200, 00300 (§5.3.3); 2.2.1 p. 13, p. 35 |

Two containers cannot physically occupy the same slot; usually a keying error or a stale position after a restow. Legitimate sharing is excluded: in v3, units in one location with distinct RFF+SQ sequence numbers (empty flats, half-height containers); in v2, break-bulk, blocks, platforms/flats and half-height containers sent as repeated groups with the same LOC+147. A v3 location declared by more than one SG6 is reported even when the sequences differ.

## Configuration

```json
{ "rules": { "BPL-POS-002": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-POS-002/pass-distinct-cells.edi`
- pass: `fixtures/rules/BPL-POS-002/pass-v2-platform-sharing.edi`
- pass: `fixtures/rules/BPL-POS-002/pass-v3-distinct-sequence.edi`
- fail: `fixtures/rules/BPL-POS-002/fail-v2-repeated-cell.edi`
- fail: `fixtures/rules/BPL-POS-002/fail-v3-declared-twice.edi`
- fail: `fixtures/rules/BPL-POS-002/fail-v3-same-sg6-no-sequence.edi`
