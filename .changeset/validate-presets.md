---
"@baplie-kit/validate": minor
---

Add the `recommended` and `strict` presets (`PRESETS`, `STRICT_RULES`, `withPreset`). `strict`
raises industry conventions (`BPL-POS-003` to `BPL-POS-006`, `BPL-EQD-002`, `BPL-EQD-004`) and an
operational requirement (`BPL-PRT-001`) from warning to error; configurable heuristics are never
included. Explicit rule entries in the config still win.

Node 20 is no longer supported: `engines` is `>=22`.
