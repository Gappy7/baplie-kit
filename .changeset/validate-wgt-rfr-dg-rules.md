---
"@baplie-kit/validate": minor
---

Add weight, reefer and dangerous goods rules: `BPL-WGT-001` (gross weight missing), `BPL-WGT-002`
(weight out of range), `BPL-WGT-004` (VGM vs gross deviation), `BPL-WGT-005` (weight vs
full/empty), `BPL-WGT-006` (heavy over light, info), `BPL-RFR-001` (set temperature missing, v3),
`BPL-RFR-002` (temperature out of range), `BPL-RFR-003` (FAH that looks like CEL), `BPL-DG-001`
(IMDG class), `BPL-DG-002` (UN number format) and `BPL-DG-005` (class 1 and 7, info). Thresholds
are rule options. Position rules now cite ISO 9711-1.
