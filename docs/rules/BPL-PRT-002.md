<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-PRT-002 — Port of loading or discharge not a valid UN/LOCODE

| | |
|---|---|
| Default severity | error |
| Applies to | v2, v3 |
| Requires | `refdata:unlocode` |
| MIG reference | 3.1.1 pos 00340 (SG8 LOC 9, 11; 3225); 2.2.1 p. 22 (LOC 9, 11); UN/ECE Rec. 16; open question Q-LOC-9 |

The port of loading (LOC+9) and port of discharge (LOC+11) of each unit carry a UN/LOCODE (UN/ECE Rec. 16; 3.1.1 pos 00340, 2.2.1 p. 22), looked up in the reference data the caller provides (requirement refdata:unlocode; the rule is skipped without it). design §11.6 also asks for UN/LOCODE function 1 (sea port), but the MIG calls LOC+9 and LOC+11 a "place" (Q-LOC-9), so that part is the option requirePortFunction, off by default. In v2 a value not shaped like a UN/LOCODE is not reported (Q-V2-LOC-4). Optional discharge ports, final and original ports are not checked: they may be inland places.

## Options

| Option | Default | Description |
|---|---|---|
| `requirePortFunction` | `false` | Also report a known UN/LOCODE whose function field does not start with 1 (sea port). Off by default: the MIG says "place", not "port" (Q-LOC-9) |

## Configuration

```json
{ "rules": { "BPL-PRT-002": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-PRT-002/pass-v2-census-code-not-checked.edi`
- pass: `fixtures/rules/BPL-PRT-002/pass-v2-known-ports.edi`
- pass: `fixtures/rules/BPL-PRT-002/pass-v3-inland-place-by-default.edi`
- pass: `fixtures/rules/BPL-PRT-002/pass-v3-known-ports.edi`
- fail: `fixtures/rules/BPL-PRT-002/fail-v2-unknown-discharge-port.edi`
- fail: `fixtures/rules/BPL-PRT-002/fail-v3-unknown-discharge-port.edi`
- fail: `fixtures/rules/BPL-PRT-002/fail-v3-unknown-loading-port.edi`
