# Validation rules catalog

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

## 11. Validation rules catalog

Each rule = one module exporting metadata + a pure function. Docs in `docs/rules/` are **generated** from metadata.

```ts
export const rule: Rule = {
  id: "BPL-POS-002",
  title: "Two equipment in the same cell",
  severity: "error",
  appliesTo: ["2.x", "3.x"],
  requires: [],                         // e.g. ["vessel"] for vessel-aware rules
  migRef: "…",
  explanation: "Two containers cannot physically occupy the same slot; usually a keying error or a stale position after a restow.",
  check(ctx) { /* returns Diagnostic[] */ },
};
```

Rules are configurable (`.bapliekitrc.json`: enable/disable, severity override, per-rule options) — ESLint-style.

### 11.1 Syntax & envelope — `BPL-SYN-*`
| ID | Check | Sev |
|---|---|---|
| SYN-001 | Unparseable segment / illegal characters for declared charset | error |
| SYN-002 | `UNT` segment count mismatch | error |
| SYN-003 | `UNZ` message count / control reference mismatch | error |
| SYN-004 | `UNH`/`UNT` reference mismatch | error |
| SYN-005 | Mandatory segment missing per MIG (BGM, DTM, TDT, …) | error |
| SYN-006 | Segment out of MIG order / wrong group nesting | error |
| SYN-007 | Unknown segment or qualifier (kept as unmapped) | info |
| SYN-008 | Message version not identifiable | warning |
| SYN-009 | Known variant accepted (non-reference form seen in MIG examples, mapped as documented in ADR 0003 §7) | info |
| SYN-010 | Additional message in the interchange not mapped (`parseBaplie` maps the first) | warning |

### 11.2 Header & voyage — `BPL-HDR-*`
| ID | Check | Sev |
|---|---|---|
| HDR-001 | Vessel identification missing (no IMO / call sign / name) | warning |
| HDR-002 | IMO number check digit invalid | error |
| HDR-003 | Port of departure / next port not a valid UN/LOCODE | error |
| HDR-004 | Terminal code not in SMDG TCL for that UN/LOCODE | warning |
| HDR-005 | Dates impossible (ETA before ETD, invalid format qualifiers) | warning |

### 11.3 Positions — `BPL-POS-*`
| ID | Check | Sev |
|---|---|---|
| POS-001 | Position format invalid (not 6/7 digits, non-numeric) | error |
| POS-002 | Two equipment in the same cell (excluding legit multi-equipment: platforms, bundles) | error |
| POS-003 | Bay parity vs length (20' in even bay / 40' in odd bay) | warning |
| POS-004 | 40' position overlaps an occupied 20' position in either odd bay, **same row/tier** (and vice versa) | warning |
| POS-005 | Odd tier number | warning |
| POS-006 | Floating container: occupied tier with empty tier below in same stack (above first tier) | warning |
| POS-007 | Same container number at two positions | error |
| POS-008 | Location declared blocked but occupied (v3) | warning |

### 11.4 Equipment — `BPL-EQD-*`
| ID | Check | Sev |
|---|---|---|
| EQD-001 | ISO 6346 check digit invalid | error |
| EQD-002 | Owner/category format invalid (`[A-Z]{3}[UJZR]`, v3 ids declared ISO) | warning |
| EQD-003 | Missing equipment ID on occupied full container | warning |
| EQD-004 | Malformed ISO size-type code (format only, no code list yet) | warning |
| EQD-005 | Reefer data on a non-reefer type (`R*` without data is legitimate: dry/unplugged reefer) | warning |
| EQD-006 | Full/empty indicator missing | warning |
| EQD-007 | Operator code not in SMDG Liner Code List | warning |

### 11.5 Weights — `BPL-WGT-*`
| ID | Check | Sev |
|---|---|---|
| WGT-001 | Gross weight missing on full container | error |
| WGT-002 | Weight out of plausible range (above ISO 668 max gross; below a configurable tare floor per length) | warning |
| WGT-003 | VGM missing on full export container (3.x) | error |
| WGT-004 | VGM vs declared gross weight deviation beyond threshold | warning |
| WGT-005 | Empty container with cargo-like weight / full container at its declared tare (v3) | warning |
| WGT-006 | Heavy-over-light stacking anomaly on adjacent tiers (configurable ratio and excess) | info |

### 11.6 Ports — `BPL-PRT-*`
| ID | Check | Sev |
|---|---|---|
| PRT-001 | POL / POD missing | error |
| PRT-002 | POL/POD not a valid UN/LOCODE (or not function "1" = port) | error |
| PRT-003 | POD equals current port in a departure BAPLIE (should have been discharged) | warning |
| PRT-004 | Overstow risk: container for a later POD stowed **below** a container for an earlier POD in the same stack (requires rotation input) | warning |

### 11.7 Reefer — `BPL-RFR-*`
| ID | Check | Sev |
|---|---|---|
| RFR-001 | Set temperature missing on active reefer (none of set point, range or `-999`; v3 only) | warning |
| RFR-002 | Set temperature outside plausible range (e.g. < −70 °C or > +40 °C) | warning |
| RFR-003 | Unit inconsistency (FAH values below a configurable floor that look like CEL) | warning |
| RFR-004 | Reefer in slot without plug (**vessel-aware**) | error |

### 11.8 Dangerous goods — `BPL-DG-*`
| ID | Check | Sev |
|---|---|---|
| DG-001 | IMDG class format invalid / unknown class | error |
| DG-002 | UN number format invalid (4 digits) | error |
| DG-003 | UN number requires a CVL variant but none given (3.x) | warning |
| DG-004 | CVL variant unknown for that UN number | error |
| DG-005 | Class 1 / 7 present → info flag for special handling | info |
| DG-1xx | **Segregation** (experimental, opt-in, requires licensed IMDG data) | — |

### 11.9 Out-of-gauge — `BPL-OOG-*`
| ID | Check | Sev |
|---|---|---|
| OOG-001 | OOG dimensions on non-open/flat type without justification | warning |
| OOG-002 | Over-width container with occupied adjacent slot that should be blocked | warning |
| OOG-003 | Over-height with occupied slot above | warning |

### 11.10 Vessel-aware — `BPL-VSL-*` (requires an OpenVesselDefinition file)
| ID | Check | Sev |
|---|---|---|
| VSL-001 | Position does not exist on this vessel | error |
| VSL-002 | Stack weight exceeds limit | error |
| VSL-003 | Stack height exceeds max height | error |
| VSL-004 | Reefer plug limit exceeded | error |
| VSL-005 | 45' in a position not allowed for 45' | error |

### 11.11 Cross-file — `BPL-X-*` (diff context)
| ID | Check | Sev |
|---|---|---|
| X-001 | Container present in arrival and departure with different weight/POD without explanation | warning |
| X-002 | Container disappeared but POD ≠ current port (unexpected discharge) | warning |
| X-003 | Container moved within vessel (restow) — reported | info |
