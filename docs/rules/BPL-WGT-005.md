<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-WGT-005 — Weight inconsistent with full/empty indicator

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00250 (4079), pos 00270 (AET, VGM, T); 2.2.1 p. 18, p. 25 |

An empty container whose mass is cargo-like, or a full container whose mass equals its tare, has a wrong full/empty indicator or a wrong weight. The empty bound is a configurable heuristic above the heaviest empty 40' and 45' units (the MIG states none, Q-WGT-1). The tare comparison needs a declared tare (MEA+AAE+T, BAPLIE 3 only) and a mass; the verified mass is used when present, else the gross weight. Units without full/empty indicator and equipment other than containers are not checked.

## Options

| Option | Default | Description |
|---|---|---|
| `emptyMaxKg` | `7000` | Highest plausible mass in kg of an empty container; configurable heuristic, no normative source |
| `tareToleranceKg` | `100` | A full container at most this many kg above its declared tare is flagged |

## Configuration

```json
{ "rules": { "BPL-WGT-005": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-WGT-005/pass-v2-consistent.edi`
- pass: `fixtures/rules/BPL-WGT-005/pass-v3-consistent.edi`
- fail: `fixtures/rules/BPL-WGT-005/fail-v2-empty-heavy.edi`
- fail: `fixtures/rules/BPL-WGT-005/fail-v3-empty-heavy-and-full-at-tare.edi`
