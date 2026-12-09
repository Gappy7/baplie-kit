# @baplie-kit/validate

Rule engine for BAPLIE stowage plans: runs a catalogue of documented checks over the model
produced by [`@baplie-kit/core`](https://www.npmjs.com/package/@baplie-kit/core) and returns
diagnostics with a stable rule ID, severity, MIG reference and explanation. Isomorphic (Node ≥ 20
and browsers), no runtime dependencies besides `core`.

> **Not for operational safety decisions.** `baplie-kit` is a data-quality and visualization tool.
> It is not a loading computer, not a stability or lashing calculator, and not a substitute for
> approved onboard software, the IMDG Code, or the judgment of qualified vessel planners. Do not use
> it as the sole basis for operational safety decisions.

## Install

```sh
pnpm add @baplie-kit/core @baplie-kit/validate   # or: npm install @baplie-kit/core @baplie-kit/validate
```

## Usage

```ts
import { readFileSync } from "node:fs";
import { parseBaplie } from "@baplie-kit/core";
import { sortDiagnostics, validate, withPreset } from "@baplie-kit/validate";

const { plan } = parseBaplie(readFileSync("arrival.edi"));
const { diagnostics, summary } = validate(plan, {
  config: withPreset("strict", { rules: { "BPL-POS-005": "off" } }),
});

for (const d of sortDiagnostics(diagnostics)) console.log(`${d.severity} ${d.ruleId} ${d.message}`);
console.log(summary.errors, "errors,", summary.warnings, "warnings");
```

`validate(plan, options?)` never throws. Options:

- `config`: per-rule `enabled`/`severity`/parameters (the `.bapliekitrc.json` shape, see
  `resolveConfig`); `withPreset("recommended" | "strict", config)` layers a preset under it.
- `refdata`: UN/LOCODE, SMDG terminal and liner lookups. Without them the rules that need them
  are skipped and reported once as `BPL-VAL-001`; `summary.rulesSkipped` says which. The CLI loads
  them from its cache (`baplie-kit refdata fetch`).
- `rules`: a custom registry instead of the built-in `RULES`.

Every rule has a page in [`docs/rules`](https://github.com/Gappy7/baplie-kit/blob/main/docs/rules/README.md) generated from its
metadata, with at least one positive and one negative fixture. Families: SYN, HDR, POS, EQD, WGT,
PRT, RFR, DG.

## Links

- [Project README](https://github.com/Gappy7/baplie-kit#readme) · [live demo](https://gappy7.github.io/baplie-kit/)
- [Rule catalogue](https://github.com/Gappy7/baplie-kit/blob/main/docs/rules/README.md) · [rule engine ADR](https://github.com/Gappy7/baplie-kit/blob/main/docs/adr/0004-rule-engine.md)
- [Issues](https://github.com/Gappy7/baplie-kit/issues) · MIT licence
