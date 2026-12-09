<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-POS-005 — Odd tier number

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 §5.3.1, pos 00210; ISO 9711-1 (bay, row, tier numbering); design §8.1 (convention); open question Q-LOC-7 |

ISO 9711 numbers tiers with even numbers (02, 04, …; on deck from 82, or 72 under SMDG Recommendation #1). An odd tier is usually a keying error or a position in another scheme. The MIG only states that on-deck tiers start at 82 and rise by 2 (§5.3.1), not that every tier is even (Q-LOC-7), hence a warning. Only ISO 9711 positions are checked; Ro/Ro and other schemes are skipped. Blocked and empty locations are checked as well as occupied ones.

## Configuration

```json
{ "rules": { "BPL-POS-005": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-POS-005/pass-v2-even-tiers.edi`
- pass: `fixtures/rules/BPL-POS-005/pass-v3-even-tiers.edi`
- fail: `fixtures/rules/BPL-POS-005/fail-v2-odd-tier.edi`
- fail: `fixtures/rules/BPL-POS-005/fail-v3-odd-tier-blocked.edi`
- fail: `fixtures/rules/BPL-POS-005/fail-v3-odd-tier.edi`
