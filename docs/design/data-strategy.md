# Data strategy

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

## 17. Data strategy: real public data

**Fact:** complete production BAPLIE files are commercially sensitive and are generally **not published** by carriers or terminals. `baplie-kit` therefore combines three layers of **real, publicly available data**:

### 17.1 Layer A — Real public BAPLIE messages and specs

| Source | What | Use |
|---|---|---|
| SMDG MIGs — BAPLIE 1.5, 2.2.1, 3.1.1 (smdg.org → Documents → EDIFACT MIGs → Ship Planning) | Official implementation guides with **example messages** and segment directories | Source of truth for grammar; examples → golden tests (store only if redistribution allowed; otherwise fetch at test time) |
| SMDG "Why BAPLIE 3" (2024) | Feature delta 2.x → 3.x | Conversion & docs |
| UNECE UNTDID directories D.95B, D.13B, D.15A (BAPLIE message & segment specs) | Official message structures, code lists (DE 3227, 6313, 6311, 8053…) | Generate qualifier tables |
| EdiFabric public BAPLIE SMDG 3.1 sample (support.edifabric.com / edifabric.com docs) + `EdiFabric/EDIFACT-Examples` (GitHub) | Real-format 3.1 sample incl. blocked location (`FTX+AGW…STOWLOC`) | Parser fixture |
| edi.jobisez.com BAPLIE sample (D.95B / `SMDG20`) | 2.x sample with empties, reefers (`45R1`), multiple locations | Parser fixture |
| c-point.be "BAPLIE for Barges" (PSA Antwerp guidelines, based on SMDG 2.0) | Sample message for barges | Parser fixture, edge cases |
| Open-source repos with BAPLIE test files (e.g. `ggilluk/EXCELEDI` tests, `VijayPuttarevaiah/stowcheck` samples) | Additional real-format fixtures | Only if license permits; otherwise link |

### 17.2 Layer B — Real reference data (open, machine-readable)

| Dataset | Access | Use |
|---|---|---|
| **UN/LOCODE** | UNECE downloads; `datasets/un-locode` (GitHub, CSV); datahub.io `core/un-locode` (auto-updated monthly) | Port validation, names, coordinates |
| **SMDG Terminal Code List** | `github.com/smdg-org/Terminal-Code-List` (CSV); datahub.io `core/smdg-master-terminal-facilities-list`; BIC Facility API | Terminal validation |
| **SMDG Liner Code List** | smdg.org (Excel download, versioned) | Operator validation |
| **SMDG code lists** HANDLING, STOWINS, ATTRIBUTES, STOWLOC, DGS attributes, VGM | smdg.org | BAPLIE 3 code validation |
| **IMDG Coded Variant List (CVL)** | NCB Hazcheck, free download (CSV, pipe-delimited), T&Cs apply | DG variant validation |
| **IMDG classes** | datahub.io `core/imo-imdg-codes` (ODC-PDDL) | DG class validation |
| **BIC codes / BoxTech** | bic-code.org API (registration required) | *Optional online* enrichment: owner lookup. Never required offline. |
| **AIS — vessel identities & movements** | Norwegian Coastal Administration open AIS (NLOD, no registration; real-time + download), NOAA MarineCadastre (US waters, 2009–2023 bulk), Danish Maritime Authority (conditions apply) | Real vessel names / IMO / call signs / dimensions / port calls for realistic synthetic voyages |

### 17.3 Layer C — Real vessel structures & real-derived cargo

| Dataset | What | Use |
|---|---|---|
| **OpenVesselDefinition** (TEDIVO, MIT) + public vessel library | JSON schema of container vessel structure: bays, rows, tiers, reefer plugs, weights, heights, LCG/TCG | Vessel-aware rules, 3D geometry |
| **DTU Data — Stowage Planning Benchmark** (Larsen & Pacino) | 3 vessel profiles + load lists | Realistic vessels + cargo for synth |
| **DTU Data — Master Planning, Slot Planning (incl. DG, Kebedow), k-shift (Roberti/Parreño) instances** | Academic instances | Cargo mixes, DG distributions |
| **RCSPPSuite** (ITU Copenhagen, Sivertsen/Reinhardt/Jensen) | Benchmark suite built from **anonymized authentic vessel and cargo data** | Most realistic cargo profiles available publicly |

### 17.4 Data pipeline

```yaml
# data/sources.yaml (excerpt)
- id: unlocode
  url: https://datahub.io/core/un-locode/...
  license: "verify"           # recorded per release
  redistribute: true|false    # decides whether output is committed
  sha256: …
  retrievedAt: 2026-…
  build: scripts/build-unlocode.ts   # → packages/core/src/refdata/generated/unlocode.json
```

- `pnpm data:fetch` downloads all sources into `data/raw/` and verifies checksums.
- `pnpm data:build` produces **compact, tree-shakable JSON** in `packages/core/src/refdata/generated` (e.g. UN/LOCODE reduced to port-function entries: code, name, country, coords).
- `data-refresh.yml` (monthly cron) opens a PR when a source changes, with a diff summary.
- **Every dataset's license is recorded and checked before committing derived data.** If redistribution isn't allowed, the package ships a fetch script instead of the data.
