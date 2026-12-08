# ADR 0003 — Canonical model, version detection and table-driven mappers

- Status: accepted
- Date: 2026-12-08

## Context

M2b turns the token stream of `core/src/edifact` into the canonical model of README §9 for
BAPLIE 3.1 (v2 follows in M2c with the same engine). The condensed MIGs (`docs/mig/*.md`) show
that some README §9 fields cannot hold what both versions send, and ADR 0002 requires the parser
to accept known example variants with a diagnostic. This ADR fixes the model, the detection, the
grammar engine and the tolerance list before code is written.

## Decision

### 1. Public API

```ts
parseBaplie(input: string | Uint8Array, options?: ParseOptions): ParseResult
interface ParseOptions extends TokenizeOptions { version?: "v2" | "v3"; keepRaw?: boolean }
interface ParseResult { plan: StowagePlan; diagnostics: Diagnostic[] }
```

Never throws: any internal error becomes one `BPL-SYN-001` error and a plan with what was mapped.
`diagnostics` = syntax + envelope + mapper diagnostics, in segment order. Only the first BAPLIE
message of an interchange is mapped; each further `UNH` gives `BPL-SYN-010` warning ("additional
message not mapped", MIG §4.3: one per interchange). Internally the mapper works per message
(`mapMessage(segments of one UNH…UNT, interchange)`), so a later `parseBaplieInterchange()`
returning `{ plans, diagnostics }` only loops over messages; `parseBaplie` keeps its signature.

### 2. Model changes against README §9

README §9 stays the base. Changes (README §9 is updated in the same PR):

| Change | Why |
|---|---|
| `meta.messageType` → `meta.scope: "full" \| "partial" \| "unknown"`, `meta.scopeDetail?: "SINGLEOP" \| "LOADONLY"`, `meta.stage: "draft" \| "final" \| "unknown"` | v3 BGM has two independent axes (1001 658/659 and 1373 29/38, pos 00020); one enum loses one. v2 → `unknown`/`unknown` (Q-V2-BGM-1). |
| `meta.bapliVersion` adds `family: "v2" \| "v3" \| "unknown"` | `SMDG22` covers 2.2 and 2.2.1 (Q-V2-VER-1); mappers dispatch on family. |
| `StowagePlan.diagnostics` removed | Returned once in `ParseResult`; no duplicate arrays. |
| `voyage.carrierVoyage` → `voyage.loadingVoyage` (`RFF+VON`); `voyageNumber` = `TDT` 8028 discharge voyage | Names the MIG meaning (pos 00130/00140, v2 grp1). |
| `voyage.vessel.operator: PartyRef` (was string) | v2 BIC/SCAC (`172`/20, 166) vs v3 `LINES`/306: list must be kept. |
| Dates are `DateValue { raw: string; format: string; iso?: string }`; `dates.ata` added | v2 101/201/301 have 2-digit years and no century rule (Q-V2-DTM-1): `iso` is set only when the year is 4-digit. No pivot-year guess. |
| `Position` adds `scheme: "iso9711" \| "stoloc" \| "unknown"`, `deckNumber?`; `iso9711?` optional | RoRo `DDBBBRRTT`/`STOLOC`/87 (Q-LOC-5) and `ZZZ` positions cannot be normalised. |
| `StowageLocation` adds `declaredCount?` (`CNT+8`, summed over merged groups), `sourceGroups: SourceSpan[]` (one per originating SG6/grp2), `blockReason` gains `text?`, `blockedBy?` (`RFF+EQ`) | pos 00220/00230/00520; validate cross-checks them. |
| `Equipment` adds `kind` (`EQD` 8053: CN, BB, BL, CH, TE, DPL), `idList?` (C237.1131 raw), `sizeTypePartial`, `sequence?` (`RFF+SQ`), `slotOwner?` (`NAD+GF`), `attached[]` (`EQA`: kind, id), `extensions?` | pos 00250/00260/00300/00420. `idKind` gains `"tbn"` and `"breakbulk"` (C237.1131 `TBN`/`BBID`, pos 00250). |
| `ports.other: { qualifier: string; port: PortRef }[]`; `ports.onCarriage?` (`TDT+30`) | 64/65/68/70/76/97/198 (v3), 152 (v2) differ by version; keep the qualifier, do not translate. |
| `reefer.schedule?: { from?: DateValue; setTemp?; range? }[]`; `setTemp`/`range` = first SG9 instance | v3 SG9 repeats with `DTM+194`; the first instance is the default (§5.7.1, Q-TMP-1). |
| `oog` values become `Length { value: number; unit: "CMT" \| "MMT" \| "INH" }` per side | v3 allows `MMT`; units may differ per `DIM` (Q-DIM-2). |
| `DangerousGood` adds `regulation: "IMD" \| "CFR"`, `amendment?`, `subsidiaryRisks`, `segregationGroups`, `technicalName`, `aggregateState`, `specialHazards`, `specialQuantity`, `bookingRef`, `measurements`, `contacts`; `limitedQuantity` and `marinePollutant` are dropped | pos 00450–00510. The MIG gives no meaning for `HAZ:P` or `QTY:TLQ`, so they stay raw codes instead of booleans. |
| `PartyRef` adds `agency?` | v2 BIC/SCAC (agency 20/166) vs v3 306. |

`StowagePlan.extensions` holds version data with a fixed key set (`documentNumber`, `messageDate`,
`parties`, `relatedMessages`, `unmapped`, …); `Equipment.extensions` holds `maxStackWeight`,
`vcg`, `atmosphere`, `dimensions` (DIM 1/10/17–23), `vgmDocs`, `transportPriority`, `hsCodes`.

**Locations.** One `StowageLocation` per distinct position, message order. A second v3 SG6 with
the same `LOC+147` is merged into the first with `BPL-SYN-006` info (Q-STR-2): its equipment is
appended, each keeping its own `source`, and its group span is added to `sourceGroups`, so
validate (POS-002) still sees that two groups declared the same cell. `status`: `blocked` if `FTX+AGW`; `occupied` if ≥ 1 SG7; else `empty`.

**Positions** (`position.ts`). 7 digits → `BBBRRTT`; 6 digits `BBRRTT` → `0` prepended (README
§8.1) with info. Deck: tier ≥ 82 → `deck`; tier < 72 → `hold`; 72–80 → `unknown` (both ISO 9711
82 and SMDG Rec. #1 72 start values hold, Q-LOC-2). The 72–80 `unknown` band is resolved later by
vessel-aware support (OpenVesselDefinition, README §11.10), not by the parser. No bay-parity
logic here.

### 3. Version detection (`detect.ts`)

`UNH` S009: 0065 `BAPLIE`, 0052 `D`, 0054 release, 0057 association.

| 0054 | 0057 | Result |
|---|---|---|
| `13B` | `SMDG31` | v3, `"3.1"` (3.1.1 is editorial, same code) |
| `13B` | `SMDG30` or missing | v3, `"unknown"` + `BPL-SYN-008` warning |
| `95B` | `SMDG22` | v2, `"2.2"` (Q-V2-VER-1) |
| `95B` | `SMDG2x` other / missing | v2, `"unknown"` + warning (EXCELEDI has no 0057) |
| inconsistent or other | – | heuristic + warning |

Heuristic (first 200 segments, no backtracking): `UNS+D` or `CNT` present → v3 (both mandatory in
v3, absent in v2); `EQD` before any `LOC+9/11` after `LOC+147` → v3; else v2. `options.version`
overrides detection (diagnostic still emitted if S009 disagrees).

### 4. Grammar engine (`grammar/`, shared by v2 and v3)

Each MIG tree is a data table (`v3/grammar.ts` from `baplie-3.1.md` §2, `v2/grammar.ts` later):

```ts
type Node = SegmentRule | GroupRule;
interface SegmentRule { tag: string; when?: (s: Segment) => boolean; usage: "M"|"R"|"C"|"D"|"O"; max: number; pos: string }
interface GroupRule  { group: string; usage; max; pos; children: Node[] } // children[0] is the trigger
```

The engine is a pushdown state machine over `iterSegments` (segments not retained):

1. In the current group, search forward from the last matched child for a segment rule or a
   group trigger that matches (`tag` + optional `when`, e.g. v2 `LOC` with 3227 = `147` opens
   grp2, other `LOC` are ports). A match on an earlier-or-same child repeats it (max checked).
2. No match → close the group (check `M`/`R` children seen → `BPL-SYN-005`) and retry in the
   parent. At root with no match → `BPL-SYN-006` error, segment goes to `unmapped`, state kept.
3. Exceeding `max` → `BPL-SYN-006` error; the segment is still mapped.
   `D` (dependent) is never checked by the engine: conditions are business rules (validate).

Output: events `open(group)`, `segment(rule, seg)`, `close(group)`. The version mapper
(`v3/mapper.ts`) is a visitor over these events; it never looks ahead.

### 5. Qualifier tables

`v3/qualifiers.ts` maps every used code to a target plus its MIG reference, e.g.

```ts
export const MEA_6313 = {
  AET: { to: "weights.grossKg", ref: "3.1.1 pos 00270" },
  VGM: { to: "weights.vgmKg",   ref: "3.1.1 pos 00270, §5.11" },
  T:   { to: "weights.tareKg",  ref: "3.1.1 pos 00270" }, /* BRK, BRJ, AAO, AAS, ZO, BRL … */
} as const satisfies QualifierTable;
```

Tables: BGM 1001/1373, DTM 2005, RFF 1153 (header, SG6, SG7), NAD 3035, LOC 3227 (SG5, SG8),
EQD 8053, C237.1131, MEA 6311/6313, DIM 6145, FTX 4451, TMP 6245, RNG 6167, DGS 8273, ATT 9017/C955,
EQA 8053. Units: `KGM` → kg; `LBR` → kg ×0.45359237 (v2); `TNE` ×1000; temperatures and lengths
keep their unit. A code absent from its table is unmapped (§6), never guessed.

### 6. Unmapped data

`plan.extensions.unmapped: UnmappedSegment[]`:
`{ tag, raw, source, path /* "SG6/SG7/SG9" */, reason: "unknown-segment" | "unknown-qualifier" |
"out-of-order" | "malformed", position?, equipmentId? }` (`malformed` = qualifier known, value
unusable, e.g. the example typo `CNT+8+3`). `raw` is the segment re-serialised with the
message's separators (`edifact/serialize`). Each gives `BPL-SYN-007` info (`BPL-SYN-006` error for
out-of-order). Elements the MIG marks `X` inside a mapped segment are ignored (the span lets a
tool re-read them; `keepRaw` fills `SourceSpan.raw`).

### 7. Tolerance (ADR 0002 §3)

Accepted variants are mapped and give one **info** diagnostic per variant per message (first
span + occurrence count, so 9 999 `LOC+147` without agency make one line). `migRef` names the
question id. Rule id: **`BPL-SYN-009`** (info, "known variant accepted"), distinct from
`BPL-SYN-007` (truly unknown data).

| # | Variant | Ver. | Mapping | Ref |
|---|---|---|---|---|
| 1 | `RNG+5` (reference `4`) | v2 | `reefer.range` | Q-V2-TMP-1 |
| 2 | `DIM+9` = over-height in v2, `13` in v3; the other version's code | both | own code → `oog.height`; other → unmapped | Q-V2-DIM-1 |
| 3 | VGM: v2 `MEA+VGM++KGM` (6311) is the v2 reference, v3 `MEA+AAE+VGM` (6313); cross-version form | both | own form → `vgmKg`, no diag; other → unmapped | Q-V2-MEA-1, Q-VGM-1 |
| 4 | `LOC+11` = first or final POD (v2); kept as sent. One note per message when `LOC+13`/`LOC+83` is sent in the same cell (the reading of example #2 is then possible) | v2 | `ports.discharge`; note only in that case (validate decides) | Q-V2-LOC-1 |
| 5 | `LOC+12` | v3 | unmapped | Q-LOC-3 |
| 6 | `LOC+11` with C517 `16`/`6` | v3 | `ports.discharge` | Q-LOC-3 |
| 7 | 2-digit-year DTM 101/201/301; `UNB` S004 8-digit date | v2, both | `DateValue` without `iso` / with `iso` | Q-V2-DTM-1, Q-UNB-1 |
| 8 | `LOC+147` without 1131/3055 (v2: without 3055, 1131 is not used there) | both | `scheme: iso9711` when 6/7 digits | Q-LOC-1, Q-V2-LOC-3 |
| 9 | 6-digit `BBRRTT` | both | `0` prepended | README §8.1 |
| 10 | `FTX+AGW` list `STOWLOC` (vs `BLOCKING`) | v3 | `blockReason.list` kept, codes not translated | Q-BLK-1 |
| 11 | `TSR` C537 `1::306` (vs `PRI`/`ZZZ`) | v3 | `transportPriority` | Q-TSR-1 |
| 12 | `MEA+AAE+VCG` (vs `BRJ`), `ZC2` (vs `BRL`) | v3 | `vcg`, `atmosphere.co2` | Q-MEA-1/2 |
| 13 | `TDT` C222 one or two `+` short (element 7 or 6), compact `id:11:NAME` (§5.12), empty C222.1131 with agency 11/296 | v3 | `vessel.imo` / `callSign` | Q-TDT-1 |
| 14 | `BGM` stage in 4343; C002 `659::LOADONLY` (3rd component) | v3 | `stage`, `scopeDetail` | Q-BGM-2 |
| 15 | `BGM` stage `X38`/`X39`/`39` | v3 | `stage: unknown` (no guess) | Q-BGM-1 |
| 16 | `EQD` 8249 filled (`2`); C237 without 1131 | v3 | `extensions.equipmentStatus`; `idKind` by shape | Q-EQD-1 |
| 17 | `RFF+SQ+1` (plus) | v3 | `sequence` | Q-RFF-1 |
| 18 | `NAD+CA` in SG7 | v3 | `extensions.parties` (not `operator`) | Q-NAD-1 |
| 19 | `DGS` amendment in 8078; decimal/negative flashpoint | v3 | `amendment`, `flashpoint` | Q-DGS-1 |
| 20 | `ATT` PSN/TNM/BNR in `:::TEXT` / `::ZZZ` layout | v3 | `properShippingName`, … | Q-ATT-1 |
| 21 | Header `RFF+AGO`, header `NAD+CA`, voyage-group `FTX` (X in ch. 4); one note each | v2 | `extensions.relatedMessages` / `parties` / `notes`; other qualifiers unmapped | Q-V2-STR-2 |
| 22 | `RFF+BM:1` dummy (also `BN`, `ZZZ`) | v2 | ignored, no diag | Q-V2-STR-4 |
| 23 | `NAD+CF` in grp3 (only `CA` defined) | v2 | `operator`; `CA` goes to `extensions.parties`, no diag | Q-V2-NAD-1 |

**v2 reference forms** (no diag, they are what the 2.2.1 manual defines): `RNG+4`, `DIM+9`,
`MEA+VGM++KGM` (6311), `MEA+WT`, `LOC+147` with 3055 `5`/`87`/`ZZZ` (`ZZZ` = agreed non-ISO:
`scheme: unknown`, raw kept, never normalised), `NAD+CA`. Rows 2–3 are symmetric: `DIM+13` and
`MEA+AAE+VGM` (the v3 forms) in a v2 message are **not** accepted, they are unmapped like the v2
forms in a v3 message. A missing `RFF` in grp2 (M9, Q-V2-STR-4 is still open) is **not**
tolerated: `BPL-SYN-005` error per cell, so stowcheck-style samples report one per cell.

Example typos outside this list (`CNT+8+3`, `DIM+13+CMT+::68`, `MEA+AEE`) are **not** tolerated:
unmapped + `BPL-SYN-007`.

### 8. Diagnostics emitted by the mapper

Only `BPL-SYN-005` (mandatory segment/group missing, error), `-006` (order/nesting/max, error;
duplicate SG6: info), `-007` (unmapped, info), `-008` (version not identifiable, warning), `-009`
(known variant accepted, info), `-010` (additional message not mapped, warning). README §11.1
gains rows 009 and 010. Business checks (`CNT` vs SG7 count, check digits,
bay parity, `D` conditions) belong to `validate`.

### 9. v2 mapper decisions (M2c)

- v2 hangs cargo data on the cell (grp2), not on the equipment: one `Equipment` is created when
  the cell opens and receives the cell data and the grp3 `EQD`. Repeated cells with one
  `LOC+147` merge like v3 (`BPL-SYN-006` info, `sourceGroups`); a second grp3 in a cell is a
  further unit without cargo data.
- `reefer` exists only with `TMP` or `RNG`: `active` = `TMP` present, so a dry reefer has no
  `reefer` (as in v3 without SG9). `RNG` alone gives `active: false` with the range kept.
- `RFF+BM`/`ET`/`ZZZ` with a real value → `extensions.references`; only `BN` → `bookingRefs`.
- `EQD+BB` → `idKind: "breakbulk"`; other ids by shape (v2 cannot declare non-ISO). Size-type
  placeholders `x999`/`xx99`/`9999` → `sizeTypePartial`, no type group, no height for `x999`.
- `FTX+HAN`/`CLR`/`SIN` codes keep the list markers `BAPLIE2.2.1-FTX-HAN` / `-CLR` / `-SIN`;
  a code outside the manual's table is unmapped. `SIN` text → `freeTexts`.
- DG: `DGS` C235 (element 8) and C236 (element 9) follow the unused 8126; labels are kept as sent
  in `labelMarkings` because the manual does not say whether the primary class is repeated
  (Q-V2-DGS-1), so `subsidiaryRisks` stays empty. `FTX+AAD`/`AAC` 4440.2/.3 → `netWeightKg`,
  `plannerRef`.
- Model additions: `extensions.messageFunction` (BGM 1225), `meta.interchange.communicationsAgreementId`
  (UNB 0032), `vessel.nationality`, `EquipmentExtensions.packages` (`GID`), and the v2 `DangerousGood`
  fields above (`imdgPage`, `hazardIdNumber`, `substanceNumber`, `labelMarkings`, `netWeightKg`,
  `plannerRef`).

## Consequences

- README §9 is replaced by a short summary linking to this ADR and the exported types; v2 (M2c) only adds `v2/grammar.ts`,
  `v2/qualifiers.ts`, `v2/mapper.ts` (plus `mapper-base.ts`, the plumbing both mappers share).
- Each tolerance row has a unit test; the list grows only with a new `Q-*` entry.
