/// <reference types="node" />
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { RULES } from "@baplie-kit/validate";
import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze.js";
import { toSarif } from "../src/sarif.js";
import { FIXTURES } from "./run.js";

const REPO = join(FIXTURES, "..", "..", "..", "..");
const file = (name: string) => ({
  path: name,
  diagnostics: analyze(readFileSync(join(FIXTURES, name)), undefined).diagnostics,
});

// Explicit assertions on the SARIF 2.1.0 properties GitHub code scanning relies on (no network).
describe("toSarif", () => {
  const sarif = toSarif([file("error.edi"), file("warning.edi"), file("broken.edi")]);
  const run = sarif.runs[0];
  const rules = run?.tool.driver.rules ?? [];

  it("envelope", () => {
    expect(sarif.version).toBe("2.1.0");
    expect(sarif.$schema).toMatch(/sarif-2\.1\.0/);
    expect(sarif.runs).toHaveLength(1);
    expect(run?.tool.driver.name).toBe("baplie-kit");
    expect(run?.artifacts.map((a) => a.location.uri)).toEqual([
      "error.edi",
      "warning.edi",
      "broken.edi",
    ]);
  });

  it("describes every registered rule once, with docs that exist", () => {
    const ids = rules.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of RULES) expect(ids).toContain(r.id);
    for (const id of ["BPL-SYN-001", "BPL-SYN-010", "BPL-VAL-001", "BPL-VAL-002"])
      expect(ids).toContain(id);
    for (const r of rules) {
      expect(r.shortDescription.text).toBeTruthy();
      expect(r.fullDescription.text).toBeTruthy();
      expect(["error", "warning", "note"]).toContain(r.defaultConfiguration.level);
      expect(r.helpUri).toMatch(/^https:\/\/github\.com\/Gappy7\/baplie-kit\/blob\/main\//);
    }
    for (const r of RULES) {
      const d = rules.find((x) => x.id === r.id);
      expect(d?.helpUri.endsWith(`/docs/rules/${r.id}.md`)).toBe(true);
      expect(existsSync(join(REPO, "docs", "rules", `${r.id}.md`))).toBe(true);
      expect(d?.shortDescription.text).toBe(r.title);
    }
  });

  it("results point at their rule and carry physical and logical locations", () => {
    const results = run?.results ?? [];
    expect(results.length).toBeGreaterThan(0);
    for (const res of results) {
      expect(["error", "warning", "note"]).toContain(res.level);
      expect(res.message.text).toBeTruthy();
      if ("ruleIndex" in res) expect(rules[res.ruleIndex as number]?.id).toBe(res.ruleId);
      const loc = res.locations[0];
      expect(loc?.physicalLocation.artifactLocation.uriBaseId).toBe("%SRCROOT%");
      const phys = loc?.physicalLocation as { region?: { startLine: number; startColumn: number } };
      const region = phys.region;
      if (region) {
        expect(region.startLine).toBeGreaterThanOrEqual(1);
        expect(region.startColumn).toBeGreaterThanOrEqual(1);
      }
    }
    const pos = results.find((r) => r.ruleId === "BPL-POS-003");
    expect(pos?.level).toBe("warning");
    expect(pos?.locations[0]?.logicalLocations).toEqual([
      { name: "0020282", fullyQualifiedName: "position/0020282", kind: "member" },
      { name: "KITU0000015", fullyQualifiedName: "equipment/KITU0000015", kind: "member" },
    ]);
    expect(results.find((r) => r.ruleId === "BPL-VAL-001")?.level).toBe("note");
    // plan-level diagnostics have a file but no region
    const noSource = results.find((r) => r.ruleId === "BPL-VAL-001");
    expect(noSource?.locations[0]?.physicalLocation).not.toHaveProperty("region");
  });

  it("round-trips through JSON", () => {
    expect(JSON.parse(JSON.stringify(sarif))).toEqual(sarif);
  });
});
