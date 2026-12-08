<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# Validation rules

| Rule | Title | Severity | Applies to |
|---|---|---|---|
| [BPL-DG-001](BPL-DG-001.md) | Invalid IMDG class | error | v2, v3 |
| [BPL-DG-002](BPL-DG-002.md) | Invalid UN number format | error | v2, v3 |
| [BPL-DG-005](BPL-DG-005.md) | Explosives or radioactive material on board | info | v2, v3 |
| [BPL-EQD-001](BPL-EQD-001.md) | ISO 6346 check digit invalid | error | v2, v3 |
| [BPL-EQD-002](BPL-EQD-002.md) | ISO 6346 owner, category or serial format invalid | warning | v3 |
| [BPL-EQD-003](BPL-EQD-003.md) | Equipment id missing on occupied full container | warning | v2, v3 |
| [BPL-EQD-004](BPL-EQD-004.md) | Size-type code malformed | warning | v2, v3 |
| [BPL-EQD-005](BPL-EQD-005.md) | Reefer data on a non-reefer size-type | warning | v2, v3 |
| [BPL-EQD-006](BPL-EQD-006.md) | Full/empty indicator missing | warning | v2, v3 |
| [BPL-EQD-007](BPL-EQD-007.md) | Operator code not in the SMDG Liner Code List | warning | v3 |
| [BPL-HDR-001](BPL-HDR-001.md) | Vessel identification missing | warning | v2, v3 |
| [BPL-HDR-002](BPL-HDR-002.md) | IMO number check digit invalid | error | v2, v3 |
| [BPL-HDR-003](BPL-HDR-003.md) | Port of departure or next port not a valid UN/LOCODE | error | v2, v3 |
| [BPL-HDR-004](BPL-HDR-004.md) | Terminal code not in the SMDG Terminal Code List for that port | warning | v2, v3 |
| [BPL-HDR-005](BPL-HDR-005.md) | Dates impossible or in a format the MIG does not allow | warning | v2, v3 |
| [BPL-POS-002](BPL-POS-002.md) | Two equipment in the same cell | error | v2, v3 |
| [BPL-POS-003](BPL-POS-003.md) | Bay parity does not match unit length | warning | v2, v3 |
| [BPL-POS-004](BPL-POS-004.md) | 40' position overlaps an occupied 20' position | warning | v2, v3 |
| [BPL-POS-005](BPL-POS-005.md) | Odd tier number | warning | v2, v3 |
| [BPL-POS-006](BPL-POS-006.md) | Floating unit: nothing listed below it in the stack | warning | v2, v3 |
| [BPL-POS-007](BPL-POS-007.md) | Same equipment id at two positions | error | v2, v3 |
| [BPL-POS-008](BPL-POS-008.md) | Blocked location is occupied | warning | v3 |
| [BPL-PRT-001](BPL-PRT-001.md) | Port of loading or discharge missing | warning | v2, v3 |
| [BPL-PRT-002](BPL-PRT-002.md) | Port of loading or discharge not a valid UN/LOCODE | error | v2, v3 |
| [BPL-PRT-003](BPL-PRT-003.md) | Port of discharge equals the current port | warning | v2, v3 |
| [BPL-RFR-001](BPL-RFR-001.md) | Set temperature missing on active reefer | warning | v3 |
| [BPL-RFR-002](BPL-RFR-002.md) | Reefer temperature outside plausible range | warning | v2, v3 |
| [BPL-RFR-003](BPL-RFR-003.md) | Fahrenheit value that looks like Celsius | warning | v2, v3 |
| [BPL-WGT-001](BPL-WGT-001.md) | Gross weight missing on full container | error | v2, v3 |
| [BPL-WGT-002](BPL-WGT-002.md) | Weight out of plausible range | warning | v2, v3 |
| [BPL-WGT-003](BPL-WGT-003.md) | VGM missing on full export container | error | v3 |
| [BPL-WGT-004](BPL-WGT-004.md) | VGM deviates from declared gross weight | warning | v2, v3 |
| [BPL-WGT-005](BPL-WGT-005.md) | Weight inconsistent with full/empty indicator | warning | v2, v3 |
| [BPL-WGT-006](BPL-WGT-006.md) | Heavy unit stowed over a much lighter one | info | v2, v3 |

Engine diagnostics (not configurable): `BPL-VAL-001` (info) a rule was skipped because a requirement such as reference data was not provided; `BPL-VAL-002` (error) a rule threw while running.
