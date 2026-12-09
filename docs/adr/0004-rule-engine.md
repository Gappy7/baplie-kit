# ADR 0004 — Rule engine for `@baplie-kit/validate`

- Status: accepted
- Date: 2026-12-08

## Context

M3 adds the content rules of design §11 (everything except `BPL-SYN-*`, which `parseBaplie`
emits). The catalog has ~60 rules of very different kinds: per equipment, per stack, cross-cell,
version-dependent, and rules that need reference data or a vessel file. The engine must stay
isomorphic and dependency-free, give the same output for the same input, and let the CLI (M3b)
and later the MCP server reuse it unchanged.

## Decision

### 1. Rule shape

```ts
interface Rule<O = Record<string, never>> {
  id: `BPL-${string}`;            // e.g. "BPL-POS-002"
  title: string;
  severity: Severity;              // default, overridable by config
  appliesTo: readonly Family[];    // "v2" | "v3" (= plan.meta.family)
  requires: readonly Requirement[];// "refdata:unlocode" | "refdata:smdg-liners" | … | "vessel" | "rotation"
  migRef?: string;                 // "3.1.1 pos 00250; 2.2.1 p. 25"
  explanation: string;
  options?: { defaults: O; describe: Record<keyof O, string> };
  check(ctx: ValidationContext, options: O): Finding[];
}
interface Finding { message: string; location?: Diagnostic["location"]; fix?: string }
```

`check` is pure: no I/O, no clock, no randomness, never mutates `ctx`. It returns `Finding`s;
the engine stamps `ruleId`, the effective `severity`, `migRef` and `explanation` to produce
`Diagnostic` (core type, design §9). One file per rule in `src/rules/<group>/<id>.ts`; the
registry `src/rules/index.ts` lists them in id order.

**Locations.** A finding about a cell or a unit always sets `location.position` (normalised
`iso9711`, else `raw`), and `location.equipmentId` when it concerns a unit (the viewer focuses
on them), plus `location.source` (the unit's span, else the location's).

**Messages.** English, fixed templates, no locale-dependent formatting (`toLocaleString`, `Intl`,
dates): numbers via `String(n)`. The same input gives byte-identical output (snapshots, SARIF).

**Versions.** A rule runs when `plan.meta.family` is in `appliesTo`. Family `unknown` runs only
rules that list both families. Skipped rules appear in the summary, not as diagnostics.

### 2. Validation context

Built once per `validate()` call; each index is built lazily on first access and memoised, so a
run that enables few rules pays for few indexes.

```ts
interface ValidationContext {
  plan: StowagePlan;
  family: Family | "unknown";
  refdata: Partial<RefData>;      // empty until M4
  vessel?: unknown; rotation?: string[]; // reserved for VSL-*/PRT-004
  index: {
    byPosition: ReadonlyMap<string, StowageLocation>;          // key iso9711 (else raw)
    units: readonly UnitRef[];                                   // { location, equipment }, plan order
    byEquipmentId: ReadonlyMap<string, EquipmentRef[]>;          // { location, equipment }
    byStack: ReadonlyMap<string, readonly StowageLocation[]>;    // key "BBB:RR", tier ascending
    overlap: ReadonlyMap<string, { forty?: StowageLocation; twenties: StowageLocation[] }>;
  };                               // overlap key "BBB(even):RR:TT"; twenties = odd bays B-1, B+1
}
```

Positions not in `iso9711` scheme are only in `byPosition` (raw key); stack and overlap indexes
skip them. No bay-parity or vessel logic in the indexes; rules decide.

### 3. Configuration

Pure: `resolveConfig(obj: unknown, registry) → ResolvedConfig`. The CLI reads `.bapliekitrc.json`
and passes the parsed object; programmatic callers pass the same shape in `validate()` options.

```json
{ "rules": { "BPL-WGT-006": "off", "BPL-EQD-007": "error",
             "BPL-WGT-003": ["error", { "scope": "all-full" }] } }
```

