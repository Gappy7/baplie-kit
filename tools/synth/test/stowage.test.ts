import { validate } from "@baplie-kit/validate";
import { describe, expect, it } from "vitest";
import { generate } from "../src/generate.js";

const DEMOS = [
  { seed: 11, teu: 1000 },
  { seed: 12, teu: 8000 },
  { seed: 13, teu: 20000 },
] as const;

const parts = (pos: string) => ({
  bay: Number(pos.slice(0, 3)),
  row: pos.slice(3, 5),
  tier: Number(pos.slice(5)),
});

describe("stowage heuristic", () => {
  for (const d of DEMOS) {
    const g = generate({ version: "3.1", ...d });
    const rotation = g.truth.options.rotation;

    it(`${d.teu} TEU: no heavy-over-light note (BPL-WGT-006)`, () => {
      const notes = validate(g.plan).diagnostics.filter((x) => x.ruleId === "BPL-WGT-006");
      expect(notes).toEqual([]);
    }, 60000);

    it(`${d.teu} TEU: later ports below earlier ones in every stack (no overstow)`, () => {
      const stacks = new Map<string, { tier: number; pod: number }[]>();
      for (const u of g.truth.units) {
        const { bay, row, tier } = parts(u.position);
        const key = `${bay}:${row}:${tier >= 82}`;
        const list = stacks.get(key) ?? [];
        list.push({ tier, pod: rotation.indexOf(u.pod) });
        stacks.set(key, list);
      }
      let later = 0;
      for (const list of stacks.values()) {
        list.sort((a, b) => a.tier - b.tier);
        for (let i = 1; i < list.length; i++)
          if ((list[i]?.pod ?? 0) > (list[i - 1]?.pod ?? 0)) later++;
      }
      expect(later).toBe(0);
    });

    it(`${d.teu} TEU: hold stacks are full, each port holds a block of bays in the hold`, () => {
      const holdTiers = new Set<number>();
      const podBays = new Map<string, Set<number>>();
      for (const u of g.truth.units) {
        const { bay, tier } = parts(u.position);
        if (tier >= 82) continue;
        holdTiers.add(tier);
        const set = podBays.get(u.pod) ?? new Set<number>();
        set.add(bay);
        podBays.set(u.pod, set);
      }
      const hold = Math.max(
        ...[...g.vessel.bays.values()].flatMap((m) => [...m.values()].flat().filter((t) => t < 72)),
      );
      expect(Math.max(...holdTiers)).toBe(hold);
      // A port's bays are (mostly) contiguous: few gaps between its first and last bay.
      for (const bays of podBays.values()) {
        const sorted = [...bays].sort((a, b) => a - b);
        const span = (sorted.at(-1) ?? 0) - (sorted[0] ?? 0) + 1;
        expect(sorted.length / span).toBeGreaterThan(d.teu >= 8000 ? 0.85 : 0.6);
      }
    });
  }

  it("20 000 TEU: deck stacks reach 8 or more tiers amidships and taper toward the ends", () => {
    const g = generate({ version: "3.1", seed: 13, teu: 20000 });
    const deckTiers = (bay: number) => {
      const tiers = new Set<number>();
      for (const u of g.truth.units) {
        const p = parts(u.position);
        if (p.bay === bay && p.tier >= 82) tiers.add(p.tier);
      }
      return tiers.size;
    };
    const bays = [...g.vessel.bays.keys()].filter((b) => b % 2 === 0);
    const mid = bays[Math.floor(bays.length / 2)] ?? 0;
    expect(deckTiers(mid)).toBeGreaterThanOrEqual(8);
    expect(deckTiers(bays[1] ?? 0)).toBeLessThan(deckTiers(mid));
  });

  it("--deck-tiers sets the deck tiers of a generated vessel", () => {
    const g = generate({ seed: 4, teu: 8000, deckTiers: 5 });
    const tiers = [...(g.vessel.bays.get(1)?.get(1) ?? [])].filter((t) => t >= 82);
    expect(tiers).toHaveLength(5);
    expect(() => generate({ teu: 300, deckTiers: 10 })).toThrow(/deckTiers/);
  });
});
