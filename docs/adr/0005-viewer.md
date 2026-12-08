# ADR 0005 — Viewer (M5a: 2D bay plan, table, diagnostics)

- Status: accepted
- Date: 2026-12-08

## Context

README §14 asks for a static, client-side viewer over `@baplie-kit/core` and `validate`. M5a
ships everything but the 3D view (M5b) and diff mode (v0.2). README §23: no network with file
contents.

## Decision

### 1. Users and the 10-second test

| User | Job | Must see in 10 s |
|---|---|---|
| Planner checking a received BAPLIE | Is this plan complete and sane for my port? | Vessel, voyage, ports, unit/TEU counts, error/warning counts, a bay with POD colors |
| Developer debugging EDI | Why does this file fail, and where? | Diagnostics list grouped by rule; one click → cell, unit and source segment |

### 2. Layout (≥ 1280 × 720)

- **Top bar:** file drop / open button, demo picker (4 plans, "issues" first), privacy note.
- **Header strip:** vessel name, IMO, call sign, voyage, departure → next port, version/scope/stage,
  units, TEU, reefers, DG, OOG, empties; counters error / warning / info (clickable filters).
- **Main area, tabs:** *Bay plan* (default) · *3D* (disabled, "M5b") · *Table*.
- **Right column (360 px):** diagnostics panel (top, resizable) and selection inspector (bottom).
  Below 1440 px the column stays; the bay plan scales its cell size to fit.
- **Landing (no file):** one-sentence description, "Your file never leaves your browser", two
  large buttons "Try the demo with issues" and "Open a file" (drop works anywhere), the other
  demos, links to GitHub and the docs.
- **Error states**, never a blank screen: empty file, oversized file (> 50 MB), not a BAPLIE (no
  `UNH` with `BAPLIE`), worker crash or timeout. Each shows what happened and the two landing
  buttons; a React error boundary catches render failures the same way.
- **Below 1280 px:** a "Best viewed on a desktop" notice replaces the layout.

### 3. 2D bay plan

- One **40' bay position** at a time: even bay `B` shows its slots plus the odd bays `B-1`/`B+1`.
  A cell drawn whole = 40' (even bay); a cell split fore/aft = 20' units in `B-1` / `B+1`. Odd bays
  without an even partner are shown alone. Pairing reads `index.overlap` logic; no vessel file.
- Cross-section: rows centred (odd starboard → right … even port → left, SMDG convention, row 00 in
  the middle), tiers bottom-up; **deck above, hold below**, separated by a hatch-cover band.
  Tiers 72-80 (`unknown` deck) are drawn in a third band, labelled "deck/hold unknown".
- **Bay navigator:** strip of all bays with a fill sparkline (units per bay) and per-bay
  diagnostic dots; ←/→ and PageUp/PageDown move, Home/End jump.
- **Color modes:** POD, operator, type (reefer / DG / OOG / empty / dry, priority DG > OOG >
  reefer > empty), weight (sequential, 5 bins), diagnostic severity. Legend under the plan, with
  counts for the bay. Categorical palette = 10 color-blind-safe hues (Okabe-Ito + extensions);
  past 10 POD/operators, extra values get hue + hatch pattern. Each cell also shows a 3-char text
  (POD code, operator, weight in t, or flags `R`/`D`/`O`/`E`), so color is never the only cue.
- Keyboard: cells are a roving-tabindex grid (arrows move, Enter selects). Cells have `aria-label`
  ("0120682 MSKU…, POD NLRTM, 24.1 t, reefer").
- Rendering: SVG (≤ ~600 cells per bay pair); no Canvas needed at this size.

### 4. Table

Virtualized rows (`@tanstack/react-virtual`): position, id, size-type, status, POL, POD, operator,
VGM, flags, worst severity. Sort per column, text filter, filter chips (reefer, DG, OOG, has
diagnostics). Row click = selection.

### 5. Architecture

- Vite + React 19 + TS. State in one **Zustand** store: `plan`, `diagnostics`, `index`, `ui`
  (`tab`, `bay`, `colorMode`, `filters`), `selection: { position?, equipmentId? }`.
- **Linked selection:** diagnostic click, cell click and row click all set `selection`; the bay
  plan switches to the selected bay, the table scrolls to the row, the inspector shows the unit.
- **Worker** (`src/worker/`): parses and validates off the main thread, then builds the view index
  (bays, per-bay cells, per-position worst severity, counts) and posts it with the plan.
  Typed protocol, versioned:

```ts
type ToWorker = { type: "load"; id: number; name: string; bytes: ArrayBuffer };
type FromWorker =
  | { type: "progress"; id: number; stage: "parse" | "validate" | "index" }
  | { type: "loaded"; id: number; plan: StowagePlan; diagnostics: Diagnostic[]; summary; view: ViewIndex; timings }
  | { type: "failed"; id: number; message: string };
```

  Bytes are transferred (zero-copy); stale responses (older `id`) are dropped. Bounds of README §23
  come from `core` options; the worker adds a 30 s timeout handled by the main thread.
- **Refdata:** only `embeddedDatasets` (IMDG). UN/LOCODE, terminals and liners are not
  redistributable, so those rules are skipped and their `BPL-VAL-001` infos shown as such. No
  fetch, no CDN: fonts are self-hosted.
- **Demos:** the four `fixtures/demo/*.edi` (featured: `feeder-1000teu-issues.edi`, the feeder
  plan with ~15 `tools/synth` mutations, listed in `fixtures/demo/README.md`). Demo operators are
  fictional codes (`XKA`…, absent from the SMDG list) and ids use invented owner prefixes; no real
  company appears. The demos are copied as static assets at build time and fetched
  same-origin on demand (only demo bytes cross the network, never user files).
- **Privacy:** no upload, no analytics, no `localStorage` of file content.

### 6. Performance

Target: `large-20000teu.edi` (11 971 units, 1.7 MB) interactive in < 2 s on a laptop. Budget:
parse ≈ 500 ms, validate ≈ 500 ms, index ≈ 100 ms, clone + first render ≈ 300 ms. Timings are
shown in a dev overlay and asserted loosely (< 4 s) in the Playwright smoke test.

### 7. Testing

Vitest: store reducers (selection, bay navigation, filters), worker protocol (handler run in
process, stale id dropped, failure path), view-index builder (pairing, deck bands). Playwright:
load demo → bay plan visible → click a diagnostic → cell selected; screenshots for review.

## Consequences

- M5b adds a *3D* tab reading the same store and index; no new protocol message.
- Diff mode (v0.2) reuses the worker with a second `load`.
