import { parseBaplie } from "@baplie-kit/core";
import { describe, expect, it } from "vitest";
import { layoutBay, shapeCenter, shapePoints } from "../src/lib/bay-layout.js";
import { buildPalette, categoryIndex, cellStyle, inkFor } from "../src/lib/colors.js";
import { tableRows } from "../src/lib/table.js";
import { buildViewIndex, pairOf, rowOrder } from "../src/lib/view-index.js";
import { demo } from "./helpers.js";

const { plan } = parseBaplie(demo("feeder-1000teu.edi"));
const view = buildViewIndex(plan, []);

describe("view index", () => {
  it("pairs odd 20' bays with their even 40' bay", () => {
    expect([1, 2, 3, 5, 6, 7, 13, 14, 15].map(pairOf)).toEqual([2, 2, 2, 6, 6, 6, 14, 14, 14]);
  });

  it("orders rows port to starboard around row 00", () => {
    expect(rowOrder([1, 2, 0, 4, 3, 6, 5])).toEqual([6, 4, 2, 0, 1, 3, 5]);
  });

  it("counts units and TEU like the demo README", () => {
    expect(view.counts).toMatchObject({ units: 587, teu: 974, reefers: 40, dg: 15, unplaced: 0 });
  });

  it("puts every unit in one bay, deck tiers above hold tiers", () => {
    const placed = view.bays.flatMap((b) =>
      b.slots.flatMap((s) => [...s.forty, ...s.fore, ...s.aft]),
    );
    expect(placed.sort((a, b) => a - b)).toEqual(view.units.map((u) => u.i));
    for (const b of view.bays) {
      expect(b.bay % 2).toBe(0);
      expect(b.deckTiers.every((t) => t >= 82)).toBe(true);
      expect(b.holdTiers.every((t) => t < 72)).toBe(true);
    }
  });

  it("lays out 40' cells whole and 20' cells as fore/aft triangles of the same cell", () => {
    const bay = view.bays.find((b) => b.slots.some((s) => s.fore.length > 0)) ?? view.bays[0];
    if (!bay) throw new Error("no bay");
    const l = layoutBay(bay);
    const forty = l.units.find((u) => u.part === "forty");
    const fore = l.units.find((u) => u.part === "fore");
    expect(forty && fore && fore.h === forty.h && fore.w === forty.w).toBe(true);
    if (fore) {
      expect(shapePoints(fore).split(" ")).toHaveLength(3);
      expect(shapeCenter(fore)[1]).toBeLessThan(fore.y + fore.h / 2);
    }
    const deckY = Math.max(...l.tiers.filter((t) => t.band === "deck").map((t) => t.y));
    const holdY = Math.min(...l.tiers.filter((t) => t.band === "hold").map((t) => t.y));
    expect(deckY).toBeLessThan(holdY);
    expect(l.hull).toBeDefined();
  });
});

describe("colours and table", () => {
  it("gives a stable categorical index (most frequent first) and a text code", () => {
    expect([...categoryIndex(["B", "A", "B", undefined]).entries()]).toEqual([
      ["B", 0],
      ["A", 1],
    ]);
    const u = view.units[0];
    if (!u) throw new Error("no unit");
    const st = cellStyle("pod", u, buildPalette(view.units));
    expect(st.text).toBe(u.pod?.slice(2));
    expect(inkFor("#0D2F66")).toBe("#FFFFFF");
    expect(inkFor("#F0E442")).toBe("#10202F");
  });

  it("filters and sorts rows", () => {
    const base = { text: "", reefer: false, dg: false, oog: false, diagnostics: false };
    const reefers = tableRows(view.units, { ...base, reefer: true }, { key: "position", dir: 1 });
    expect(reefers).toHaveLength(40);
    const heavy = tableRows(view.units, base, { key: "weightKg", dir: -1 });
    const w = heavy.slice(0, 3).map((i) => view.units[i]?.weightKg ?? 0);
    expect(w).toEqual([...w].sort((a, b) => b - a));
    const one = view.units[5]?.id as string;
    expect(
      tableRows(view.units, { ...base, text: one.toLowerCase() }, { key: "position", dir: 1 }),
    ).toEqual([5]);
  });
});
