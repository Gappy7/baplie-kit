# @baplie-kit/core

Parser and canonical stowage-plan model for UN/EDIFACT **BAPLIE** messages (SMDG 3.1.1 and 2.2.1),
plus the EDIFACT syntax layer underneath. Isomorphic (Node ≥ 20 and browsers), no runtime
dependencies.

> **Not for operational safety decisions.** `baplie-kit` is a data-quality and visualization tool.
> It is not a loading computer, not a stability or lashing calculator, and not a substitute for
> approved onboard software, the IMDG Code, or the judgment of qualified vessel planners. Do not use
> it as the sole basis for operational safety decisions.

## Install

```sh
pnpm add @baplie-kit/core   # or: npm install @baplie-kit/core
```

## Usage

```ts
import { readFileSync } from "node:fs";
import { parseBaplie } from "@baplie-kit/core";

const { plan, diagnostics } = parseBaplie(readFileSync("bayplan.edi"));

console.log(plan.meta.bapliVersion, plan.meta.scope, plan.meta.stage); // "3.1" "full" "final"
for (const loc of plan.locations) {
  for (const eq of loc.equipment) console.log(loc.position.raw, eq.id, eq.weights.vgmKg);
}
for (const d of diagnostics) console.log(`${d.severity} ${d.ruleId} ${d.message}`);
```

`parseBaplie(input: string | Uint8Array, options?)` never throws. It returns the plan and the
diagnostics side by side. Options: `version` (`"v2"` | `"v3"`, skips detection), `keepRaw` (fill
`SourceSpan.raw`), plus the tokenizer options. Only the first message of an interchange is mapped.

The syntax layer is exported too: `tokenize`, the streaming `iterSegments`, and `serialize`.

## Model overview

One model for every BAPLIE version; version-specific data lives in `extensions`. The types are
the reference: [`src/baplie/model.ts`](https://github.com/Gappy7/baplie-kit/blob/main/packages/core/src/baplie/model.ts). Reasoning and changes against the
first draft: [ADR 0003](https://github.com/Gappy7/baplie-kit/blob/main/docs/adr/0003-canonical-model-and-mappers.md).

- `StowagePlan`: `meta` (version `family`, `scope`, `stage`, interchange), `voyage`, `locations[]`,
  `source`, `extensions`.
- `StowageLocation`: one per distinct position, `status` occupied / empty / blocked,
  `equipment[]` in message order. A cell declared twice is merged and keeps every source group.
- `Equipment`: id and `idKind`, size/type, weights, ports, reefer settings, dangerous goods,
  out-of-gauge dimensions.
- Dates are `DateValue { raw, format, iso? }`; `iso` is set only for 4-digit years.
- Positions are normalised to `BBBRRTT` where the scheme allows it.
- Anything that cannot be traced to the MIG goes to `extensions.unmapped` with a diagnostic.

## Diagnostics

`parseBaplie` reports syntax and structure only (`BPL-SYN-*`). Content rules belong to
`@baplie-kit/validate`.

| Rule | Meaning | Severity |
|---|---|---|
| `BPL-SYN-001` | Unparseable segment, or illegal characters for the declared charset | error |
| `BPL-SYN-002` | `UNT` segment count mismatch | error |
| `BPL-SYN-003` | `UNZ` message count or control reference mismatch | error |
| `BPL-SYN-004` | `UNH`/`UNT` reference mismatch | error |
| `BPL-SYN-005` | Mandatory segment missing per MIG | error |
| `BPL-SYN-006` | Segment out of MIG order or in the wrong group | error |
| `BPL-SYN-007` | Unknown segment or qualifier, kept as unmapped | info |
| `BPL-SYN-008` | Message version not identifiable | warning |
| `BPL-SYN-009` | Known variant accepted (non-reference form seen in MIG examples) | info |
| `BPL-SYN-010` | Additional message in the interchange not mapped | warning |

Diagnostics are listed in segment order and carry the source position and, where relevant, the MIG
reference. See [design §11.1](https://github.com/Gappy7/baplie-kit/blob/main/docs/design/rules-catalog.md) for the full catalog. One exception to the severities above:
`BPL-SYN-006` is `info` when two groups declare the same location and are merged (ADR 0003 §2).

## Tolerance policy

Tolerant on input, strict on output ([ADR 0002](https://github.com/Gappy7/baplie-kit/blob/main/docs/adr/0002-spec-precedence.md)). The
normative MIG reference wins over examples. Known example variants (for instance `RNG+5` in 2.2.1
or a missing `LOC+147` agency) are accepted and mapped with an `info` `BPL-SYN-009` that names
the open question. Data that is neither in the reference nor in a known example is never guessed:
it goes to `extensions.unmapped` with a diagnostic (`BPL-SYN-007`).

## License

MIT
