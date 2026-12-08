/// <reference types="node" />
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseBaplie } from "@baplie-kit/core";
import { validate, withPreset } from "@baplie-kit/validate";
import { describe, expect, it } from "vitest";
import { buildIssuesDemo, ISSUES_RULES } from "../src/demo-issues.js";
import { generate } from "../src/generate.js";
import { writeBaplie } from "../src/write.js";

const root = fileURLToPath(new URL("../../../fixtures/demo/", import.meta.url));

const DEMOS = [
  { file: "feeder-1000teu.edi", seed: 11, teu: 1000, name: "SYNTH FEEDER" },
  { file: "medium-8000teu.edi", seed: 12, teu: 8000, name: "SYNTH MEDIUM" },
  { file: "large-20000teu.edi", seed: 13, teu: 20000, name: "SYNTH LARGE" },
];

describe("fixtures/demo", () => {
  for (const d of DEMOS) {
    it(`${d.file} is the generator output and clean under strict`, () => {
      const text = readFileSync(`${root}${d.file}`, "utf8");
      const g = generate({ version: "3.1", seed: d.seed, teu: d.teu, vesselName: d.name });
      expect(text === writeBaplie(g.plan)).toBe(true);
      const { plan, diagnostics } = parseBaplie(text);
      const findings = [
        ...diagnostics,
        ...validate(plan, { config: withPreset("strict") }).diagnostics,
      ];
      expect(findings.filter((f) => f.severity !== "info")).toEqual([]);
    }, 60000);
  }

  it("feeder-1000teu-issues.edi is the generator output and shows every listed defect", () => {
    const text = readFileSync(`${root}feeder-1000teu-issues.edi`, "utf8");
    const { text: built, applied } = buildIssuesDemo();
    expect(text === built).toBe(true);
    expect(applied.map((a) => a.mutator.id)).toEqual([...ISSUES_RULES]);
    const { plan, diagnostics } = parseBaplie(text);
    const findings = [...diagnostics, ...validate(plan).diagnostics].filter(
      (f) => f.severity !== "info",
    );
    for (const a of applied)
      for (const e of a.expected)
        expect(
          findings.some(
            (f) =>
              f.ruleId === e.ruleId &&
              (e.position === undefined || f.location?.position === e.position),
          ),
          `${e.ruleId} at ${e.position ?? "header"}`,
        ).toBe(true);
    expect(findings.filter((f) => f.severity === "error")).toHaveLength(6);
    expect(findings.filter((f) => f.severity === "warning")).toHaveLength(11);
  }, 60000);
});
