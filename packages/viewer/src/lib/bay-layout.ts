import type { BayView, Slot } from "./view-index.js";

export const CW = 56;
export const CH = 38;
const LM = 44;
const RM = 16;
const TOP = 10;
const HATCH = 16;
const GAP = 26;
const BOTTOM = 28;

export type Band = "deck" | "hold" | "unknown";

/** Polygon of a placed unit: the whole cell for a 40', one triangle for a 20' half. */
export function shapePoints(p: Pick<PlacedUnit, "part" | "x" | "y" | "w" | "h">): string {
  const r = p.x + p.w;
  const b = p.y + p.h;
  const pts =
    p.part === "forty"
      ? [
          [p.x, p.y],
          [r, p.y],
          [r, b],
          [p.x, b],
        ]
      : p.part === "fore"
        ? [
            [p.x, p.y],
            [r, p.y],
            [p.x, b],
          ]
        : [
            [r, p.y],
            [r, b],
            [p.x, b],
          ];
  return pts.map(([x, y]) => `${String(x)},${String(y)}`).join(" ");
}

/** Visual centre of a unit's shape (centroid for the triangles). */
export function shapeCenter(p: Pick<PlacedUnit, "part" | "x" | "y" | "w" | "h">): [number, number] {
  if (p.part === "forty") return [p.x + p.w / 2, p.y + p.h / 2];
  const f = p.part === "fore" ? 1 / 3 : 2 / 3;
  return [p.x + p.w * f, p.y + p.h * f];
}

export interface PlacedUnit {
  unit: number;
  part: "forty" | "fore" | "aft";
  x: number;
  y: number;
  w: number;
  h: number;
  /** Units declared in the same cell part (POS-002). */
  stacked: number;
}

export interface BayLayout {
  width: number;
  height: number;
  cols: { row: number; x: number }[];
  tiers: { tier: number; band: Band; y: number }[];
  /** Empty-slot outlines between the lowest and highest listed tier of each stack. */
  ghosts: { x: number; y: number }[];
  units: PlacedUnit[];
  hatchY?: number;
  hull?: string;
  unknownY?: number;
  rowLabelY: number;
}

const bandOf = (t: number): Band => (t >= 82 ? "deck" : t < 72 ? "hold" : "unknown");

/** Geometry of one bay cross-section, in SVG units (pure, unit-tested). */
export function layoutBay(bay: BayView): BayLayout {
  const cols = bay.rows.map((row, i) => ({ row, x: LM + i * CW }));
  const colX = new Map(cols.map((c) => [c.row, c.x]));
  const tiers: BayLayout["tiers"] = [];
  let y = TOP;
  for (const t of bay.deckTiers) {
    tiers.push({ tier: t, band: "deck", y });
    y += CH;
  }
  const out: Partial<BayLayout> = {};
  if (bay.deckTiers.length > 0 || bay.holdTiers.length > 0) {
    out.hatchY = y;
    y += HATCH;
  }
  for (const t of bay.holdTiers) {
    tiers.push({ tier: t, band: "hold", y });
    y += CH;
  }
  if (bay.unknownTiers.length > 0) {
    y += GAP;
    out.unknownY = y - 8;
    for (const t of bay.unknownTiers) {
      tiers.push({ tier: t, band: "unknown", y });
      y += CH;
    }
  }
  const tierY = new Map(tiers.map((t) => [t.tier, t.y]));

  // Ghost slots: each stack from its lowest to its highest listed tier, per band.
  const ghosts: BayLayout["ghosts"] = [];
  const byColBand = new Map<string, number[]>();
  for (const s of bay.slots) {
    const k = `${String(s.row)}:${bandOf(s.tier)}`;
    const l = byColBand.get(k);
    if (l) l.push(s.tier);
    else byColBand.set(k, [s.tier]);
  }
  const filled = new Set(bay.slots.map((s) => `${String(s.row)}:${String(s.tier)}`));
  for (const [k, ts] of byColBand) {
    const [rowS, band] = k.split(":") as [string, Band];
    const row = Number(rowS);
    const lo = Math.min(...ts);
    const hi = Math.max(...ts);
    for (const t of tiers) {
      if (t.band !== band || t.tier < lo || t.tier > hi || filled.has(`${rowS}:${String(t.tier)}`))
        continue;
      ghosts.push({ x: colX.get(row) as number, y: t.y });
    }
  }

  // Hull: a stepped line under the lowest hold tier of each stack.
  if (out.hatchY !== undefined && bay.holdTiers.length > 0) {
    const own = cols.map((c) => {
      const ts = byColBand.get(`${String(c.row)}:hold`);
      return ts ? (tierY.get(Math.min(...ts)) as number) + CH : undefined;
    });
    // A stack with nothing listed in the hold (e.g. row 00) takes the shallower of its neighbours.
    const near = (i: number, step: number) => {
      for (let j = i + step; j >= 0 && j < own.length; j += step)
        if (own[j] !== undefined) return own[j];
      return undefined;
    };
    const bottoms = own.map((b, i) => {
      if (b !== undefined) return b;
      const l = near(i, -1);
      const r = near(i, 1);
      return l !== undefined && r !== undefined ? Math.min(l, r) : (out.hatchY as number);
    });
    const top = out.hatchY + HATCH / 2;
    const first = cols[0]?.x ?? LM;
    let d = `M${String(first - 6)} ${String(top)}`;
    cols.forEach((c, i) => {
      const b = (bottoms[i] as number) + 5;
      d += ` L${String(c.x - (i === 0 ? 6 : 0))} ${String(b)} L${String(c.x + CW + (i === cols.length - 1 ? 6 : 0))} ${String(b)}`;
    });
    d += ` L${String(first + cols.length * CW + 6)} ${String(top)}`;
    out.hull = d;
  }

  const units: PlacedUnit[] = [];
  const place = (s: Slot) => {
    const x = colX.get(s.row);
    const ty = tierY.get(s.tier);
    if (x === undefined || ty === undefined) return;
    // 20' units share the full cell and are drawn as two triangles split along the diagonal
    // from top-right to bottom-left: fore (odd bay - 1) top-left, aft (odd bay + 1) bottom-right.
    const cell = { x: x + 1, y: ty + 1, w: CW - 2, h: CH - 2 };
    for (const u of s.forty)
      units.push({ unit: u, part: "forty", ...cell, stacked: s.forty.length });
    for (const u of s.fore) units.push({ unit: u, part: "fore", ...cell, stacked: s.fore.length });
    for (const u of s.aft) units.push({ unit: u, part: "aft", ...cell, stacked: s.aft.length });
  };
  for (const s of bay.slots) place(s);

  return {
    width: LM + cols.length * CW + RM,
    height: y + BOTTOM,
    cols,
    tiers,
    ghosts,
    units,
    rowLabelY: y + 18,
    ...out,
  };
}
