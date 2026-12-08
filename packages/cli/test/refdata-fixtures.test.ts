/// <reference types="node" />
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze.js";
import { loadRefData } from "../src/refdata/load.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const built = `${root}data/build`;
const RULES = ["BPL-HDR-003", "BPL-HDR-004", "BPL-PRT-002", "BPL-EQD-007"];

// Needs the real lists, which are not committed: run `pnpm data:fetch && pnpm data:build` first.
// Skipped (not failed) when they are absent, e.g. in CI.
describe.skipIf(!existsSync(`${built}/manifest.json`))(
  "authored fixtures against the real reference data",
  () => {
    for (const family of ["v2", "v3"]) {
      const dir = `${root}fixtures/authored/${family}`;
      for (const name of readdirSync(dir).filter((f) => f.endsWith(".edi"))) {
        it(`${family}/${name}: real UN/LOCODEs, terminals and liners pass`, async () => {
          const { refdata } = await loadRefData({ env: { BAPLIE_KIT_CACHE_DIR: built } });
          const a = analyze(readFileSync(`${dir}/${name}`), undefined, refdata);
          expect(a.diagnostics.filter((d) => RULES.includes(d.ruleId ?? ""))).toEqual([]);
          const skipped = a.rules.rulesSkipped.filter((s) => RULES.includes(s.id));
          // v2 does not check liners (Q-V2-NAD-2); every other one of the four must have run
          expect(skipped.map((s) => s.id)).toEqual(family === "v2" ? ["BPL-EQD-007"] : []);
        });
      }
    }
  },
);
