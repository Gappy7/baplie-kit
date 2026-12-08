<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-WGT-001 — Gross weight missing on full container

| | |
|---|---|
| Default severity | error |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00270 (MEA+AAE+AET/VGM), §5.11; 2.2.1 p. 18 (MEA mandatory in grp2) |

A full container needs a gross mass for stowage planning. In BAPLIE 2 MEA is mandatory in every equipment group (WT or VGM); in BAPLIE 3 it is MEA+AAE+AET (not verified) or MEA+AAE+VGM (verified). A verified mass alone counts as a gross weight. Only full containers (EQD+CN) are checked: empty containers, break-bulk and other equipment kinds are not, and a zero or implausible value is left to BPL-WGT-002.

## Configuration

```json
{ "rules": { "BPL-WGT-001": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-WGT-001/pass-v2-weight-present.edi`
- pass: `fixtures/rules/BPL-WGT-001/pass-v3-weight-present-or-empty.edi`
- fail: `fixtures/rules/BPL-WGT-001/fail-v2-full-without-weight.edi`
- fail: `fixtures/rules/BPL-WGT-001/fail-v3-full-without-weight.edi`
