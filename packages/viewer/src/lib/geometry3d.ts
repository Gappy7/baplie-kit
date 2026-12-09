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

/** Keel clearance: the hull reaches this far below the hold floor (double bottom). */
export const DOUBLE_BOTTOM = 1.5;
const HOUSE_LENGTH = 12;

export interface Bounds {
  min: Vec3;
  max: Vec3;
}

export interface Deckhouse {
  /** "gap": in an empty bay position about 3/4 along the ship; "aft": on a stern extension. */
  position: "gap" | "aft";
  x: number;
  length: number;
  width: number;
  /** Height above the main deck. */
  height: number;
}

export interface Hull {
  /** Extent of the occupied bays (x). */
  minX: number;
  maxX: number;
  /** Length of the tapered bow ahead of `minX`, and where the stern ends. */
  bowLength: number;
  sternX: number;
  /** Half beam (m) and the height of the hold (m). */
  halfBeam: number;
  holdHeight: number;
  deckTop: number;
  hatches: { x: number; length: number }[];
  house: Deckhouse;
  /** Everything drawn (hull, stacks, house, funnel and the unknown band when present). */
  bounds: Bounds;
}

/** Deckhouse in a free 40' position at about 3/4 of the length, else on the stern. */
function placeHouse(
  evens: number[],
  minX: number,
  maxX: number,
  width: number,
  deckLevels: number,
) {
  const height = Math.max(12, deckLevels * LEVEL + HATCH + 5);
  const xs = evens.map(bayX);
  let best: { x: number; score: number } | undefined;
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i] as number;
    const b = xs[i + 1] as number;
    const free = b - a - SLOT * 2;
    const x = (a + b) / 2;
    const ratio = (x - minX) / Math.max(1, maxX - minX);
    if (free < HOUSE_LENGTH - 0.5 || ratio < 0.5 || ratio > 0.92) continue;
    const score = Math.abs(ratio - 0.75);
    if (!best || score < best.score) best = { x, score };
  }
  return best
    ? {
        house: { position: "gap" as const, x: best.x, length: HOUSE_LENGTH - 1, width, height },
        sternX: maxX + 3,
      }
    : {
        house: {
          position: "aft" as const,
          x: maxX + 1.5 + HOUSE_LENGTH / 2,
          length: HOUSE_LENGTH,
          width,
          height,
        },
        sternX: maxX + HOUSE_LENGTH + 3,
      };
}

/** Procedural hull, hatch covers and deckhouse from the occupied extent (no vessel definition). */
export function hullOf(units: readonly UnitRow[], layout: Layout): Hull {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let lane = 1;
  let unknown = false;
  const evens = new Set<number>();
  for (const u of units) {
    if (u.bay === undefined || u.row === undefined) continue;
    const half = sizeClass(u).dims[0] / 2;
    minX = Math.min(minX, bayX(u.bay) - half);
    maxX = Math.max(maxX, bayX(u.bay) + half);
    lane = Math.max(lane, Math.abs(rowZ(u.row, layout.centreRow)));
    evens.add(u.bay % 2 === 0 ? u.bay : u.bay % 4 === 1 ? u.bay + 1 : u.bay - 1);
    if (u.tier !== undefined && bandOfTier(u.tier) === "unknown") unknown = true;
  }
  if (!Number.isFinite(minX)) {
    minX = 0;
    maxX = SLOT * 2;
  }
  const holdHeight = layout.holdLevels * LEVEL;
  const sorted = [...evens].sort((a, b) => a - b);
  const halfBeam = lane + WIDTH / 2 + 0.6;
  const { house, sternX } = placeHouse(sorted, minX, maxX, halfBeam * 1.7, layout.deckLevels);
  const bowLength = Math.max((maxX - minX) * 0.12, halfBeam * 2.2);
  const deckTop = holdHeight + HATCH + layout.deckLevels * LEVEL;
  const top = Math.max(deckTop, holdHeight + house.height + 9);
  const bottom = unknown ? tierY(72, layout) - 0.5 : -DOUBLE_BOTTOM;
  return {
    minX,
    maxX,
    bowLength,
    sternX,
    halfBeam,
    holdHeight,
    deckTop,
    hatches: sorted.map((b) => ({ x: bayX(b), length: SLOT * 2 - 0.3 })),
    house,
    bounds: {
      min: { x: minX - bowLength, y: bottom, z: -halfBeam },
      max: { x: sternX, y: top, z: halfBeam },
    },
  };
}

export type Preset = "overview" | "side" | "top" | "aft" | "bay";

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

export const FOV = 40;

/**
 * Camera on the ray from the centre of `b` towards `dir` (y up), as close as possible while every
 * corner of the box stays inside the frustum with `margin` (fraction of the half view) to spare.
 */
export function fitPose(
  dir: [number, number, number],
  b: Bounds,
  aspect: number,
  margin = 0.06,
): CameraPose {
  const c = [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2] as const;
  const n = Math.hypot(...dir);
  const d = dir.map((v) => v / n) as [number, number, number];
  const f = [-d[0], -d[1], -d[2]] as const;
  // right = f × up(0,1,0), up' = right × f
  const rl = Math.hypot(f[2], f[0]) || 1;
  const right = [-f[2] / rl, 0, f[0] / rl] as const;
  const up = [
    right[1] * f[2] - right[2] * f[1],
    right[2] * f[0] - right[0] * f[2],
    right[0] * f[1] - right[1] * f[0],
  ] as const;
  const tv = Math.tan((FOV / 2) * (Math.PI / 180)) * (1 - margin);
  const th = tv * aspect;
  const dot = (a: readonly number[], v: readonly number[]) =>
    (a[0] as number) * (v[0] as number) +
    (a[1] as number) * (v[1] as number) +
    (a[2] as number) * (v[2] as number);
  let dist = 1;
  for (const x of [b.min.x, b.max.x])
    for (const y of [b.min.y, b.max.y])
      for (const z of [b.min.z, b.max.z]) {
        const rel = [x - c[0], y - c[1], z - c[2]] as const;
        const zf = dot(rel, f);
        dist = Math.max(
          dist,
          Math.abs(dot(rel, right)) / th - zf,
          Math.abs(dot(rel, up)) / tv - zf,
        );
      }
  return {
    position: [c[0] + d[0] * dist, c[1] + d[1] * dist, c[2] + d[2] * dist],
    target: [c[0], c[1], c[2]],
  };
}

const DIRECTION: Record<Preset, [number, number, number]> = {
  overview: [0.55, 0.4, 0.75],
  side: [0, 0.05, 1],
  top: [0, 1, 0.02],
  aft: [1, 0.12, 0.001],
  bay: [0.45, 0.3, 0.9],
};

/** Pose of a preset; each one fits the vessel (or, for "bay", the 40' bay at x = `at`). */
export function presetPose(name: Preset, hull: Hull, aspect: number, at?: number): CameraPose {
  const b = hull.bounds;
  const box: Bounds =
    name === "bay" && at !== undefined
      ? { min: { ...b.min, x: at - SLOT - 1 }, max: { ...b.max, x: at + SLOT + 1 } }
      : b;
  return fitPose(DIRECTION[name], box, aspect);
}

/** Camera pose that frames one unit from the side it is on, above and a little aft. */
export function unitPose(c: Vec3): CameraPose {
  const side = c.z < 0 ? -1 : 1;
  return { position: [c.x + 16, c.y + 30, c.z + side * 48], target: [c.x, c.y, c.z] };
}
