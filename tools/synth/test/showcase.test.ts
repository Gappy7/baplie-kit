/// <reference types="node" />
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseBaplie } from "@baplie-kit/core";
import { validate, withPreset } from "@baplie-kit/validate";
import { describe, expect, it } from "vitest";
import { provided } from "../src/bench.js";
import { MUTATORS } from "../src/mutate.js";
import { loadRefdata, repoBuildDir } from "../src/refdata.js";
import { buildShowcase } from "../src/showcase.js";

const root = fileURLToPath(new URL("../../../fixtures/mutations/", import.meta.url));

describe("fixtures/mutations showcase", () => {
  it("is what the generator produces (pnpm --filter synth exec tsdown && node tools/synth/dist/showcase-cli.js)", () => {
    for (const f of buildShowcase()) {
      expect(existsSync(`${root}${f.path}`), f.path).toBe(true);
      expect(readFileSync(`${root}${f.path}`, "utf8") === f.content, f.path).toBe(true);
    }
    const dirs = readdirSync(root).filter((d) => d.startsWith("BPL-"));
    expect(dirs.sort()).toEqual(MUTATORS.map((m) => m.id).sort());
  });

  it("each case triggers its expected rule at the expected unit", () => {
    const refdata = loadRefdata(repoBuildDir() ? [repoBuildDir()] : []);
    const have = provided(refdata);
    for (const dir of readdirSync(root).filter((d) => d.startsWith("BPL-"))) {
      const meta = JSON.parse(readFileSync(`${root}${dir}/expected.json`, "utf8")) as {
        requires: ("unlocode" | "liners" | "terminals" | "imdg")[];
        cases: {
          file: string;
          expected: { ruleId: string; position?: string; equipmentId?: string }[];
        }[];
      };
      if (meta.requires.some((r) => !have.has(r))) continue;
      for (const c of meta.cases) {
        const { plan, diagnostics } = parseBaplie(readFileSync(`${root}${dir}/${c.file}`));
        const all = [
          ...diagnostics,
          ...validate(plan, { config: withPreset("strict"), refdata }).diagnostics,
        ];
        for (const e of c.expected)
          expect(
            all.some(
              (d) =>
                d.ruleId === e.ruleId &&
                (e.position === undefined || d.location?.position === e.position) &&
                (e.equipmentId === undefined || d.location?.equipmentId === e.equipmentId),
            ),
            `${dir}/${c.file} ${e.ruleId}`,
          ).toBe(true);
      }
    }
  }, 120_000);
});
