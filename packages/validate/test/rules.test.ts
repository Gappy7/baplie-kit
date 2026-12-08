/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RULES, validate } from "../src/index.js";
import { FIXTURES, fixtureFiles, fixtureRules, parse, REFDATA, readFixture } from "./helpers.js";

describe("rule fixtures", () => {
  it("every registered rule has a pass and a fail fixture", () => {
    for (const r of RULES) {
      const files = fixtureFiles(r.id);
      expect(
        files.some((f) => f.startsWith("pass-")),
        `${r.id} pass`,
      ).toBe(true);
      expect(
        files.some((f) => f.startsWith("fail-")),
        `${r.id} fail`,
      ).toBe(true);
    }
    expect(fixtureRules()).toEqual(RULES.map((r) => r.id).sort());
  });

  for (const id of fixtureRules()) {
    const rule = RULES.find((r) => r.id === id);
    const expected = JSON.parse(readFileSync(`${FIXTURES}${id}/expected.json`, "utf8")) as Record<
      string,
      unknown[]
    >;
    describe(id, () => {
      it("expected.json covers every fixture", () => {
        expect(Object.keys(expected).sort()).toEqual(fixtureFiles(id));
      });
      for (const file of fixtureFiles(id)) {
        it(file, () => {
          const { diagnostics } = validate(parse(readFixture(id, file)), {
            rules: rule ? [rule] : [],
            refdata: REFDATA,
          });
          const got = diagnostics.map((d) => ({
            ruleId: d.ruleId,
            severity: d.severity,
            position: d.location?.position,
            equipmentId: d.location?.equipmentId,
          }));
          expect(got).toEqual(expected[file]);
          if (file.startsWith("fail-")) {
            for (const d of diagnostics) expect(d.location?.source).toBeDefined();
          }
        });
      }
    });
  }
});
