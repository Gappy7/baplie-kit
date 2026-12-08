---
"@baplie-kit/validate": minor
---

Add header, port and operator rules: `BPL-HDR-001` to `BPL-HDR-005`, `BPL-PRT-001` to
`BPL-PRT-003` and `BPL-EQD-007`. Rules that check codes need injected reference data: the new
`RefData` interface (`lookupUnlocode`, `lookupTerminal`, `lookupLiner`) is passed as
`validate(plan, { refdata })`; without it those rules are skipped with `BPL-VAL-001`. The
`refdata` option no longer accepts arbitrary named entries.
