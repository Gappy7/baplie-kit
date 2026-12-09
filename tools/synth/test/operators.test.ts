/// <reference types="node" />
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SYNTH_OPERATORS } from "../src/generate.js";
import { loadRefdata, repoBuildDir } from "../src/refdata.js";

const build = repoBuildDir();

describe("fictional operators", () => {
  // The CI job "Third-party samples" builds the lists; locally: pnpm data:fetch && pnpm data:build
  it.skipIf(!build)("none is a real SMDG liner code", () => {
    const real = JSON.parse(readFileSync(join(build ?? "", "liners.json"), "utf8"));
    expect(SYNTH_OPERATORS.map(([c]) => c).filter((c) => c in real)).toEqual([]);
  });

  it.skipIf(!build)("loadRefdata accepts them next to the real list", () => {
    const refdata = loadRefdata([build]);
    expect(SYNTH_OPERATORS.every(([c]) => refdata.lookupLiner?.(c))).toBe(true);
  });
});
