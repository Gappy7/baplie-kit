import { describe, expect, it } from "vitest";
import { generate } from "../src/generate.js";
import { writeBaplie } from "../src/write.js";
import { roundTrip, strip } from "./helpers.js";

const SEEDS = [1, 2, 42, 2026];
const SIZES = [300, 1000, 8000];

describe("round trip: parse(write(plan)) equals the generated plan", () => {
  for (const version of ["3.1", "2.2.1"] as const) {
    for (const teu of SIZES) {
      for (const seed of SEEDS) {
        it(`${version} ${teu} TEU seed ${seed}: equal, zero errors and warnings under strict`, () => {
          const { g, plan, findings } = roundTrip({ version, seed, teu });
          expect(strip(plan)).toEqual(strip(g.plan));
          expect(findings.map((d) => `${d.ruleId} ${d.message}`)).toEqual([]);
        });
      }
    }
  }
  for (const version of ["3.1", "2.2.1"] as const) {
    it(`${version} 20 000 TEU`, () => {
      const { g, plan, findings } = roundTrip({ version, seed: 5, teu: 20000 });
      expect(g.truth.totals.teu).toBeGreaterThan(19000);
      expect(g.truth.totals.teu).toBeLessThanOrEqual(20000);
      expect(strip(plan)).toEqual(strip(g.plan));
      expect(findings.map((d) => `${d.ruleId} ${d.message}`)).toEqual([]);
    }, 60000);
  }
});

describe("generator", () => {
  it("is deterministic for a seed and differs between seeds", () => {
    const a = writeBaplie(generate({ seed: 9, teu: 500 }).plan);
    expect(writeBaplie(generate({ seed: 9, teu: 500 }).plan)).toBe(a);
    expect(writeBaplie(generate({ seed: 10, teu: 500 }).plan)).not.toBe(a);
  });
  it("hits the TEU target within 3 %", () => {
    for (const teu of [300, 1000, 8000]) {
      const t = generate({ seed: 3, teu }).truth.totals.teu;
      expect(Math.abs(t - teu) / teu).toBeLessThan(0.03);
    }
  });
});
