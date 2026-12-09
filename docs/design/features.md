# Features and quick start (original target)

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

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
