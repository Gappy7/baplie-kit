<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-HDR-001 — Vessel identification missing

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00130 (TDT C222); 2.2.1 p. 7 (TDT C222) |

The vessel is identified in TDT C222: by IMO number (preferred) or call sign, plus the vessel name (3.1.1 pos 00130; 2.2.1 p. 7). The rule reports a plan that has none of IMO number, call sign and name. A TDT the parser could not map (a v2 id list ZZZ is kept unmapped, Q-V2-TDT-1) may hold the identification, so the rule stays silent then; the parser has already reported that segment.

## Configuration

```json
{ "rules": { "BPL-HDR-001": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-HDR-001/pass-v2-vessel-identified.edi`
- pass: `fixtures/rules/BPL-HDR-001/pass-v3-name-only.edi`
- pass: `fixtures/rules/BPL-HDR-001/pass-v3-vessel-identified.edi`
- fail: `fixtures/rules/BPL-HDR-001/fail-v2-vessel-missing.edi`
- fail: `fixtures/rules/BPL-HDR-001/fail-v3-vessel-missing.edi`
