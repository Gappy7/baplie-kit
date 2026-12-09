<div align="center">

# baplie-kit

**Open-source, local-first toolkit for container vessel stowage plans (UN/EDIFACT BAPLIE).**
Parse · Validate · Diff · Visualize in 3D · Query with AI agents

`TypeScript` · `Zero-upload (runs 100% client-side)` · `SMDG BAPLIE 2.2.1 & 3.1` · `CLI` · `MCP server` · `Agent Skill`

> ⚠️ Name not final — check availability on npm / GitHub / PyPI before first publish.

</div>

---

## Table of contents

1. [What is BAPLIE?](#1-what-is-baplie)
2. [Why this project exists](#2-why-this-project-exists)
3. [Prior art & positioning](#3-prior-art--positioning)
4. [Features](#4-features)
5. [Quick start (target UX)](#5-quick-start-target-ux)
6. [Architecture](#6-architecture)
7. [Repository layout](#7-repository-layout)
8. [Domain primer](#8-domain-primer)
9. [Canonical data model](#9-canonical-data-model)
10. [Parser specification](#10-parser-specification)
11. [Validation rules catalog](#11-validation-rules-catalog)
12. [Diff engine](#12-diff-engine)
13. [CLI specification](#13-cli-specification)
14. [3D / 2D viewer](#14-3d--2d-viewer)
15. [MCP server](#15-mcp-server)
16. [Agent Skill](#16-agent-skill)
17. [Data strategy: real public data](#17-data-strategy-real-public-data)
18. [Synthetic plan generator & mutation engine](#18-synthetic-plan-generator--mutation-engine)
19. [Testing strategy](#19-testing-strategy)
20. [Tooling, conventions & CI](#20-tooling-conventions--ci)
21. [Roadmap & milestones](#21-roadmap--milestones)
22. [Implementation guide for contributors and coding agents](#22-implementation-guide-for-contributors-and-coding-agents)
23. [Security & privacy](#23-security--privacy)
24. [Licensing of code and data](#24-licensing-of-code-and-data)
25. [Disclaimer](#25-disclaimer)
26. [References](#26-references)

---

## 1. What is BAPLIE?

**BAPLIE** (*Bayplan/stowage plan occupied and empty locations message*) is the UN/EDIFACT message that describes **where every container sits on board a container vessel**, together with its key attributes: container number, ISO size-type, gross weight / VGM, port of loading, port of discharge, reefer settings, dangerous goods, out-of-gauge dimensions, handling instructions.

It is exchanged between **shipping lines, vessel planners and container terminals** at every port call:

- **Arrival BAPLIE** — what is on board when the vessel arrives (input for terminal discharge/load planning).
- **Departure / Final BAPLIE** — what is on board when the vessel leaves (handed over to the next port).
- **Draft / partial BAPLIE** — intermediate planning states.

The message is standardized by UN/CEFACT, and its **implementation guidelines (MIG)** are maintained by the **SMDG** (User Group for Shipping Lines and Container Terminals). The two versions in widespread use are:

| Version | UN/EDIFACT directory | `UNH` association code | Status |
|---|---|---|---|
| BAPLIE **2.2.1** (2.x family) | D.95B | `SMDG22` (2.x variants: `SMDG20`, `SMDG21`, …) | Legacy but still very common |
| BAPLIE **3.1.1** (3.x family) | D.13B | `SMDG31` (3.0: `SMDG30`) | Recommended by SMDG; adds SOLAS VGM, SMDG code lists, structured handling |

> The **only source of truth** for segment semantics is the official SMDG MIG of each version (see [References](#26-references)). This README summarizes; the MIG decides.

---

## 2. Why this project exists

- **No open-source BAPLIE toolkit exists.** Generic EDIFACT parsers stop at the segment level. Visualization and validation tools are proprietary SaaS or desktop software.
- **Stowage data is commercially sensitive.** Uploading plans to third-party SaaS is a real concern. `baplie-kit` parses and renders **entirely in the browser / locally**: no file ever leaves the machine.
- **Bad BAPLIEs are expensive.** A wrong check digit, two boxes in one cell, a missing VGM or a reefer without set-point surfaces later as a rehandle, an idle crane, or a lost box.
- **Agents need domain tools.** LLM agents can't reliably read a 5 000-segment EDIFACT file. A typed model + MCP tools lets them answer *"how many reefers discharge in Rotterdam and in which bays?"* exactly.
- **BAPLIE 3.x adoption is slow**, partly because tooling is scarce. A free, correct, well-tested 2.x ↔ 3.x-aware toolkit helps.

---

## 3. Prior art & positioning

| Project | Type | License | Scope | Gap filled by baplie-kit |
|---|---|---|---|---|
| BAPLIE Viewer Online (TEDIVO) | SaaS | Proprietary | View, analyze, convert, merge BAPLIEs | Open source, local-first, scriptable, agent-ready |
| MACS3 / StowMan | Desktop / onboard | Proprietary | Loading computer, stowage | Not a loading computer — complementary |
| EdiFabric | .NET SDK | Commercial | Generic EDIFACT incl. BAPLIE schemas | Domain semantics, validation, viewer |
| `pydifact` | Python lib | MIT | Generic EDIFACT tokenizer/serializer | BAPLIE semantics, typed model |
| `EXCELEDI` | TS lib | (check) | EDI ↔ Excel for D.95B container messages incl. BAPLIE | Validation, 3.1, 3D, diff |
| `stowcheck` | Java / Spring Boot service | (not stated) | BAPLIE 2.2.1 validation service | 3.1 support, client-side, viewer, MCP, library form |
| `OpenVesselDefinition` (TEDIVO) | JSON Schema | MIT | Vessel structure (bays/rows/tiers/reefer plugs/weights) | **Consumed** by baplie-kit for vessel-aware rules and 3D geometry |
| `python-stdnum`, `freightid` | Libs | various | ISO 6346 check digit etc. | Re-implemented (tiny) in TS, or reused |

**Positioning:** *"The open-source, local-first BAPLIE toolkit: a correct parser, an explainable validator, a diff engine, a 3D viewer, and first-class AI-agent integration."*

---

## 4. Features

Scope is deliberately small for v0.1: **correctness first**. A simple tool that parses real-world files correctly beats a broad one that gets a segment wrong.

### v0.1 (MVP) — "parse, validate, see"
- ✅ Parse **BAPLIE 2.2.1 (D.95B)** and **BAPLIE 3.1.x (D.13B)** into one **canonical typed model**
- ✅ Every model object keeps its raw segment + source position (line/column/segment index)
- ✅ **Validator** with stable rule IDs, severities, MIG references and human explanations (families SYN, HDR, POS, EQD, WGT, PRT, RFR, DG-001…005)
- ✅ **CLI**: `validate`, `inspect`, `summary`, `export` (JSON/CSV), SARIF output for CI
- ✅ **Viewer** (static web app): drag & drop, **2D bay plan** (what planners actually use) + **3D vessel** (the showcase), filters, diagnostics panel
- ✅ **Real public reference data**: UN/LOCODE, SMDG terminal & liner codes, IMDG classes
- ✅ **Synthetic realistic plan generator** + **mutation engine** (internal dev tool) producing labeled invalid fixtures

### v0.2
- **Diff** arrival vs departure (CLI + viewer overlay)
- **MCP server** (stdio) and **Agent Skill**
- IMDG Coded Variant List checks (DG-003/004), OOG rules
- Multi-OS CI matrix and performance budgets

### Later
- Vessel-aware validation with **OpenVesselDefinition** (slot existence, reefer plugs, stack weights, max heights)
- AIS-derived real vessel identities and rotations for the generator
- BAPLIE **writer** (model → EDIFACT) and 2.2.1 ↔ 3.1 **conversion** (lossy mappings explicitly reported)
- MOVINS, COPRAR, CODECO, COARRI parsers on the same core
- DG segregation checks (requires a properly licensed IMDG data source — see §17)
- Python bindings (via a thin wrapper or a port of `core`)
- VS Code extension (syntax highlighting + inline diagnostics for `.edi` BAPLIE files)

---

## 5. Quick start (target UX)

```bash
# CLI
npx baplie-kit validate ./arrival.edi
npx baplie-kit validate ./arrival.edi --format sarif > results.sarif
npx baplie-kit validate ./arrival.edi --preset strict --fail-on warning
cat arrival.edi | npx baplie-kit validate -
npx baplie-kit inspect ./arrival.edi
npx baplie-kit summary ./arrival.edi --by pod,type
npx baplie-kit export ./arrival.edi --format csv > containers.csv
# diff: v0.2

# Library
npm i @baplie-kit/core @baplie-kit/validate
```

```ts
import { parseBaplie } from "@baplie-kit/core";
import { validate } from "@baplie-kit/validate";

const plan = parseBaplie(await fs.readFile("arrival.edi", "latin1"));
const report = validate(plan, { vessel: ovdJson /* optional */ });

for (const d of report.diagnostics) {
  console.log(`${d.severity} ${d.ruleId} @ ${d.location?.position ?? "-"}: ${d.message}`);
}
```

MCP server and Agent Skill arrive in v0.2 (see §15–16).

Viewer: open the hosted static site (or `pnpm --filter viewer dev`), drop a `.edi` file. **Nothing is uploaded.**

---

## 6. Architecture

Start with **4 packages**; split further only when a real need appears (separate release cadence, heavy optional dependency, external demand).

```
                 ┌──────────────────────────────────────────────────┐
  .edi bytes ───▶│ @baplie-kit/core                                 │
                 │  edifact/   syntax: UNA/UNB/UNH, separators,     │
                 │             release char, charsets, segments     │
                 │  baplie/    version detection → v2 / v3 mappers  │
                 │             → canonical StowagePlan model        │
                 │  query/     filters, summaries, pivots           │
                 │  refdata/   generated reference data (subpath    │
                 │             export, tree-shakable)               │
                 └───────────────────────┬──────────────────────────┘
                                         │
                 ┌───────────────────────▼──────────────────────────┐
                 │ @baplie-kit/validate   rules engine + rules/     │
                 └───────────┬───────────────────────┬──────────────┘
                             │                       │
               ┌─────────────▼──────────┐  ┌─────────▼──────────────────┐
               │ baplie-kit (cli, Node) │  │ viewer (private, static)   │
               │ text / JSON / CSV /    │  │ Web Worker parsing,        │
               │ SARIF                  │  │ 2D bay plan + 3D (R3F)     │
               └────────────────────────┘  └────────────────────────────┘

  tools/synth (private)  ← realistic generator + mutation engine (§18)
  v0.2+: diff/ module in core, @baplie-kit/mcp, skills/baplie
  later: vessel-aware rules (OpenVesselDefinition) — module first, package if it grows
```

Design principles:

1. **Layered inside the package**: syntax (`edifact/`) ≠ semantics (`baplie/`) ≠ rules (`validate`) ≠ presentation. Module boundaries are enforced with lint rules (no import from `baplie/` into `edifact/`), so splitting into packages later is mechanical.
2. **Isomorphic core**: `core` and `validate` run in **Node and browser** with **zero runtime dependencies** (no `fs`, no `Buffer`; accept `string | Uint8Array`).
3. **Never throw on bad input**: parsing always returns a model **plus** diagnostics. A malformed file must still be viewable as far as possible.
4. **Traceability**: every model object keeps a `source` span → diagnostics point to exact segment / line / column.
5. **Determinism**: same input → same output, byte for byte (stable ordering, no `Date.now()` in core).
6. **Explicit over clever**: version differences are handled in separate mappers (`v2/`, `v3/`), not by a single heuristic parser.

---

## 7. Repository layout

```
baplie-kit/
├── packages/
│   ├── core/                 # @baplie-kit/core (published)
│   │   └── src/
│   │       ├── edifact/      # tokenizer, envelope, charsets
│   │       ├── baplie/       # detect.ts, model.ts, v2/, v3/, position.ts, sizetype.ts
│   │       ├── query/        # filters, summaries
│   │       └── refdata/      # generated/ (do not edit) + lookup helpers
│   ├── validate/             # @baplie-kit/validate (published): engine + rules/<family>/
│   ├── cli/                  # baplie-kit (published binary)
│   └── viewer/               # private: Vite + React + React Three Fiber
├── tools/
│   └── synth/                # private: realistic generator + mutation engine
├── data/
│   ├── sources.yaml          # manifest of every external dataset (url, license, sha256, date)
│   ├── raw/                  # downloaded originals (gitignored unless license allows)
│   └── scripts/              # fetch + build → packages/core/src/refdata/generated
├── fixtures/
│   ├── public/               # publicly available sample messages (only if redistributable)
│   ├── synth/                # generated realistic plans (seeded, reproducible)
│   ├── mutations/            # labeled invalid plans: <rule-id>/<case>.edi + expected.json
│   └── golden/               # expected parser outputs (snapshot JSON)
├── docs/
│   ├── mig/                  # condensed MIG excerpts in Markdown (read these, not the PDFs)
│   ├── rules/                # generated from rule metadata
│   └── adr/                  # architecture decision records
├── .github/                  # workflows, templates, CODEOWNERS, dependabot
└── README.md
```

---

## 8. Domain primer

### 8.1 Stowage position (Bay / Row / Tier)

Positions are encoded **`BBBRRTT`** (7 digits, ISO 9711 format, used in `LOC+147`):

| Part | Meaning | Convention |
|---|---|---|
| `BBB` | Bay (fore → aft) | **Odd** bays = 20' slots (001, 003, 005…). **Even** bays = 40'/45' positions spanning two odd bays (002 = 001 + 003). |
| `RR` | Row (athwartships) | `00` = centerline (if odd number of rows); **odd** rows to **starboard**, **even** rows to **port**, increasing outward. |
| `TT` | Tier (vertical) | **Even** numbers. In hold typically `02, 04, 06…`; on deck typically from `80` or `82` upward (see SMDG recommendation on tier numbering). |

Example: `0200688` → bay 020 (40' position over bays 019+021), row 06 (port side), tier 88 (on deck).

Wikipedia and many tools show the 6-digit `BBRRTT` legacy form; the parser accepts both and normalizes to 7 digits.

### 8.2 Container identification (ISO 6346)

`SUDU1234569` = owner code `SUD` + category `U` + serial `123456` + check digit `9`.
Check digit: letters map to values (A=10, skipping multiples of 11 → B=12…), weights `2^i`, sum mod 11, mod 10. BAPLIE also carries **non-ISO** equipment numbers (SMDG has a recommendation for these): the validator must distinguish *invalid ISO* from *declared non-ISO*.

### 8.3 Size-type codes (ISO 6346)

4 characters, e.g. `22G1`, `42G1`, `45G1`, `45R1`, `L5G1`, `22T6`:
- 1st char: length (`2` = 20', `4` = 40', `L` = 45', …)
- 2nd char: height/width (`2` = 8'6", `5` = 9'6" high cube, …)
- 3rd–4th: type group + detail (`G` general, `R` reefer, `U` open top, `P` platform/flat, `T` tank…)

Length must be consistent with bay parity (20' in odd bay, 40'/45' in even bay — with known exceptions handled by vessel definitions).

### 8.4 Weights and VGM

Since **1 July 2016**, SOLAS chapter VI regulation 2 requires a **Verified Gross Mass (VGM)** for packed export containers. BAPLIE 3.1 transmits it explicitly (`MEA` with VGM qualifiers); 2.x carries gross weight (`MEA+WT`).

### 8.5 Reefers, dangerous goods, OOG

- **Reefer**: set temperature (`TMP`), optionally range (`RNG`), must be stowed in plug-equipped slots (vessel-aware rule).
- **Dangerous goods**: `DGS` segment (IMDG class, UN number, …). BAPLIE 3 uses the **IMDG Coded Variant List** (free, published by NCB Hazcheck in partnership with SMDG) to disambiguate UN numbers with several variants.
- **Out of gauge**: `DIM` segments for over-length/width/height, which may block adjacent slots.

### 8.6 Ports and parties

- Ports: **UN/LOCODE** (`FRLEH`, `BEANR`, `NLRTM`…), optionally refined with **SMDG Terminal Codes** (child codes of a UN/LOCODE).
- Carriers/operators: **SMDG Liner Code List** (`NAD+CF+HLC:LINES:306`).

---

## 9. Canonical data model

One model for all BAPLIE versions; version-specific data lives in `extensions`. The types are
the reference: [`packages/core/src/baplie/model.ts`](packages/core/src/baplie/model.ts), exported
from `@baplie-kit/core`. The reasoning, and what differs from earlier drafts of this section, is in
[ADR 0003](docs/adr/0003-canonical-model-and-mappers.md). In short:

- `StowagePlan` = `meta` (version `family`, `directory`, `scope` full/partial, `stage`
  draft/final, interchange), `voyage` (vessel, voyage numbers, ports, `DateValue` dates),
  `locations[]`, `source`, `extensions` (incl. `unmapped`). Diagnostics are returned next to the
  plan, not inside it: `parseBaplie(input, options) → { plan, diagnostics }`.
- `StowageLocation` = one per distinct position (a cell declared twice is merged and every
  originating group is kept in `sourceGroups`), `status` occupied/empty/blocked, `blockReason`,
  `equipment[]` (0..9 units, in message order).
- `Equipment` = id and `idKind` (`iso6346` / `non-iso` / `tbn` / `breakbulk` / `missing`), size
  type, weights (`grossKg`, `vgmKg`, `tareKg`), ports, `reefer` (first instance = default setting,
  full `schedule`), `dangerousGoods[]`, `oog` (value + unit per side), handling, booking refs.
- Dates are `DateValue { raw, format, iso? }`: `iso` only for 4-digit years, no century is guessed.
- Positions are normalised to `BBBRRTT` (`iso9711`); `deck` is `unknown` for tiers 72–80 until
  vessel-aware support exists.
- Anything the parser cannot trace to a MIG goes to `extensions.unmapped` (raw segment, group
  path, reason) with a diagnostic; accepted example variants give `BPL-SYN-009`.

---

## 10. Parser specification

### 10.1 Syntax layer (`core/src/edifact`)

- `UNA` service string advice: custom separators (component `:`, data `+`, decimal `.`/`,`, release `?`, repetition, segment terminator `'`). Default separators when absent.
- Release character handling (`?+`, `?:`, `?'`, `??`).
- Tolerate **CR/LF**, wrapped lines, trailing whitespace, BOM, missing final terminator (diagnostic, not crash).
- Charsets: syntax identifiers `UNOA`, `UNOB`, `UNOC` (ISO 8859-1), `UNOY` (UTF-8). Input as `Uint8Array` → decode per `UNB`; fallback latin1 + diagnostic.
- Envelope: `UNB/UNZ`, `UNG/UNE` (optional), `UNH/UNT`; control counts and references checked (`UNT` segment count, `UNZ` message count, matching refs).
- Output: `Segment { tag, elements: string[][], span }` — elements as component arrays, original text preserved.
- Performance target: **≥ 25 MB/s** for full tokenize; the streaming iterator avoids retaining segments for large files. A 20 000-container BAPLIE parses in < 300 ms.
- Streaming API (`iterSegments`) for very large files and Web Workers.

### 10.2 Version detection (`core/src/baplie/detect.ts`)

From `UNH` S009: message type `BAPLIE`, version `D`, release `95B`/`13B`, association code `SMDG2x`/`SMDG3x`. If inconsistent/missing → heuristics (presence of `UNS`, `CNT`, segment group shapes) + `warning`.

### 10.3 Semantic mappers (`core/src/baplie/v2`, `v3`)

- Implement the **segment group trees from the MIGs** as explicit grammars (table-driven state machines), not ad-hoc lookahead.
- Every qualifier used (`LOC+147/9/11/83/…`, `MEA+WT/VGM…`, `NAD+CA/CF…`, `EQD+CN…`, `FTX+AAA/HAN/AGW…`, `RFF+BM/BN…`, `TMP+2`, `DGS+IMD`, `DIM+…`) is mapped through a **qualifier table** with MIG references in comments.
- Unknown segments/qualifiers are **kept** in `extensions.unmapped` with a `info` diagnostic — never dropped silently.
- Units normalized (KGM/LBR → kg, CEL/FAH kept with unit, CMT/INH kept with unit).

> ⚠️ Do not guess semantics. If a qualifier's meaning cannot be traced to a MIG or UN/EDIFACT code list, map it to `unmapped` and open an issue.

---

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

---

## 12. Diff engine (v0.2)

`diff(a, b, { currentPort? })` → typed changeset:

- `discharged` (in A, not in B), `loaded` (in B, not in A)
- `restowed` (same ID, different position), `shifted` (same position, different ID)
- `changed` (same ID & position; field-level changes: weight, POD, reefer temp, DG, handling)
- `unmatched` (no ID: matched by position + attributes, flagged as heuristic)

Matching key: equipment ID; fallback to position. Output: JSON, Markdown summary, and viewer overlay (green = loaded, red = discharged, amber = restowed).

---

## 13. CLI specification

```
baplie-kit <command> [options]

Commands
  validate <file...>   Parser and rule diagnostics ("-" reads stdin)
  inspect <file>       Header, counts and parser anomalies
  summary <file>       Unit and TEU counts grouped by --by pod,pol,type,operator,status,bay,deck
  export <file>        One row per unit: --format json|csv [--fields id,pod,...]

Options
  --format <fmt>       validate: text|json|sarif · inspect, summary: text|json · export: json|csv
  --config <path>      Config file (default: nearest .bapliekitrc.json from the current directory up)
  --preset <name>      recommended (default) | strict
  --fail-on <level>    error (default) | warning | never
  --verbose            Also show infos (text)
  --quiet              Only errors (text)
  --by <keys>          summary grouping keys (default pod,type)
  --fields <names>     export columns
  --color, --no-color  Force or disable ANSI colors
  -V, --version · -h, --help
```

Not yet available: `diff` (v0.2, `--current-port`), `query`, `convert`, `refdata --info`
(`refdata` arrives with M4; until then rules that need it are skipped with an info
`BPL-VAL-001`), `--vessel`, `--rotation`, `ndjson` export.

**`validate`.** Parser (`BPL-SYN-*`) and rule diagnostics are merged and sorted by position in the
file. Text output is grouped by file: `line:column severity rule-id position equipment message`,
then a summary line. Infos (including `BPL-VAL-001` notices) are hidden unless `--verbose`. JSON
and SARIF always contain every diagnostic. Paths are relative to the working directory with `/`
separators; stdin is `<stdin>`.

**Config and presets.** `.bapliekitrc.json` is `{ "rules": { "BPL-WGT-006": "off", ... } }`
(ADR 0004 §3). `--preset strict` = industry conventions + operational requirements, raised to errors: ISO 9711-1
positions (`BPL-POS-003` to `BPL-POS-006`), ISO 6346 id and size-type formats (`BPL-EQD-002`,
`BPL-EQD-004`) and ports of loading and discharge present (`BPL-PRT-001`). Configurable heuristics
are never included (`BPL-WGT-002`, `-004`, `-006`, `BPL-RFR-002`, `-003`). The list is
`STRICT_RULES` in `@baplie-kit/validate`. Entries in the config file win over the preset.

**`summary` and `export`.** One row per unit (`EQD`). `status` is the full/empty indicator; TEU
counts 1 for a known length of 20 ft or less, 2 above. `export` fields: position, bay, row, tier,
deck, id, kind, sizeType, lengthFt, fullEmpty, operator, pol, pod, finalDestination, grossKg,
vgmKg, tareKg, reefer, setTemp, dg, imdgClass, unNumber, oog. Missing values are `null` in JSON and
empty in CSV.

Exit codes: `0` ok · `1` findings at/above `--fail-on` · `2` usage or config error ·
`3` unreadable input (wins over `1`; the readable files are still reported) · `4` reference-data
download failure (`refdata fetch`). `--fail-on never` always exits `0` unless input, usage or
download fails.

Colors follow `NO_COLOR`, `FORCE_COLOR` and whether stdout is a terminal.

SARIF 2.1.0: one run; `tool.driver.rules` come from the rule metadata (id, short and full description,
`helpUri` to `docs/rules/<ID>.md`); each result has a physical location (file, line, column from
the source span) and logical locations for the position and the equipment. SARIF output makes findings appear in **GitHub code scanning** when BAPLIE files are versioned in a repo (test fixtures, EDI integration projects).

---

## 14. 3D / 2D viewer

**Stack:** Vite + React + TypeScript + **React Three Fiber** + drei; parsing in a **Web Worker** (`@baplie-kit/core` is isomorphic); state with Zustand; static deploy (GitHub Pages / Vercel / Cloudflare Pages). **No backend. No analytics on file contents.**

Views:
1. **Vessel 3D** — instanced meshes (one `InstancedMesh` per size class) for performance (target: 24 000 TEU at 60 fps on a mid-range laptop). Hull: simple procedural hull when no vessel definition; real bay/row/tier grid when an OpenVesselDefinition is loaded.
2. **Bay plan 2D** — classic cross-section per bay (rows × tiers), hold and deck separated, SVG or Canvas; printable / exportable PDF.
3. **Table** — virtualized list of all equipment with column filters, linked selection.
4. **Diagnostics panel** — validator output; clicking a diagnostic flies the camera to the slot.
5. **Diff mode** — load two files, color-coded changes.

Color modes: by POD (stable palette per UN/LOCODE), by operator, by type (reefer/DG/OOG/empty), by weight (sequential scale), by diagnostic severity.

Accessibility: keyboard navigation between bays, color-blind-safe palettes, every color mode also shown as text in the inspector.

Demo files: the viewer ships with **synthetic realistic demo plans** (§18) so the site is useful without any private data.

---

## 15. MCP server (v0.2)

`@baplie-kit/mcp` (separate package, added in v0.2) — stdio transport, built on the official `@modelcontextprotocol/sdk`. Files are read from paths given by the user (no network).

| Tool | Input | Output |
|---|---|---|
| `baplie_load` | `path` | `planId`, version, counts, voyage header |
| `baplie_validate` | `planId`, `vesselPath?`, `rules?` | diagnostics (grouped, with counts) |
| `baplie_summary` | `planId`, `by[]` | pivot table JSON |
| `baplie_query` | `planId`, `filter` (structured, not free text) | matching equipment (paginated) |
| `baplie_position` | `planId`, `position` | what is in that slot + neighbors + diagnostics |
| `baplie_container` | `planId`, `equipmentId` | full equipment record |
| `baplie_diff` | `planIdA`, `planIdB`, `currentPort?` | changeset summary + paginated details |
| `baplie_explain_rule` | `ruleId` | rule docs |
| `baplie_lookup` | `kind: unlocode\|terminal\|liner\|sizetype\|imdgClass`, `code` | reference data entry |

Design rules: structured filter schemas (no eval), pagination on every list (`limit`/`cursor`), responses sized for LLM context (summaries first, details on demand), read-only by design.

---

## 16. Agent Skill (v0.2)

`skills/baplie/` follows the Agent Skills format:

```
skills/baplie/
├── SKILL.md              # when to trigger + workflow + output format
├── scripts/
│   └── run.sh            # wraps `npx -y baplie-kit …` with JSON output
└── references/
    ├── domain.md         # bay/row/tier, size-types, VGM, reefer, DG (condensed §8)
    ├── rules.md          # generated rules catalog
    └── segments-v2-v3.md # segment cheat sheet with MIG pointers
```

Trigger description (draft): *"Use when the user provides or mentions a BAPLIE / bayplan / stowage plan EDI file (.edi, .baplie), asks to validate, summarize, compare (arrival vs departure) or explain container positions, VGM, reefers or dangerous goods on a container vessel."*

Workflow in SKILL.md: detect file → `validate --format json` → summarize errors by family with operational impact → offer `summary`/`diff` → never invent data not present in the file → cite rule IDs.

---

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

---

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

---

## 19. Testing strategy

| Level | Tooling | What |
|---|---|---|
| Unit | Vitest | Tokenizer edge cases, check digits, position parsing, each rule |
| Golden | Vitest snapshots | Public samples → canonical JSON (reviewed by hand once) |
| Property-based | fast-check | `parse(write(model)) ≡ model`; tokenizer never throws on arbitrary bytes; position normalization idempotent |
| Mutation fixtures | custom runner | For each mutated file: **expected rule fires, no unexpected errors** → precision/recall report per rule |
| Fuzzing | fast-check / jsfuzz | Malformed EDIFACT, huge segments, wrong charsets |
| Performance | Vitest bench | 24 000-TEU plan: tokenize, parse, validate budgets enforced in CI |
| E2E viewer | Playwright | Drop file → render → click diagnostic → camera focuses slot; screenshot diffs |
| MCP | MCP Inspector + scripted client | Each tool schema, pagination, error cases |
| Skill | Eval prompts | Trigger accuracy + correct workflow on sample files |

Coverage target: ≥ 90 % for `edifact`, `core`, `validate`.

---

## 20. Tooling, conventions & CI

- **Monorepo**: **pnpm workspaces** only (no Turborepo/Nx until builds get slow). Node ≥ 22 (Node 20 is end-of-life); TypeScript `strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`.
- **Build**: `tsdown` (Rolldown-based successor of tsup) for libraries — **verify its status at setup time**; fall back to `tsup` if needed. Vite for the viewer. `publint` checks package exports.
- **Lint/format**: Biome.
- **Tests**: Vitest (+ fast-check); Playwright for the viewer from M5.
- **Versioning**: Changesets; semver; Conventional Commits (commitlint + lefthook).
- **Docs**: rule docs generated from rule metadata; TypeDoc for the API; a docs site only when there is something to host.
- **CI is staged** — add weight when it pays off:

| Stage | When | Checks |
|---|---|---|
| 1 | from M0 | lint, format, typecheck, test (Ubuntu, Node 22), build, publint, changeset present, Conventional PR title, CodeQL |
| 2 | after M2 (parser exists) | Node 22 + 24, Windows + macOS (encoding/line-ending bugs), coverage report |
| 3 | after M4 | performance budgets, Playwright viewer E2E |

- **Release**: Changesets "Version Packages" PR → npm publish with provenance → GitHub release → viewer deploy to Pages.
- **Community files**: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, issue forms, PR template, CODEOWNERS.

---

## 21. Roadmap & milestones

### v0.1 — "parse, validate, see"

**M0 — Bootstrap**
- pnpm workspace with `core`, `validate`, `cli`, `viewer`, `tools/synth`; root scripts `lint`, `format`, `format:check`, `typecheck`, `test`, `build`, `data:fetch`, `data:build`; Biome, Vitest, Changesets, lefthook, commitlint; CI stage 1; `data/sources.yaml` listing every source of §17 with a license field.
- **Done when**: `pnpm i && pnpm lint && pnpm typecheck && pnpm test && pnpm build` is green locally and on CI.

**M1 — Collect & document the ground truth**
- Gather every public sample message (§17.1) into `fixtures/public/` (or fetch scripts if not redistributable). Write condensed MIG excerpts for 2.2.1 and 3.1 into `docs/mig/*.md` (segment tables, qualifiers, group structure) with section references.
- **Done when**: each sample is listed with its source and license; `docs/mig/` covers every segment that appears in the samples.

**M2 — Parser (core: edifact + baplie)**
- Tokenizer (UNA, release char, charsets, envelope checks), version detection, v2/v3 mappers, canonical model, position & size-type utilities.
- **Done when**: golden snapshots for every public sample; unmapped segments reported, never dropped; tokenizer property tests pass.

**M3 — Validator + CLI**
- Rule families SYN, HDR, POS, EQD, WGT, PRT, RFR, DG-001…005; config file; `validate`, `inspect`, `summary`, `export`; text/JSON/CSV/SARIF.
- **Done when**: every rule has ≥ 1 positive and ≥ 1 negative fixture; rule docs generated; SARIF validated against schema.

**M4 — Reference data + synth + mutations**
- `data:fetch` / `data:build` for UN/LOCODE, SMDG TCL & LCL, IMDG classes; generator (OVD/DTU vessels, benchmark cargo); mutation engine.
- **Done when**: 500+ labeled mutated fixtures; per-rule recall = 100 %; zero unexpected errors on clean synth plans.

**M5 — Viewer**
- Worker parsing, **2D bay plan first**, then 3D instanced vessel, table, diagnostics panel (click → focus slot), color modes, synthetic demo files; deploy to Pages.
- **Done when**: a 20 000-TEU synth plan stays interactive (≥ 50 fps 3D on a laptop); Playwright smoke test green.

→ **Release v0.1.0** with README GIFs (bay plan, 3D, CLI output).

### v0.2
- **M6 — Diff** (module in core + CLI + viewer overlay).
- **M7 — MCP server** (`@baplie-kit/mcp`) + **Agent Skill**.
- **M8 — More rules**: CVL variants (DG-003/004), OOG, overstow (PRT-004).

### Later
Vessel-aware rules (OpenVesselDefinition) · writer + 2.x↔3.x conversion · MOVINS/COPRAR/CODECO/COARRI · AIS-based generator inputs · DG segregation (licensed data) · Python bindings · VS Code extension.

---

## 22. Implementation guide for contributors and coding agents

**Ground rules**

1. **The MIG is the source of truth.** Before implementing a segment or qualifier, locate it in the SMDG MIG (or UN/EDIFACT directory) and reference the section in a code comment. If it can't be found, don't guess: map to `unmapped` and open an issue.
2. **Test-first.** Each rule and each mapper branch starts with a failing fixture.
3. **No silent data loss.** Anything not understood is preserved and surfaced as an `info` diagnostic.
4. **Core stays isomorphic and dependency-free.** No Node built-ins and no runtime dependencies in `core` and `validate`.
5. **Determinism.** No clocks, randomness or locale-dependent formatting in core; synth uses an explicit seeded PRNG.
6. **Data licensing is checked before anything is committed** under `data/` or `fixtures/public/`. When in doubt: commit a fetch script, not the data.
7. **Small PRs per milestone step**, each with tests and a changeset.
8. **Performance budgets are tests**, not wishes.
9. **Diagnostics are written for humans**: what is wrong, where, why it matters operationally, how to fix.
10. **No real-world private plans** in the repo, issues or tests. Only the public sources listed in §17 and generated data.

**Suggested execution order for an agent**
M0 → M1 → M2 (start with the 3.1 EdiFabric sample and the 2.x jobisez sample as first golden files) → M3 (POS, EQD, WGT first) → M4 → M5. Do not start v0.2 work before v0.1.0 is released.

**Definition of done for any task**: typecheck ✓ · lint ✓ · tests ✓ (incl. new fixtures) · docs updated (generated rule docs, README section if user-facing) · changeset added.

---

## 23. Security & privacy

- Viewer and libraries perform **no network requests** with file contents. Optional online enrichment (BIC API) is opt-in, explicit, and sends only the minimal identifier.
- Parsing is **bounded**: max segment length, max segments, max nesting, timeouts in workers — to resist malicious/oversized inputs.
- MCP server is **read-only**, reads only user-provided paths, never executes content.
- Supply chain: minimal dependencies, lockfile, npm provenance, Dependabot, CodeQL.

---

## 24. Licensing of code and data

- **Code**: MIT.
- **Data**: each external dataset keeps its own license/terms, recorded in `data/sources.yaml` and summarized in `DATA_LICENSES.md`. Derived data is only committed when redistribution is permitted. SMDG documents are © SMDG e.V.; IMDG Code content is © IMO; the CVL is provided by NCB Hazcheck under its terms; AIS datasets carry their publishers' conditions (e.g. NLOD for Norway).

---

## 25. Disclaimer

`baplie-kit` is a data-quality and visualization tool. It is **not** a loading computer, **not** a stability/lashing calculator, and **not** a substitute for approved onboard software, the IMDG Code, or the judgment of qualified vessel planners. Do not use it as the sole basis for operational safety decisions.

---

## 26. References

**Standards & specifications**
- SMDG — BAPLIE/MOVINS (Ship Planning) MIGs: https://smdg.org/documents/edifact-migs-message-implementation-guidelines/ship-planning
- SMDG — Why BAPLIE version 3 (2024): https://smdg.org/wp-content/uploads/MIGs/BAPLIE/Why-BAPLIE-3-2024-0.4.pdf
- SMDG — BAPLIE 2.2.1 user manual: https://smdg.org/wp-content/uploads/MIGs/BAPLIE/Baplie221-03.pdf
- SMDG — Code lists (HANDLING, STOWINS, ATTRIBUTES, STOWLOC, VGM, DGS): https://smdg.org/documents/smdg-code-lists/
- SMDG — Recommendation 07, usage of code lists: https://smdg.org/wp-content/uploads/Recommendations/Recommendation-07-UsageOfCodeLists-v8-20231112.pdf
- UNECE — UN/EDIFACT D.15A BAPLIE: https://unece.org/fileadmin/DAM/trade/untdid/d15a/trmd/baplie_c.htm
- ISO 6346 (container identification) — overview: https://en.wikipedia.org/wiki/ISO_6346
- Stowage plan for container ships — overview: https://en.wikipedia.org/wiki/Stowage_plan_for_container_ships

**Sample messages**
- EdiFabric — BAPLIE SMDG 3.1 sample: https://www.edifabric.com/docs/transactions/edifact-baplie.html
- EdiFabric — EDIFACT examples (GitHub): https://github.com/EdiFabric/EDIFACT-Examples
- jobisez — BAPLIE sample data: https://edi.jobisez.com/edi/documents/example-edi.aspx?set-id=BAPLIE
- PSA / c-point — BAPLIE for barges: https://www.c-point.be/file/downloads/mig_baplie_barges_en.pdf

**Reference data**
- UN/LOCODE (datahub): https://datahub.io/core/un-locode · GitHub: https://github.com/datasets/un-locode
- SMDG Terminal Code List: https://github.com/smdg-org/Terminal-Code-List · https://datahub.io/core/smdg-master-terminal-facilities-list
- SMDG Liner Code List: https://smdg.org/documents/smdg-code-lists/smdg-liner-code-list/
- IMDG Coded Variant List (NCB Hazcheck): https://hazcheck.com/product/imdg-coded-variant-list/
- IMO IMDG classes (datahub): https://datahub.io/core/imo-imdg-codes
- BIC APIs (codes, facilities, BoxTech): https://bic-code.org/api/

**Vessels, cargo & benchmarks**
- OpenVesselDefinition (MIT): https://github.com/tedivo/OpenVesselDefinition
- DTU — Stowage Planning Benchmark: https://data.dtu.dk/articles/dataset/Stowage-Planning-Benckmark/11913324
- DTU — Master Planning benchmark: https://data.dtu.dk/articles/dataset/Container_Stowage_Planning_-_MasterPlanning_-_Benchmark/22293412
- DTU — Slot Planning (DG) instances: https://data.dtu.dk/articles/dataset/Container_Stowage_Planning_-_Slot_Planning_-_Kebedow/22293991
- DTU — k-shift instances: https://data.dtu.dk/articles/dataset/Container_Stowage_Planning_-_k-shift_instances_-_Roberti-Parenno/22284475
- RCSPP / RCSPPSuite (ITU Copenhagen): https://blogit.itu.dk/sparc/?p=102
- Literature survey on the CSPP: https://arxiv.org/pdf/2307.07573

**AIS (vessel identities & port calls)**
- Norwegian Coastal Administration — open AIS: https://www.kystverket.no/en/sea-transport-and-ports/ais/access-to-ais-data/
- NOAA MarineCadastre — AIS: https://marinecadastre.gov/ais
- Danish Maritime Authority — AIS data: https://www.dma.dk/safety-at-sea/navigational-information/ais-data

**Prior art**
- BAPLIE Viewer Online: https://baplieviewer.com
- pydifact: https://github.com/nerdocs/pydifact
- EXCELEDI: https://github.com/ggilluk/EXCELEDI
- stowcheck: https://github.com/VijayPuttarevaiah/stowcheck
- python-stdnum ISO 6346: https://arthurdejong.org/python-stdnum/doc/stdnum.iso6346
- Model Context Protocol: https://modelcontextprotocol.io
