<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-HDR-003 — Port of departure or next port not a valid UN/LOCODE

| | |
|---|---|
| Default severity | error |
| Applies to | v2, v3 |
| Requires | `refdata:unlocode` |
| MIG reference | 3.1.1 pos 00170 (LOC 5, 61; C517.3225); 2.2.1 p. 9 (LOC 5, 61); UN/ECE Rec. 16 |

The port of departure (LOC+5) and the next port of call (LOC+61) carry a UN/LOCODE (UN/ECE Rec. 16; 3.1.1 pos 00170, 2.2.1 p. 9). The code is looked up in the UN/LOCODE reference data, which the caller provides (requirement refdata:unlocode; the rule is skipped without it). Whether the code is a sea port (function 1) is not checked: the MIG says "place". In v2 a port may also be a US Census Schedule D/K code or an agreed code (3055 112 or ZZZ), and the model does not keep the agency (Q-V2-LOC-4): a v2 value not shaped like a UN/LOCODE is never reported.

## Configuration

```json
{ "rules": { "BPL-HDR-003": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-HDR-003/pass-v2-census-code-not-checked.edi`
- pass: `fixtures/rules/BPL-HDR-003/pass-v2-known-ports.edi`
- pass: `fixtures/rules/BPL-HDR-003/pass-v3-known-ports.edi`
- fail: `fixtures/rules/BPL-HDR-003/fail-v2-unknown-next-port.edi`
- fail: `fixtures/rules/BPL-HDR-003/fail-v3-unknown-departure.edi`
- fail: `fixtures/rules/BPL-HDR-003/fail-v3-unknown-next-port.edi`