Entry = `"off" | "on" | Severity | [Severity | "on", options]`. Options are shallow-merged over
the rule's `defaults`. Unknown rule id, unknown option key or wrong value type → `ConfigError`
(thrown; the CLI maps it to exit 2). Rules with `requires` are on by default.

### 4. Requirements and reference data

Before running, the engine checks each enabled rule's `requires` against the provided context.
Missing ones skip the rule and produce **one `info` diagnostic per missing requirement**,
`BPL-VAL-001` "requirement not provided: refdata:unlocode (skipped: BPL-HDR-003, BPL-PRT-002)".
A rule that throws gives `BPL-VAL-002` error naming the rule; `validate()` never throws on plan
input. `BPL-VAL-*` are engine diagnostics, documented with the rules but not configurable.

### 5. Output

```ts
validate(plan, options?) → { diagnostics: Diagnostic[]; summary: ValidationSummary }
ValidationSummary = { errors; warnings; infos; rulesRun: string[];
                      rulesSkipped: { id; reason: "disabled" | "version" | "requirement" }[] }
```

Only rule and engine diagnostics; the CLI concatenates parse diagnostics. Ordering is total and
stable: `location.source.segmentIndex` (plan-level first), then `ruleId`, `position`,
`equipmentId`, `message`.

### 6. Rule docs

`pnpm --filter @baplie-kit/validate docs:rules` (dev script, not shipped) writes
`docs/rules/<ID>.md` and `docs/rules/README.md` (index table) from the metadata and the rule's
fixtures. A test fails when the generated files differ from the committed ones.

### 7. Fixtures

`fixtures/rules/<RULE-ID>/{pass,fail}-<desc>.edi` plus `expected.json`:
`{ "<file>": [{ "ruleId", "severity", "position?", "equipmentId?" }] }`, `pass-*` must map to
`[]` for that rule. One shared test discovers every folder, and fails when a registered rule has
no `pass` or no `fail` file. Synthetic data only (CLAUDE.md).

### 8. M3a exemplar rules

- **BPL-POS-002** (index): several units in one location without a MIG reason. v3: a location
  declared by more than one SG6 (`sourceGroups`) with units in each, or several SG7 without
  distinct `RFF+SQ` (3.1.1 §5.3.3, pos 00300). v2: repeated grp2 is the MIG form (2.2.1 p. 13),
  so only units that are not breakbulk, flat/platform or half-height are reported.
- **BPL-EQD-001** (per equipment): ISO 6346 check digit, only for `idKind: "iso6346"` with ISO
  shape; `non-iso`, `tbn`, `breakbulk`, `missing` are never checked (3.1.1 pos 00250).
- **BPL-WGT-003** (v3 only): full container loaded at this port (`ports.loading` =
  `voyage.portOfDeparture`) without `vgmKg`. Option `scope: "loaded-here" | "all-full"`.

### 9. M3b-1 rules (POS and EQD)

Where the MIG does not support a design §11 intent the rule is adapted and its default severity
lowered to `warning`; the reason is in the rule's `explanation` and in `docs/mig/open-questions.md`
(Q-LOC-4, Q-LOC-6, Q-LOC-7, Q-BLK-3, Q-EQD-6, Q-EQD-7, Q-EQD-8).

- **POS-003 / POS-004** rely on the odd = 20', even = 40' convention (Q-LOC-4). POS-004 reads
  `index.overlap`; break-bulk, blocks and on-board equipment are skipped.
- **POS-006** reports a gap only inside what the message lists (an unlisted location is not
  thereby free, Q-LOC-6): own or neighbouring bay (`index.byStack`), same deck section, never the
  lowest listed unit, never tiers 72-80, never partial messages.
- **POS-007** skips break-bulk and blocks (v2 repeats the same `EQD+BB` per cell). **POS-008** is
  v3 only (v2 has no blocked-location construct).
