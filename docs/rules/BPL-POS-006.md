<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-POS-006 — Floating unit: nothing listed below it in the stack

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 §5.3 (location semantics), §5.3.1; design §11.3; open question Q-LOC-6 |

A unit cannot float: the tier below it must be occupied or blocked. The MIG says that a location which is not listed is not thereby free (Q-LOC-6), so the rule only reports a gap inside what the message lists: a unit is reported when the stack has a listed lower tier in the same deck section (hold below tier 72, deck from 82) but nothing listed at the tier directly below it, in its own bay or in a neighbouring bay (a 40' unit may rest on two 20' stacks and the reverse). The lowest listed unit of a stack is never reported, so raised tank tops cannot cause findings. Tiers 72 to 80 (hold or deck, Q-LOC-2) and partial messages are skipped.

## Configuration

```json
{ "rules": { "BPL-POS-006": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-POS-006/pass-v2-contiguous-stack.edi`
- pass: `fixtures/rules/BPL-POS-006/pass-v3-contiguous-stacks.edi`
- pass: `fixtures/rules/BPL-POS-006/pass-v3-partial-message.edi`
- pass: `fixtures/rules/BPL-POS-006/pass-v3-raised-floor-and-forty-over-twenties.edi`
- fail: `fixtures/rules/BPL-POS-006/fail-v2-gap-in-hold.edi`
- fail: `fixtures/rules/BPL-POS-006/fail-v3-gap-in-hold.edi`
- fail: `fixtures/rules/BPL-POS-006/fail-v3-gap-on-deck.edi`
