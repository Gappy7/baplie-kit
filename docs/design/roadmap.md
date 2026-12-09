# Roadmap and milestones

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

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
