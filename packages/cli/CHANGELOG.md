# baplie-kit

## 0.1.1

### Patch Changes

- [#31](https://github.com/Gappy7/baplie-kit/pull/31) [`c977310`](https://github.com/Gappy7/baplie-kit/commit/c977310b7c9d4680029fc32074f4a06897218921) Thanks [@Gappy7](https://github.com/Gappy7)! - npm metadata: keywords and repository directory
- Updated dependencies [[`c977310`](https://github.com/Gappy7/baplie-kit/commit/c977310b7c9d4680029fc32074f4a06897218921)]:
  - @baplie-kit/core@0.1.1
  - @baplie-kit/validate@0.1.1

## 0.1.0

### Minor Changes

- [#18](https://github.com/Gappy7/baplie-kit/pull/18) [`a454dcb`](https://github.com/Gappy7/baplie-kit/commit/a454dcb58e02a11030f010b6bfb3472410dc879f) Thanks [@Gappy7](https://github.com/Gappy7)! - Add the command line: `validate` (text, JSON and SARIF 2.1.0 output, stdin with `-`, `--fail-on`,
  `--preset`, `.bapliekitrc.json` discovery or `--config`), `inspect`, `summary --by` and
  `export --format json|csv`. Exit codes: 0 ok, 1 findings, 2 usage or config error, 3 unreadable
  input.
  
  Node 20 is no longer supported: `engines` is `>=22`.

- [#19](https://github.com/Gappy7/baplie-kit/pull/19) [`1c8bd31`](https://github.com/Gappy7/baplie-kit/commit/1c8bd316dede2253ccbfb99cb0318abac7a930ba) Thanks [@Gappy7](https://github.com/Gappy7)! - Add `baplie-kit refdata fetch` (downloads UN/LOCODE, the SMDG Terminal and Liner Code Lists from
  their publishers and builds them into the user cache) and `baplie-kit refdata info` (what is
  available and from where). `validate` now uses the embedded and cached reference data, so
  BPL-HDR-003, BPL-HDR-004, BPL-PRT-002 and BPL-EQD-007 run when the lists are cached; `--no-refdata`
  turns it off. New exit code 4: reference data could not be fetched.

### Patch Changes

- [#2](https://github.com/Gappy7/baplie-kit/pull/2) [`9c468bb`](https://github.com/Gappy7/baplie-kit/commit/9c468bbffd8ab150a13a697663c9d04f4b1b778f) Thanks [@Gappy7](https://github.com/Gappy7)! - Bootstrap the workspace with placeholder packages.

- [#28](https://github.com/Gappy7/baplie-kit/pull/28) [`bfbdccf`](https://github.com/Gappy7/baplie-kit/commit/bfbdccfd7a6f2f4b1c682ee356a667a307a28b65) Thanks [@Gappy7](https://github.com/Gappy7)! - Add package READMEs for `@baplie-kit/validate` and `baplie-kit` (install, usage, links) and make the
  links in the `@baplie-kit/core` README absolute so they work on npm.
- Updated dependencies [[`f9f088b`](https://github.com/Gappy7/baplie-kit/commit/f9f088b0bbbc886216c61a2869be06f6075a04cd), [`50a0886`](https://github.com/Gappy7/baplie-kit/commit/50a0886d968d2da95cf11f928dc9cd6f3b1232d1), [`9c468bb`](https://github.com/Gappy7/baplie-kit/commit/9c468bbffd8ab150a13a697663c9d04f4b1b778f), [`2890ada`](https://github.com/Gappy7/baplie-kit/commit/2890ada42aacdef1d4abf357bcb1a331fe149c88), [`1c8bd31`](https://github.com/Gappy7/baplie-kit/commit/1c8bd316dede2253ccbfb99cb0318abac7a930ba), [`bc0aec3`](https://github.com/Gappy7/baplie-kit/commit/bc0aec37f5375a641f7a799fabdd88ae41856434), [`bfbdccf`](https://github.com/Gappy7/baplie-kit/commit/bfbdccfd7a6f2f4b1c682ee356a667a307a28b65), [`1ccd3fe`](https://github.com/Gappy7/baplie-kit/commit/1ccd3fe524584c48d073e36732efb7e0cf62a72d), [`2ffdb73`](https://github.com/Gappy7/baplie-kit/commit/2ffdb73bfcccac56fbf7e530f7a454d7875520b8), [`a454dcb`](https://github.com/Gappy7/baplie-kit/commit/a454dcb58e02a11030f010b6bfb3472410dc879f), [`929b5a3`](https://github.com/Gappy7/baplie-kit/commit/929b5a36f3318ba894b36e118de33e3e6fc143c1), [`1e58bf6`](https://github.com/Gappy7/baplie-kit/commit/1e58bf686d3c187e52e3cf2a4e98a15ca478d98c)]:
  - @baplie-kit/core@0.1.0
  - @baplie-kit/validate@0.1.0
