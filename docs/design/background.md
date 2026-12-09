# Background

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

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

> The **only source of truth** for segment semantics is the official SMDG MIG of each version (see [References](disclaimer-references.md#26-references)). This README summarizes; the MIG decides.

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
