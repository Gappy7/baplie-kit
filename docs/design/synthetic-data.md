# Synthetic plan generator and mutation engine

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

## 18. Synthetic plan generator & mutation engine

### 18.1 Generator (`tools/synth`, private)

Produces **realistic, valid** BAPLIEs (2.2.1 and 3.1) from real inputs:

```
real vessel structure (OVD / DTU / RCSPP)
  + real vessel identity (AIS: name, IMO, call sign)
  + real rotation (UN/LOCODE ports actually called, from AIS port calls)
  + real-derived cargo mix (benchmark load lists: sizes, weights, reefer/DG ratios)
  + fictional operators (codes absent from SMDG LCL), real terminals (SMDG TCL), real DG variants (CVL)
  → stowage heuristic (POD-ordered, weight-ordered, reefer-to-plug, 20/40 parity)
  → BAPLIE writer → .edi  (+ ground-truth JSON)
```

- Deterministic with `--seed`.
- Container numbers: **invented owner prefixes** (`SYNU`, `KITU`, `DMYU`, `TSTU`, `GENU`, never a
  real BIC owner code) + random serial + **correct check digit**, marked as synthetic in the
  ground-truth JSON. Operator codes are fictional too (`XKA`…`XKJ`), so no real company appears.
- Output used for: viewer demos, performance tests (up to 24 000 TEU), round-trip tests.

```bash
pnpm synth --vessel data/vessels/ovd-sample.json --rotation CNSHA,SGSIN,NLRTM,DEHAM \
  --fill 0.85 --reefer 0.08 --dg 0.04 --version 3.1 --seed 42 > demo.edi
```

### 18.2 Mutation engine

Takes a valid plan and injects **one known defect** per output, producing labeled fixtures:

```
fixtures/mutations/BPL-POS-002/seed42-case03.edi
fixtures/mutations/BPL-POS-002/seed42-case03.expected.json   # [{ruleId, position, equipmentId}]
```

Mutators: flip check digit, duplicate cell, 40' into odd bay, drop VGM, reefer without temp, invalid UN/LOCODE, CVL variant missing, UNT count off, floating container, overstow…

This yields a **public benchmark of labeled defective BAPLIEs** — useful to the whole community to test any BAPLIE validator (precision/recall per rule).
