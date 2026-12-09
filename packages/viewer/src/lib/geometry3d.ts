import { decodeSizeType } from "@baplie-kit/core";
import type { UnitRow } from "./view-index.js";

/**
 * Pure mapping from a BAPLIE position to metres (ADR 0005 §8). Axes: x towards the stern (bay 01
 * is forward), y up, z to port. No three.js here, so it is unit-testable.
 */

export const FT = 0.3048;
/** Distance between two odd bays (one 20' slot incl. the cell-guide gap). */
export const SLOT = 6.4;
/** Distance between two lanes (rows), 8' wide boxes plus guides. */
export const LANE = 2.65;
/** Height of one tier level: a 9'6" box plus clearance, so 8'6" and 9'6" units share a grid. */
export const LEVEL = 9.5 * FT + 0.12;
/** Clearance taken by the hatch cover between the hold and the deck. */
export const HATCH = 0.7;
/** Gap between the hold and the "deck/hold unknown" band (tiers 72–80, drawn below, as in 2D). */
export const UNKNOWN_GAP = 5;
export const UNKNOWN_LEVELS = 5;
export const WIDTH = 8 * FT;

export type Band = "hold" | "deck" | "unknown";

/** Same split as the 2D view (`view-index.ts`): 02–70 hold, 72–80 unknown, 82+ deck. */
export const bandOfTier = (tier: number): Band =>
  tier >= 82 ? "deck" : tier < 72 ? "hold" : "unknown";

export interface Layout {
  /** Row 00 exists, so odd and even rows are a full lane off the centreline. */
  centreRow: boolean;
  holdLevels: number;
  deckLevels: number;
}

export function makeLayout(units: readonly UnitRow[]): Layout {
  let centreRow = false;
  let holdLevels = 1;
  let deckLevels = 1;
  for (const u of units) {
    if (u.row === 0) centreRow = true;
    if (u.tier === undefined) continue;
    const b = bandOfTier(u.tier);
    if (b === "hold") holdLevels = Math.max(holdLevels, levelOf(u.tier, b) + 1);
    else if (b === "deck") deckLevels = Math.max(deckLevels, levelOf(u.tier, b) + 1);
  }
  return { centreRow, holdLevels, deckLevels };
}

/** Level within the band: hold 02 → 0, deck 82 → 0, unknown 72 → 0. */
export function levelOf(tier: number, band: Band = bandOfTier(tier)): number {
  const base = band === "deck" ? 82 : band === "unknown" ? 72 : 2;
  return Math.max(0, Math.round((tier - base) / 2));
}

/** Along the ship: odd bays are 20' slots, an even bay sits between its two odd neighbours. */
export const bayX = (bay: number): number => (bay * SLOT) / 2;

/** Across the ship: even rows to port (+z), odd to starboard (-z), 00 on the centreline. */
export function rowZ(row: number, centreRow: boolean): number {
  if (row === 0) return 0;
  const lanes = Math.ceil(row / 2) - (centreRow ? 0 : 0.5);
  return (row % 2 === 0 ? 1 : -1) * lanes * LANE;
}

