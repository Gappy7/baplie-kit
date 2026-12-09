# CLI specification

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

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
