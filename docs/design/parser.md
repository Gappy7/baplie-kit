# Parser specification

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

## 10. Parser specification

### 10.1 Syntax layer (`core/src/edifact`)

- `UNA` service string advice: custom separators (component `:`, data `+`, decimal `.`/`,`, release `?`, repetition, segment terminator `'`). Default separators when absent.
- Release character handling (`?+`, `?:`, `?'`, `??`).
- Tolerate **CR/LF**, wrapped lines, trailing whitespace, BOM, missing final terminator (diagnostic, not crash).
- Charsets: syntax identifiers `UNOA`, `UNOB`, `UNOC` (ISO 8859-1), `UNOY` (UTF-8). Input as `Uint8Array` → decode per `UNB`; fallback latin1 + diagnostic.
- Envelope: `UNB/UNZ`, `UNG/UNE` (optional), `UNH/UNT`; control counts and references checked (`UNT` segment count, `UNZ` message count, matching refs).
- Output: `Segment { tag, elements: string[][], span }` — elements as component arrays, original text preserved.
- Performance target: **≥ 25 MB/s** for full tokenize; the streaming iterator avoids retaining segments for large files. A 20 000-container BAPLIE parses in < 300 ms.
- Streaming API (`iterSegments`) for very large files and Web Workers.

### 10.2 Version detection (`core/src/baplie/detect.ts`)

From `UNH` S009: message type `BAPLIE`, version `D`, release `95B`/`13B`, association code `SMDG2x`/`SMDG3x`. If inconsistent/missing → heuristics (presence of `UNS`, `CNT`, segment group shapes) + `warning`.

### 10.3 Semantic mappers (`core/src/baplie/v2`, `v3`)

- Implement the **segment group trees from the MIGs** as explicit grammars (table-driven state machines), not ad-hoc lookahead.
- Every qualifier used (`LOC+147/9/11/83/…`, `MEA+WT/VGM…`, `NAD+CA/CF…`, `EQD+CN…`, `FTX+AAA/HAN/AGW…`, `RFF+BM/BN…`, `TMP+2`, `DGS+IMD`, `DIM+…`) is mapped through a **qualifier table** with MIG references in comments.
- Unknown segments/qualifiers are **kept** in `extensions.unmapped` with a `info` diagnostic — never dropped silently.
- Units normalized (KGM/LBR → kg, CEL/FAH kept with unit, CMT/INH kept with unit).

> ⚠️ Do not guess semantics. If a qualifier's meaning cannot be traced to a MIG or UN/EDIFACT code list, map it to `unmapped` and open an issue.
