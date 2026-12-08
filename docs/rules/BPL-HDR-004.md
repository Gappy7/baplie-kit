<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-HDR-004 — Terminal code not in the SMDG Terminal Code List for that port

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | `refdata:terminals` |
| MIG reference | 3.1.1 pos 00080 (NAD WZ, list TERMINALS), pos 00170 (LOC C519); 2.2.1 p. 9 (LOC C519); open question Q-V2-LOC-2 |

A terminal code sent with the port of departure or the next port of call (LOC C519, list TERMINALS agency 306) or as the departure terminal operator (NAD+WZ, list TERMINALS) must be in the SMDG Terminal Code List for that port's UN/LOCODE (3.1.1 pos 00080, pos 00170; 2.2.1 p. 9). The codes are looked up in the terminal reference data the caller provides (requirement refdata:terminals; the rule is skipped without it). A NAD+WZ code is checked against the port of departure and only when it is sent with list TERMINALS. Warning: the list is revised often and a new terminal may not be in the caller's copy.

## Configuration

```json
{ "rules": { "BPL-HDR-004": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-HDR-004/pass-v2-listed-terminal.edi`
- pass: `fixtures/rules/BPL-HDR-004/pass-v3-listed-terminals.edi`
- pass: `fixtures/rules/BPL-HDR-004/pass-v3-no-terminal.edi`
- fail: `fixtures/rules/BPL-HDR-004/fail-v2-unlisted-terminal.edi`
- fail: `fixtures/rules/BPL-HDR-004/fail-v3-terminal-of-other-port.edi`
- fail: `fixtures/rules/BPL-HDR-004/fail-v3-unlisted-departure-terminal.edi`
- fail: `fixtures/rules/BPL-HDR-004/fail-v3-unlisted-wz-operator.edi`
