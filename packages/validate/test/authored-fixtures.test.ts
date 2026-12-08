/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseBaplie } from "@baplie-kit/core";
import { describe, expect, it } from "vitest";
import { validate, withPreset } from "../src/index.js";

const root = fileURLToPath(new URL("../../../fixtures/authored/", import.meta.url));

/** Fixtures that intentionally contain a defect: rule ids expected as errors. Their .md must say so. */
const EXPECTED_ERRORS: Record<string, string[]> = {};
/** Documented deviations: rule ids expected as warnings under the strict preset (see the .md). */
const EXPECTED_WARNINGS: Record<string, string[]> = {
  "v2/05-bundle-ports-vgm-docs.edi": ["BPL-WGT-005"],
};

describe("authored fixtures are clean under the recommended preset", () => {
  for (const family of ["v2", "v3"]) {
    for (const name of readdirSync(`${root}${family}`).filter((f) => f.endsWith(".edi"))) {
      it(`${family}/${name}`, () => {
        const { plan, diagnostics } = parseBaplie(readFileSync(`${root}${family}/${name}`));
        const all = [...diagnostics, ...validate(plan).diagnostics];
        const errors = all.filter((d) => d.severity === "error").map((d) => d.ruleId);
        expect(errors.sort()).toEqual((EXPECTED_ERRORS[`${family}/${name}`] ?? []).sort());
      });
    }
  }
});

describe("authored fixtures are clean under the strict preset", () => {
  for (const family of ["v2", "v3"]) {
    for (const name of readdirSync(`${root}${family}`).filter((f) => f.endsWith(".edi"))) {
      it(`${family}/${name}`, () => {
        const { plan, diagnostics } = parseBaplie(readFileSync(`${root}${family}/${name}`));
        const all = [
          ...diagnostics,
          ...validate(plan, { config: withPreset("strict") }).diagnostics,
        ];
        const of = (sev: string) =>
          all
            .filter((d) => d.severity === sev)
            .map((d) => d.ruleId)
            .sort();
        expect(of("error")).toEqual((EXPECTED_ERRORS[`${family}/${name}`] ?? []).sort());
        expect(of("warning")).toEqual((EXPECTED_WARNINGS[`${family}/${name}`] ?? []).sort());
      });
    }
  }
});
