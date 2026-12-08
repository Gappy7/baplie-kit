<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-EQD-007 — Operator code not in the SMDG Liner Code List

| | |
|---|---|
| Default severity | warning |
| Applies to | v3 |
| Requires | `refdata:liners` |
| MIG reference | 3.1.1 pos 00260 (NAD CF, list LINES agency 306); open question Q-V2-NAD-2 |

The container operator (NAD+CF) is a code from the SMDG Liner Code List (list LINES, agency 306; 3.1.1 pos 00260, §5.8.2). The code is looked up in the liner reference data the caller provides (requirement refdata:liners; the rule is skipped without it). Only codes sent with list LINES or agency 306 are checked. v2 is not checked: its NAD+CA carries a BIC, SCAC or agreed code (1131 172, 3055 20, 166 or ZZZ; 2.2.1 p. 28), not a liner code (Q-V2-NAD-2). The slot owner (NAD+GF) is not checked. Warning, as in README §11.4: new liners appear before the caller's copy is updated.

## Configuration

```json
{ "rules": { "BPL-EQD-007": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-EQD-007/pass-v3-listed-operator.edi`
- pass: `fixtures/rules/BPL-EQD-007/pass-v3-operator-list-absent-not-checked.edi`
- fail: `fixtures/rules/BPL-EQD-007/fail-v3-unlisted-operator-second-unit.edi`
- fail: `fixtures/rules/BPL-EQD-007/fail-v3-unlisted-operator.edi`
