---
"@baplie-kit/validate": minor
---

Add the `recommended` and `strict` presets (`PRESETS`, `STRICT_RULES`, `withPreset`). `strict`
raises the ISO 9711-1 position convention rules (`BPL-POS-003` to `BPL-POS-006`) and `BPL-EQD-002`
from warning to error; explicit rule entries in the config still win.
