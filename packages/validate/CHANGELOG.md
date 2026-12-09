# @baplie-kit/validate

## 0.1.1

### Patch Changes

- [#31](https://github.com/Gappy7/baplie-kit/pull/31) [`c977310`](https://github.com/Gappy7/baplie-kit/commit/c977310b7c9d4680029fc32074f4a06897218921) Thanks [@Gappy7](https://github.com/Gappy7)! - npm metadata: keywords and repository directory
- Updated dependencies [[`c977310`](https://github.com/Gappy7/baplie-kit/commit/c977310b7c9d4680029fc32074f4a06897218921)]:
  - @baplie-kit/core@0.1.1

## 0.1.0

### Minor Changes

- [#17](https://github.com/Gappy7/baplie-kit/pull/17) [`1ccd3fe`](https://github.com/Gappy7/baplie-kit/commit/1ccd3fe524584c48d073e36732efb7e0cf62a72d) Thanks [@Gappy7](https://github.com/Gappy7)! - Add header, port and operator rules: `BPL-HDR-001` to `BPL-HDR-005`, `BPL-PRT-001` to
  `BPL-PRT-003` and `BPL-EQD-007`. Rules that check codes need injected reference data: the new
  `RefData` interface (`lookupUnlocode`, `lookupTerminal`, `lookupLiner`) is passed as
  `validate(plan, { refdata })`; without it those rules are skipped with `BPL-VAL-001`. The
  `refdata` option no longer accepts arbitrary named entries.

- [#15](https://github.com/Gappy7/baplie-kit/pull/15) [`2ffdb73`](https://github.com/Gappy7/baplie-kit/commit/2ffdb73bfcccac56fbf7e530f7a454d7875520b8) Thanks [@Gappy7](https://github.com/Gappy7)! - Add position and equipment rules: `BPL-POS-003` (bay parity vs length), `BPL-POS-004` (40' over
  an occupied 20' position), `BPL-POS-005` (odd tier), `BPL-POS-006` (floating unit), `BPL-POS-007`
  (same id at two positions), `BPL-POS-008` (blocked location holds a unit, v3), `BPL-EQD-002` (ISO
  id format, v3), `BPL-EQD-003` (missing id on a full container), `BPL-EQD-004` (malformed
  size-type), `BPL-EQD-005` (reefer data on a non-reefer type) and `BPL-EQD-006` (missing
  full/empty indicator). Rules the MIG does not fully support default to warning.

- [#18](https://github.com/Gappy7/baplie-kit/pull/18) [`a454dcb`](https://github.com/Gappy7/baplie-kit/commit/a454dcb58e02a11030f010b6bfb3472410dc879f) Thanks [@Gappy7](https://github.com/Gappy7)! - Add the `recommended` and `strict` presets (`PRESETS`, `STRICT_RULES`, `withPreset`). `strict`
  raises industry conventions (`BPL-POS-003` to `BPL-POS-006`, `BPL-EQD-002`, `BPL-EQD-004`) and an
  operational requirement (`BPL-PRT-001`) from warning to error; configurable heuristics are never
  included. Explicit rule entries in the config still win.
  
  Node 20 is no longer supported: `engines` is `>=22`.

- [#13](https://github.com/Gappy7/baplie-kit/pull/13) [`929b5a3`](https://github.com/Gappy7/baplie-kit/commit/929b5a36f3318ba894b36e118de33e3e6fc143c1) Thanks [@Gappy7](https://github.com/Gappy7)! - Add the rule engine: `validate(plan, options)` returns sorted diagnostics plus a summary,
  `resolveConfig` validates a `.bapliekitrc.json` object (enable/disable, severity, options), and
  rules declare the references they need and are skipped with `BPL-VAL-001` when missing. Ships
  `BPL-EQD-001` (ISO 6346 check digit), `BPL-POS-002` (two units in one cell) and `BPL-WGT-003`
  (missing VGM on full export containers, BAPLIE 3). Rule docs are generated into `docs/rules/`.

- [#16](https://github.com/Gappy7/baplie-kit/pull/16) [`1e58bf6`](https://github.com/Gappy7/baplie-kit/commit/1e58bf686d3c187e52e3cf2a4e98a15ca478d98c) Thanks [@Gappy7](https://github.com/Gappy7)! - Add weight, reefer and dangerous goods rules: `BPL-WGT-001` (gross weight missing), `BPL-WGT-002`
  (weight out of range), `BPL-WGT-004` (VGM vs gross deviation), `BPL-WGT-005` (weight vs
  full/empty), `BPL-WGT-006` (heavy over light, info), `BPL-RFR-001` (set temperature missing, v3),
  `BPL-RFR-002` (temperature out of range), `BPL-RFR-003` (FAH that looks like CEL), `BPL-DG-001`
  (IMDG class), `BPL-DG-002` (UN number format) and `BPL-DG-005` (class 1 and 7, info). Thresholds
  are rule options. Position rules now cite ISO 9711-1.

### Patch Changes

- [#2](https://github.com/Gappy7/baplie-kit/pull/2) [`9c468bb`](https://github.com/Gappy7/baplie-kit/commit/9c468bbffd8ab150a13a697663c9d04f4b1b778f) Thanks [@Gappy7](https://github.com/Gappy7)! - Bootstrap the workspace with placeholder packages.

- [#28](https://github.com/Gappy7/baplie-kit/pull/28) [`bfbdccf`](https://github.com/Gappy7/baplie-kit/commit/bfbdccfd7a6f2f4b1c682ee356a667a307a28b65) Thanks [@Gappy7](https://github.com/Gappy7)! - Add package READMEs for `@baplie-kit/validate` and `baplie-kit` (install, usage, links) and make the
  links in the `@baplie-kit/core` README absolute so they work on npm.
- Updated dependencies [[`f9f088b`](https://github.com/Gappy7/baplie-kit/commit/f9f088b0bbbc886216c61a2869be06f6075a04cd), [`50a0886`](https://github.com/Gappy7/baplie-kit/commit/50a0886d968d2da95cf11f928dc9cd6f3b1232d1), [`9c468bb`](https://github.com/Gappy7/baplie-kit/commit/9c468bbffd8ab150a13a697663c9d04f4b1b778f), [`2890ada`](https://github.com/Gappy7/baplie-kit/commit/2890ada42aacdef1d4abf357bcb1a331fe149c88), [`1c8bd31`](https://github.com/Gappy7/baplie-kit/commit/1c8bd316dede2253ccbfb99cb0318abac7a930ba), [`bc0aec3`](https://github.com/Gappy7/baplie-kit/commit/bc0aec37f5375a641f7a799fabdd88ae41856434), [`bfbdccf`](https://github.com/Gappy7/baplie-kit/commit/bfbdccfd7a6f2f4b1c682ee356a667a307a28b65)]:
  - @baplie-kit/core@0.1.0
