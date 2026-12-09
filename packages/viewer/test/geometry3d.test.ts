import { describe, expect, it } from "vitest";
import {
  bayX,
  buildInstances,
  FOV,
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

describe("deckhouse", () => {
  const evens = (bays: number[]) => bays.map((b, i) => unit(i, b, 1, 2, { sizeType: "42G1" }));
  it("sits on the stern extension when the bays have no free position about 3/4 along", () => {
    const us = evens([2, 6, 10, 14, 18]);
    const h = hullOf(us, makeLayout(us));
    expect(h.house.position).toBe("aft");
    expect(h.sternX).toBeGreaterThan(h.maxX + h.house.length);
    expect(h.house.x).toBeGreaterThan(h.maxX);
  });
  it("takes a free 40' position about 3/4 along the ship", () => {
    const us = evens([2, 6, 10, 14, 18, 26, 30, 34]);
    const h = hullOf(us, makeLayout(us));
    expect(h.house.position).toBe("gap");
    expect(h.house.x).toBeCloseTo(bayX(22));
    expect(h.sternX).toBeLessThan(h.maxX + 5);
  });
  it("ignores a gap near the bow", () => {
    const us = evens([2, 10, 14, 18, 22, 26, 30, 34]);
    expect(hullOf(us, makeLayout(us)).house.position).toBe("aft");
  });
  it("bounds cover the bow, stern, stacks and the unknown band", () => {
    const us = [unit(0, 1, 1, 2), unit(1, 5, 2, 84), unit(2, 3, 1, 76)];
    const h = hullOf(us, makeLayout(us));
    expect(h.bounds.min.x).toBeLessThan(h.minX);
    expect(h.bounds.max.x).toBe(h.sternX);
    expect(h.bounds.min.y).toBeLessThan(-UNKNOWN_GAP);
    expect(h.bounds.max.y).toBeGreaterThan(h.deckTop);
  });
});

describe("camera poses", () => {
  const units = [unit(0, 1, 1, 2), unit(1, 21, 4, 84), unit(2, 11, 3, 76)];
  const l = makeLayout(units);
  const h = hullOf(units, l);

  /** Largest |NDC| of any corner of the box seen from the pose (≤ 1 means it fits). */
  function worst(pose: ReturnType<typeof presetPose>, box: typeof h.bounds, aspect: number) {
    const f = pose.target.map((t, i) => t - (pose.position[i] as number));
    const fl = Math.hypot(...f);
    const fw = f.map((v) => v / fl) as [number, number, number];
    const rl = Math.hypot(fw[0], fw[2]);
    const r = [-fw[2] / rl, 0, fw[0] / rl];
    const u = [
      (r[1] as number) * fw[2] - (r[2] as number) * fw[1],
      (r[2] as number) * fw[0] - (r[0] as number) * fw[2],
      (r[0] as number) * fw[1] - (r[1] as number) * fw[0],
    ];
    const t = Math.tan((FOV / 2) * (Math.PI / 180));
    let m = 0;
    for (const x of [box.min.x, box.max.x])
      for (const y of [box.min.y, box.max.y])
        for (const z of [box.min.z, box.max.z]) {
          const p = [x - pose.position[0], y - pose.position[1], z - pose.position[2]];
          const dp = (a: number[]) =>
            (a[0] as number) * (p[0] as number) +
            (a[1] as number) * (p[1] as number) +
            (a[2] as number) * (p[2] as number);
          const depth = dp(fw);
          m = Math.max(m, Math.abs(dp(r)) / (depth * t * aspect), Math.abs(dp(u)) / (depth * t));
        }
    return m;
  }

  it.each(["overview", "side", "top", "aft"] as const)(
    "%s fits the vessel with a margin",
    (name) => {
      for (const aspect of [0.8, 1.4, 2.2]) {
        const m = worst(presetPose(name, h, aspect), h.bounds, aspect);
        expect(m).toBeLessThanOrEqual(1);
        expect(m).toBeGreaterThan(0.85); // snug, not lost in space
      }
    },
  );
  it("bay focus fits the 40' bay slab", () => {
    const at = bayX(10);
    const box = {
      min: { ...h.bounds.min, x: at - SLOT - 1 },
      max: { ...h.bounds.max, x: at + SLOT + 1 },
    };
    const p = presetPose("bay", h, 1.5, at);
    expect(p.target[0]).toBeCloseTo(at);
    expect(worst(p, box, 1.5)).toBeLessThanOrEqual(1);
  });
  it("looks at the hull from the port side, from above and from aft", () => {
    expect(presetPose("side", h, 1.6).position[2]).toBeGreaterThan(h.halfBeam);
    expect(presetPose("top", h, 1.6).position[1]).toBeGreaterThan(h.deckTop);
    const aft = presetPose("aft", h, 1.6);
    expect(aft.position[0]).toBeGreaterThan(h.sternX); // astern, looking forward (-x)
    expect(aft.target[0]).toBeLessThan(aft.position[0]);
  });
  it("frames a unit from the side it is on", () => {
    const p = unitPose({ x: 5, y: 3, z: 2 });
    expect(p.target).toEqual([5, 3, 2]);
    expect(p.position[2]).toBeGreaterThan(2);
    expect(unitPose({ x: 5, y: 3, z: -2 }).position[2]).toBeLessThan(-2);
  });
});
