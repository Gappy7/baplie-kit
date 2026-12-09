# MCP server and Agent Skill (v0.2)

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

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
