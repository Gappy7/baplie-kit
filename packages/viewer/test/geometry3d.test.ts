import { describe, expect, it } from "vitest";
import {
  bayX,
  buildInstances,
  HATCH,
  hullOf,
  LANE,
  LEVEL,
  makeLayout,
  NO_FILTERS,
  positionToXYZ,
  presetPose,
  rowZ,
  SLOT,
  sizeClass,
  tierY,
  UNKNOWN_GAP,
  unitPose,
} from "../src/lib/geometry3d.js";
import type { UnitRow } from "../src/lib/view-index.js";

function unit(
  i: number,
  bay: number,
  row: number,
  tier: number,
  o: Partial<UnitRow> = {},
): UnitRow {
  return {
    i,
    loc: i,
    eq: 0,
    position: "",
    bay,
    row,
    tier,
    deck: "hold",
    empty: false,
    reefer: false,
    dg: false,
    oog: false,
    diags: [],
    ...o,
  };
}

function unplaced(i: number): UnitRow {
  const { bay: _b, row: _r, tier: _t, ...rest } = unit(i, 0, 0, 0);
  return rest;
}

describe("position → xyz", () => {
  it("puts an even bay midway between its odd neighbours, bays growing aft", () => {
    expect(bayX(2)).toBeCloseTo((bayX(1) + bayX(3)) / 2);
    expect(bayX(3) - bayX(1)).toBeCloseTo(SLOT);
    expect(bayX(5)).toBeGreaterThan(bayX(3));
  });

  it("sends even rows to port (+z), odd to starboard (-z), 00 on the centreline", () => {
    expect(rowZ(0, true)).toBe(0);
    expect(rowZ(2, true)).toBeCloseTo(LANE);
    expect(rowZ(1, true)).toBeCloseTo(-LANE);
    expect(rowZ(4, true)).toBeCloseTo(2 * LANE);
    // no row 00: rows 01 and 02 flank the centreline
    expect(rowZ(1, false)).toBeCloseTo(-LANE / 2);
    expect(rowZ(2, false)).toBeCloseTo(LANE / 2);
  });

  it("stacks tiers by level with a hatch gap between hold and deck", () => {
    const l = { centreRow: true, holdLevels: 5, deckLevels: 3 };
    expect(tierY(2, l)).toBe(0);
    expect(tierY(4, l)).toBeCloseTo(LEVEL);
    const topHold = tierY(10, l);
    const firstDeck = tierY(82, l);
    expect(firstDeck - topHold).toBeCloseTo(LEVEL + HATCH);
    expect(tierY(84, l) - firstDeck).toBeCloseTo(LEVEL);
  });

  it("places tiers 72–80 in a separate band below the hold, in order", () => {
    const l = { centreRow: true, holdLevels: 5, deckLevels: 3 };
    expect(tierY(72, l)).toBeLessThan(-UNKNOWN_GAP);
    expect(tierY(80, l)).toBeGreaterThan(tierY(72, l));
    expect(tierY(80, l) + LEVEL).toBeLessThanOrEqual(-UNKNOWN_GAP + 1e-9);
  });

  it("combines the three axes", () => {
    const l = makeLayout([unit(0, 3, 1, 2), unit(1, 1, 0, 4)]);
    const p = positionToXYZ(3, 1, 2, l);
    expect(p).toEqual({ x: bayX(3), y: 0, z: -LANE });
  });
});

describe("size classes", () => {
  it("reads length and height from the size-type", () => {
    expect(sizeClass({ sizeType: "22G1" }).key).toBe("20x8.5");
    expect(sizeClass({ sizeType: "42G1" }).dims[0]).toBeCloseTo(40 * 0.3048);
    expect(sizeClass({ sizeType: "45G1" }).key).toBe("40x9.5");
    expect(sizeClass({ sizeType: "L5G1" }).key).toBe("45x9.5");
  });
  it("falls back on bay parity when the size-type is missing", () => {
    expect(sizeClass({ bay: 3 }).lengthFt).toBe(20);
    expect(sizeClass({ bay: 4 }).lengthFt).toBe(40);
    expect(sizeClass({ lengthFt: 40, bay: 3 }).lengthFt).toBe(40);
  });
});

describe("instances", () => {
  const units = [
    unit(0, 1, 1, 2, { sizeType: "22G1" }),
    unit(1, 1, 2, 4, { sizeType: "22G1" }),
    unit(2, 2, 1, 82, { sizeType: "45G1", diags: [0], worst: "error" }),
    unit(3, 2, 1, 76, { sizeType: "42G1" }),
    unplaced(4),
  ];
  const layout = makeLayout(units);

  it("builds one list per class, skipping unplaced units, with box-centre matrices", () => {
    const c = buildInstances(units, layout);
    expect(c.map((x) => [x.cls.key, x.count])).toEqual([
      ["20x8.5", 2],
      ["40x8.5", 1],
      ["40x9.5", 1],
    ]);
    const first = c[0];
    expect([...(first?.units ?? [])]).toEqual([0, 1]);
    expect(first?.matrices[13]).toBeCloseTo((8.5 * 0.3048) / 2);
    expect(first?.matrices[12]).toBeCloseTo(bayX(1));
  });

  it("filters deck, hold and units without diagnostics", () => {
    const ids = (f: Partial<typeof NO_FILTERS>) =>
      buildInstances(units, layout, { ...NO_FILTERS, ...f }).flatMap((c) => [...c.units]);
    expect(ids({ hideDeck: true }).sort()).toEqual([0, 1, 3]);
    expect(ids({ hideHold: true }).sort()).toEqual([2, 3]);
    expect(ids({ onlyDiagnostics: true })).toEqual([2]);
  });

  it("derives a hull and one hatch cover per 40' bay", () => {
    const h = hullOf(units, layout);
    expect(h.hatches.map((x) => x.x)).toEqual([bayX(2)]);
    expect(h.minX).toBeLessThan(bayX(1));
    expect(h.maxX).toBeGreaterThan(bayX(2));
    expect(h.deckTop).toBeGreaterThan(h.holdHeight);
  });
});

describe("camera poses", () => {
  const units = [unit(0, 1, 1, 2), unit(1, 21, 4, 84)];
  const l = makeLayout(units);
  const h = hullOf(units, l);
  it("looks at the hull from the port side, from above and from aft", () => {
    const side = presetPose("side", h, 1.6);
    expect(side.position[2]).toBeGreaterThan(h.halfBeam);
    expect(side.target[2]).toBe(0);
    expect(presetPose("top", h, 1.6).position[1]).toBeGreaterThan(h.deckTop);
    expect(presetPose("aft", h, 1.6).position[0]).toBeGreaterThan(h.maxX);
  });
  it("focuses a bay or a unit", () => {
    expect(presetPose("bay", h, 1.6, bayX(10)).target[0]).toBeCloseTo(bayX(10));
    const p = unitPose({ x: 5, y: 3, z: 2 });
    expect(p.target).toEqual([5, 3, 2]);
    expect(p.position[2]).toBeGreaterThan(2);
    expect(unitPose({ x: 5, y: 3, z: -2 }).position[2]).toBeLessThan(-2);
    expect(unitPose({ x: 5, y: 3, z: 2 }).position[2]).toBeGreaterThan(2);
  });
});