/** Underside of a tier level. */
export function tierY(tier: number, layout: Layout): number {
  const band = bandOfTier(tier);
  const level = levelOf(tier, band);
  if (band === "hold") return level * LEVEL;
  if (band === "deck") return layout.holdLevels * LEVEL + HATCH + level * LEVEL;
  return -UNKNOWN_GAP - (UNKNOWN_LEVELS - level) * LEVEL;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Centre of the cell footprint at the underside of the tier. */
export function positionToXYZ(bay: number, row: number, tier: number, layout: Layout): Vec3 {
  return { x: bayX(bay), y: tierY(tier, layout), z: rowZ(row, layout.centreRow) };
}

export interface SizeClass {
  key: string;
  lengthFt: 20 | 40 | 45;
  heightFt: 8.5 | 9.5;
  /** Metres: length (x), height (y), width (z). */
  dims: [number, number, number];
}

const classes = new Map<string, SizeClass>();
function sizeClassOf(lengthFt: 20 | 40 | 45, heightFt: 8.5 | 9.5): SizeClass {
  const key = `${String(lengthFt)}x${String(heightFt)}`;
  let c = classes.get(key);
  if (!c) {
    c = { key, lengthFt, heightFt, dims: [lengthFt * FT, heightFt * FT, WIDTH] };
    classes.set(key, c);
  }
  return c;
}

/** ISO 6346 length and height of the size-type; else 20' for an odd bay, 40' for an even one. */
export function sizeClass(u: Pick<UnitRow, "sizeType" | "lengthFt" | "bay">): SizeClass {
  const info = u.sizeType ? decodeSizeType(u.sizeType) : undefined;
  const len = info?.lengthFt ?? u.lengthFt;
  const lengthFt =
    len === 45
      ? 45
      : len !== undefined && len >= 40
        ? 40
        : len === 20
          ? 20
          : (u.bay ?? 0) % 2 === 0
            ? 40
            : 20;
  const heightFt = info?.heightFt !== undefined && info.heightFt >= 9 ? 9.5 : 8.5;
  return sizeClassOf(lengthFt, heightFt);
}

export interface Filters3D {
  hideDeck: boolean;
  hideHold: boolean;
  onlyDiagnostics: boolean;
}

export const NO_FILTERS: Filters3D = { hideDeck: false, hideHold: false, onlyDiagnostics: false };

export interface InstanceClass {
  cls: SizeClass;
  count: number;
  /** Unit index (in `view.units`) per instance. */
  units: Uint32Array;
  /** Column-major 4×4 matrices, translation only, 16 floats per instance (box centre). */
  matrices: Float32Array;
}

/** Whether a placed unit is drawn under the filters. */
export function isShown(u: UnitRow, f: Filters3D): boolean {
  if (u.bay === undefined || u.row === undefined || u.tier === undefined) return false;
  if (f.onlyDiagnostics && u.diags.length === 0) return false;
  const band = bandOfTier(u.tier);
  return !((band === "deck" && f.hideDeck) || (band === "hold" && f.hideHold));
}

/** One instance list per size class (stable order: by length, then height). */
export function buildInstances(
  units: readonly UnitRow[],
  layout: Layout,
  filters: Filters3D = NO_FILTERS,
): InstanceClass[] {
  const groups = new Map<string, { cls: SizeClass; idx: number[] }>();
  for (const u of units) {
    if (!isShown(u, filters)) continue;
    const cls = sizeClass(u);
    const g = groups.get(cls.key);
    if (g) g.idx.push(u.i);
    else groups.set(cls.key, { cls, idx: [u.i] });
  }
  return [...groups.values()]
    .sort((a, b) => a.cls.lengthFt - b.cls.lengthFt || a.cls.heightFt - b.cls.heightFt)
    .map(({ cls, idx }) => {
      const matrices = new Float32Array(idx.length * 16);
      idx.forEach((ui, n) => {
        const u = units[ui] as UnitRow;
        const p = positionToXYZ(u.bay as number, u.row as number, u.tier as number, layout);
        const o = n * 16;
        matrices[o] = 1;
        matrices[o + 5] = 1;
        matrices[o + 10] = 1;
        matrices[o + 12] = p.x;
        matrices[o + 13] = p.y + cls.dims[1] / 2;
        matrices[o + 14] = p.z;
        matrices[o + 15] = 1;
      });
      return { cls, count: idx.length, units: Uint32Array.from(idx), matrices };
    });
}

/** Centre of a unit's box, for the camera and the selection outline. */
export function unitCentre(u: UnitRow, layout: Layout): Vec3 & { size: [number, number, number] } {
  const cls = sizeClass(u);
  const p = positionToXYZ(u.bay as number, u.row as number, u.tier as number, layout);
  return { x: p.x, y: p.y + cls.dims[1] / 2, z: p.z, size: cls.dims };
}

export interface Hull {
  minX: number;
  maxX: number;
  /** Half beam (m) and the height of the hold (m). */
  halfBeam: number;
  holdHeight: number;
  deckTop: number;
  hatches: { x: number; length: number }[];
}

/** Procedural hull and hatch covers from the occupied extent (no vessel definition, README §14). */
export function hullOf(units: readonly UnitRow[], layout: Layout): Hull {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let lane = 1;
  const evens = new Set<number>();
  for (const u of units) {
    if (u.bay === undefined || u.row === undefined) continue;
    const half = sizeClass(u).dims[0] / 2;
    minX = Math.min(minX, bayX(u.bay) - half);
    maxX = Math.max(maxX, bayX(u.bay) + half);
    lane = Math.max(lane, Math.abs(rowZ(u.row, layout.centreRow)));
    evens.add(u.bay % 2 === 0 ? u.bay : u.bay % 4 === 1 ? u.bay + 1 : u.bay - 1);
  }
  if (!Number.isFinite(minX)) {
    minX = 0;
    maxX = SLOT * 2;
  }
  const holdHeight = layout.holdLevels * LEVEL;
  return {
    minX,
    maxX,
    halfBeam: lane + WIDTH / 2 + 0.6,
    holdHeight,
    deckTop: holdHeight + HATCH + layout.deckLevels * LEVEL,
    hatches: [...evens].sort((a, b) => a - b).map((b) => ({ x: bayX(b), length: SLOT * 2 - 0.3 })),
  };
}

export type Preset = "overview" | "side" | "top" | "aft" | "bay";

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

const FOV = 40;
/** Distance at which `size` metres fill the view across the narrower axis. */
const fit = (size: number, aspect: number): number =>
  size / (2 * Math.tan((FOV / 2) * (Math.PI / 180)) * Math.min(1, aspect));

/** Camera pose of a preset. `at` is the x of the bay to focus (bay preset). */
export function presetPose(name: Preset, hull: Hull, aspect: number, at?: number): CameraPose {
  const cx = (hull.minX + hull.maxX) / 2;
  const len = hull.maxX - hull.minX;
  const cy = hull.deckTop / 2;
  const tgt: [number, number, number] = [cx, cy, 0];
  switch (name) {
    case "side":
      return { position: [cx, cy, fit(len * 1.15, aspect)], target: tgt };
    case "top":
      return { position: [cx, fit(len * 1.15, aspect) + hull.deckTop, 0.001], target: [cx, 0, 0] };
    case "aft": {
      const d = fit(hull.halfBeam * 3.4, aspect) + len * 0.15;
      return { position: [hull.maxX + d, hull.deckTop * 1.2, 0.001], target: [cx, cy, 0] };
    }
    case "bay": {
      const x = at ?? cx;
      const d = fit(hull.halfBeam * 2.6, aspect);
      return { position: [x + d * 0.45, hull.deckTop * 1.1, d * 0.9], target: [x, cy, 0] };
    }
    default: {
      const d = fit(len, aspect) * 0.8;
      return { position: [cx + d * 0.55, hull.deckTop + d * 0.35, d * 0.75], target: tgt };
    }
  }
}

/** Camera pose that frames one unit from the side it is on, above and a little aft. */
export function unitPose(c: Vec3): CameraPose {
  const side = c.z < 0 ? -1 : 1;
  return { position: [c.x + 14, c.y + 22, c.z + side * 38], target: [c.x, c.y, c.z] };
}
