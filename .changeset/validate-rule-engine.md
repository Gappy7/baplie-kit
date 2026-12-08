---
"@baplie-kit/validate": minor
---

Add the rule engine: `validate(plan, options)` returns sorted diagnostics plus a summary,
`resolveConfig` validates a `.bapliekitrc.json` object (enable/disable, severity, options), and
rules declare the references they need and are skipped with `BPL-VAL-001` when missing. Ships
`BPL-EQD-001` (ISO 6346 check digit), `BPL-POS-002` (two units in one cell) and `BPL-WGT-003`
(missing VGM on full export containers, BAPLIE 3). Rule docs are generated into `docs/rules/`.
