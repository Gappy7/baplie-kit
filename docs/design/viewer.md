# 3D / 2D viewer

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

## 14. 3D / 2D viewer

**Stack:** Vite + React + TypeScript + **React Three Fiber** + drei; parsing in a **Web Worker** (`@baplie-kit/core` is isomorphic); state with Zustand; static deploy (GitHub Pages / Vercel / Cloudflare Pages). **No backend. No analytics on file contents.**

Views:
1. **Vessel 3D** — instanced meshes (one `InstancedMesh` per size class) for performance (target: 24 000 TEU at 60 fps on a mid-range laptop). Hull: simple procedural hull when no vessel definition; real bay/row/tier grid when an OpenVesselDefinition is loaded.
2. **Bay plan 2D** — classic cross-section per bay (rows × tiers), hold and deck separated, SVG or Canvas; printable / exportable PDF.
3. **Table** — virtualized list of all equipment with column filters, linked selection.
4. **Diagnostics panel** — validator output; clicking a diagnostic flies the camera to the slot.
5. **Diff mode** — load two files, color-coded changes.

Color modes: by POD (stable palette per UN/LOCODE), by operator, by type (reefer/DG/OOG/empty), by weight (sequential scale), by diagnostic severity.

Accessibility: keyboard navigation between bays, color-blind-safe palettes, every color mode also shown as text in the inspector.

Demo files: the viewer ships with **synthetic realistic demo plans** (§18) so the site is useful without any private data.