- **EQD-002** is v3 only: v2 cannot declare an id non-ISO (Q-V2-EQD-3). **EQD-004** checks the
  format only, the MIG has no size-type code list. **EQD-005** drops "reefer type without reefer
  data": a dry or unplugged reefer legitimately has no `TMP` (2.2.1 p. 20, 3.1.1 pos 00370).
- Shared helper `rules/locate.ts` builds `Finding.location` (position, equipment id, source).

### 10. M3b-2 rules (WGT, RFR and DG)

Same policy as §9: unsupported design intents are adapted, lowered to `warning` and recorded in
`docs/mig/open-questions.md` (Q-WGT-1..3, Q-RFR-1, Q-RFR-2, Q-DG-1).

- **Thresholds are options.** Each one has a documented default and source in the rule's options
  table: WGT-002 `maxGrossKg` 30 480 (ISO 668), `minKg20` 1 500 and `minKg40` 2 500; WGT-004
  `maxDeviationPct` 5; WGT-005 `emptyMaxKg` 7 000 and `tareToleranceKg` 100; WGT-006 `ratio` 1.5
  and `minExcessKg` 5 000; RFR-002 -70 to +40 CEL (design bounds); RFR-003 `fahFloor` -15. All but
  the ISO 668 bound are "configurable heuristic", no normative source.
- **Units.** `core` converts KGM, LBR and TNE to kilograms, so weight rules compare kilograms.
  Temperatures keep their unit in the model; RFR-002 converts FAH to CEL before comparing.
- **WGT-002, RFR-001** default to warning (design: error). **RFR-001** is v3 only: in v2 a bare
  `TMP` maps to no reefer. It accepts a range, `-999 CEL` and a first time-dependent instance
  without C239 (Q-TMP-1, Q-TMP-2).
- **DG-001** accepts the MIG class list (1.1-1.6, 2.1-2.3, 3, 4.1-4.3, 5.1-5.2, 6.1-6.2, 7, 8,
  9) and tolerates a class 1 compatibility group (Q-DG-1); CFR goods are skipped. **DG-005** is
  info and reads the primary class only.
- **WGT-006** (info) compares adjacent tiers of one stack and deck section, one container per cell.

### 11. M3b-3 rules (HDR, PRT and EQD-007)

Same policy as §9 and §10; open questions Q-V2-LOC-4, Q-DTM-2, Q-LOC-8, Q-LOC-9, Q-PRT-1,
Q-V2-NAD-2.

- **Reference data.** `ValidateOptions.refdata` is a `Partial<RefData>` (`lookupUnlocode`,
  `lookupTerminal(unlocode, code)`, `lookupLiner`). Requirements `refdata:unlocode`,
  `refdata:terminals`, `refdata:liners` are met by the matching lookup; otherwise the rule is
  skipped with BPL-VAL-001. HDR-003, PRT-002 need unlocode, HDR-004 terminals, EQD-007 liners.
  Tests use an in-test stub; real datasets arrive in M4.
- **Current port** (PRT-003) is `voyage.portOfDeparture` (`LOC+5`) in v2 and v3: "sender's port"
  (2.2.1 p. 9), "place of departure" (3.1.1 pos 00170). Skipped when absent.
- **HDR-002** uses the IMO check digit (A.600(15)), not a MIG rule. **HDR-005** has a tolerance
  option for local port times; v2 two-digit years are not ordered. **PRT-002** function-1 test is
  an option, off by default. **PRT-001** is a warning (v3 does not require the ports).
  **EQD-007** is v3 only. PRT-004 (overstow) stays out of scope (v0.2).
- **WGT-002** default stays 30 480 kg, documented as the historical ISO 668 value (the 2020
  edition's 36 000 kg rating could not be verified).

## Consequences

- New rules are one file + fixtures + regenerated docs; the engine does not change.
- Requirements make M4 refdata and v0.x vessel support pluggable without new flags per rule.
