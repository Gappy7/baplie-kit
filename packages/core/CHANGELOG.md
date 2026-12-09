# @baplie-kit/core

## 0.1.1

### Patch Changes

- [#31](https://github.com/Gappy7/baplie-kit/pull/31) [`c977310`](https://github.com/Gappy7/baplie-kit/commit/c977310b7c9d4680029fc32074f4a06897218921) Thanks [@Gappy7](https://github.com/Gappy7)! - npm metadata: keywords and repository directory

## 0.1.0

### Minor Changes

- [#10](https://github.com/Gappy7/baplie-kit/pull/10) [`f9f088b`](https://github.com/Gappy7/baplie-kit/commit/f9f088b0bbbc886216c61a2869be06f6075a04cd) Thanks [@Gappy7](https://github.com/Gappy7)! - `parseBaplie` now maps BAPLIE 2.2.1 (D.95B) messages to the same canonical model as 3.1, with
  `BPL-SYN-009` notes for the accepted v2 variants. New model fields: `messageFunction`,
  `communicationsAgreementId`, `vessel.nationality`, `EquipmentExtensions.packages` and v2 dangerous
  goods details.

- [#9](https://github.com/Gappy7/baplie-kit/pull/9) [`50a0886`](https://github.com/Gappy7/baplie-kit/commit/50a0886d968d2da95cf11f928dc9cd6f3b1232d1) Thanks [@Gappy7](https://github.com/Gappy7)! - Add `parseBaplie(input, options)`: maps a BAPLIE 3.1 interchange to the canonical stowage-plan model
  and returns `{ plan, diagnostics }`. Includes version detection, a table-driven segment-group
  engine, structural diagnostics (`BPL-SYN-005` to `-010`), ISO 6346 check digits, position
  normalisation and size-type decoding. BAPLIE 2.x is detected but not mapped yet.

- [#19](https://github.com/Gappy7/baplie-kit/pull/19) [`1c8bd31`](https://github.com/Gappy7/baplie-kit/commit/1c8bd316dede2253ccbfb99cb0318abac7a930ba) Thanks [@Gappy7](https://github.com/Gappy7)! - Add `createRefData(datasets)` and the `@baplie-kit/core/refdata` subpath. The object it returns
  satisfies the `RefData` interface of `@baplie-kit/validate` (UN/LOCODE, SMDG terminal and liner
  lookups, IMDG classes), with a lookup only for the datasets given. The subpath embeds the IMDG
  classes (ODC-PDDL-1.0) and a manifest of every dataset's version and count; UN/LOCODE and the SMDG
  lists are not redistributable and are built on the user's machine instead.

### Patch Changes

- [#2](https://github.com/Gappy7/baplie-kit/pull/2) [`9c468bb`](https://github.com/Gappy7/baplie-kit/commit/9c468bbffd8ab150a13a697663c9d04f4b1b778f) Thanks [@Gappy7](https://github.com/Gappy7)! - Bootstrap the workspace with placeholder packages.

- [#11](https://github.com/Gappy7/baplie-kit/pull/11) [`2890ada`](https://github.com/Gappy7/baplie-kit/commit/2890ada42aacdef1d4abf357bcb1a331fe149c88) Thanks [@Gappy7](https://github.com/Gappy7)! - Add the package README (install, `parseBaplie` example, model overview, diagnostics table,
  tolerance policy and disclaimer).

- [#8](https://github.com/Gappy7/baplie-kit/pull/8) [`bc0aec3`](https://github.com/Gappy7/baplie-kit/commit/bc0aec37f5375a641f7a799fabdd88ae41856434) Thanks [@Gappy7](https://github.com/Gappy7)! - Add the EDIFACT syntax layer: `tokenize`, streaming `iterSegments`, `serialize`, UNA and charset
  handling, and UNB/UNZ, UNG/UNE, UNH/UNT control checks (BPL-SYN-001 to 004).

- [#28](https://github.com/Gappy7/baplie-kit/pull/28) [`bfbdccf`](https://github.com/Gappy7/baplie-kit/commit/bfbdccfd7a6f2f4b1c682ee356a667a307a28b65) Thanks [@Gappy7](https://github.com/Gappy7)! - Add package READMEs for `@baplie-kit/validate` and `baplie-kit` (install, usage, links) and make the
  links in the `@baplie-kit/core` README absolute so they work on npm.
