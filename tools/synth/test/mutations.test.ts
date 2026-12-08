import { describe, expect, it } from "vitest";
import { provided, runBench } from "../src/bench.js";
import { MUTATORS } from "../src/mutate.js";
import { loadRefdata, repoBuildDir } from "../src/refdata.js";

/** Fixed seed set of the CI gate. */
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

const describeCase = (c: {
  mutator: string;
  version: string;
  seed: number;
  missed: string[];
  unexpected: string[];
}) =>
  `${c.mutator} ${c.version} seed ${c.seed}: missed [${c.missed}] unexpected [${c.unexpected.join("; ")}]`;

// Each run builds hundreds of plans: more than vitest's 5 s default on a slow runner.
const SLOW = 120_000;

describe("mutation benchmark", () => {
  it("has a mutator for each rule family and declares what it must trigger", () => {
    const ids = new Set(MUTATORS.map((m) => m.id));
    expect(ids.size).toBe(MUTATORS.length);
    for (const m of MUTATORS) expect(m.rules).toContain(m.id);
    for (const prefix of ["EQD", "HDR", "POS", "PRT", "RFR", "WGT", "DG", "SYN"])
      expect([...ids].some((i) => i.startsWith(`BPL-${prefix}-`))).toBe(true);
  });

  it(
    "recall 100 %, no unexpected finding (no reference data)",
    () => {
      const { cases, stats } = runBench(SEEDS, {});
      expect(
        cases
          .filter((c) => c.status === "ok" && (c.missed.length || c.unexpected.length))
          .map(describeCase),
      ).toEqual([]);
      // without reference data only the rules that need it are skipped
      const skipped = new Set(
        cases.filter((c) => c.status === "skipped").map((c) => `${c.mutator}:${c.reason}`),
      );
      expect([...skipped].sort()).toEqual(
        MUTATORS.filter((m) => m.requires?.some((r) => r !== "imdg"))
          .map((m) => `${m.id}:needs ${(m.requires ?? []).join(", ")}`)
          .sort(),
      );
      expect(
        stats.filter((s) => s.cases > 0).every((s) => s.recall === 1 && s.precision === 1),
      ).toBe(true);
    },
    SLOW,
  );

  // The CI job "Third-party samples" fetches and builds the lists; locally: pnpm data:fetch && pnpm data:build
  it.skipIf(!repoBuildDir())(
    "recall 100 % with the real reference lists, nothing skipped",
    () => {
      const refdata = loadRefdata([repoBuildDir()]);
      expect(provided(refdata).size).toBe(4);
      const { cases } = runBench(SEEDS, refdata);
      expect(
        cases
          .filter((c) => c.status === "ok" && (c.missed.length || c.unexpected.length))
          .map(describeCase),
      ).toEqual([]);
      expect(cases.filter((c) => c.status === "skipped")).toEqual([]);
    },
    SLOW,
  );
});
