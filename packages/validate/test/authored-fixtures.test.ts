/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseBaplie } from "@baplie-kit/core";
import { describe, expect, it } from "vitest";
import { validate } from "../src/index.js";

const root = fileURLToPath(new URL("../../../fixtures/authored/", import.meta.url));

/** Fixtures that intentionally contain a defect: rule ids expected as errors. Their .md must say so. */
const EXPECTED_ERRORS: Record<string, string[]> = {};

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
