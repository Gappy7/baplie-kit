---
"@baplie-kit/validate": minor
---

Add position and equipment rules: `BPL-POS-003` (bay parity vs length), `BPL-POS-004` (40' over
an occupied 20' position), `BPL-POS-005` (odd tier), `BPL-POS-006` (floating unit), `BPL-POS-007`
(same id at two positions), `BPL-POS-008` (blocked location holds a unit, v3), `BPL-EQD-002` (ISO
id format, v3), `BPL-EQD-003` (missing id on a full container), `BPL-EQD-004` (malformed
size-type), `BPL-EQD-005` (reefer data on a non-reefer type) and `BPL-EQD-006` (missing
full/empty indicator). Rules the MIG does not fully support default to warning.
