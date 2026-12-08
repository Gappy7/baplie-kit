import { describe, expect, it } from "vitest";
import type { Rule } from "../src/index.js";
import { ConfigError, RULES, resolveConfig, validate } from "../src/index.js";
import { parse, readFixture } from "./helpers.js";

const plan = parse(readFixture("BPL-WGT-003", "fail-vgm-missing.edi"));
const stub = (over: Partial<Rule>): Rule => ({
  id: "BPL-TST-001",
  title: "t",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  explanation: "e",
  check: () => [],
  ...over,
});

describe("resolveConfig", () => {
  it("defaults, severity override, off and options", () => {
    const c = resolveConfig(
      {
        rules: {
          "BPL-EQD-001": "warning",
          "BPL-POS-002": "off",
          "BPL-WGT-003": ["info", { scope: "all-full" }],
        },
      },
      RULES,
    );
    expect(c.get("BPL-EQD-001")).toMatchObject({ enabled: true, severity: "warning" });
    expect(c.get("BPL-POS-002")?.enabled).toBe(false);
    expect(c.get("BPL-WGT-003")).toMatchObject({
      severity: "info",
      options: { scope: "all-full" },
    });
    expect(resolveConfig(undefined, RULES).get("BPL-WGT-003")?.options).toEqual({
      scope: "loaded-here",
    });
  });
  it.each([
    [{ rules: { "BPL-NOPE-001": "off" } }, "Unknown rule"],
    [{ rules: { "BPL-WGT-003": ["error", { nope: 1 }] } }, "unknown option"],
    [{ rules: { "BPL-WGT-003": ["error", { scope: 3 }] } }, "must be a string"],
    [{ rules: { "BPL-WGT-003": ["error", { scope: "x" }] } }, "must be one of"],
    [{ rules: { "BPL-WGT-003": "loud" } }, "expected"],
    [{ extra: 1 }, "Unknown config key"],
    [[], "must be an object"],
  ])("rejects %j", (cfg, msg) => {
    expect(() => resolveConfig(cfg, RULES)).toThrow(ConfigError);
    expect(() => resolveConfig(cfg, RULES)).toThrow(msg);
  });
});

describe("validate", () => {
  it("applies severity override and options", () => {
    const r = validate(plan, {
      config: { rules: { "BPL-WGT-003": ["warning", { scope: "all-full" }] } },
    });
    expect(
      r.diagnostics
        .filter((d) => d.ruleId === "BPL-WGT-003")
        .every((d) => d.severity === "warning"),
    ).toBe(true);
    expect(r.summary.warnings).toBe(1);
  });
  it("reports disabled and version-skipped rules in the summary only", () => {
    const v2 = parse(readFixture("BPL-WGT-003", "pass-v2-not-applicable.edi"));
    const r = validate(v2, {
      rules: RULES.filter((x) => x.id === "BPL-POS-002" || x.id === "BPL-WGT-003"),
      config: { rules: { "BPL-POS-002": "off" } },
    });
    expect(r.summary.rulesSkipped).toEqual([
      { id: "BPL-POS-002", reason: "disabled" },
      { id: "BPL-WGT-003", reason: "version" },
    ]);
    expect(r.diagnostics).toEqual([]);
  });
  it("skips rules with missing requirements, one info per requirement", () => {
    const a = stub({ id: "BPL-TST-001", requires: ["refdata:unlocode"] });
    const b = stub({ id: "BPL-TST-002", requires: ["refdata:unlocode", "vessel"] });
    const r = validate(plan, { rules: [a, b] });
    expect(r.diagnostics.map((d) => [d.ruleId, d.severity, d.message])).toEqual([
      [
        "BPL-VAL-001",
        "info",
        "Requirement not provided: refdata:unlocode (skipped: BPL-TST-001, BPL-TST-002)",
      ],
      ["BPL-VAL-001", "info", "Requirement not provided: vessel (skipped: BPL-TST-002)"],
    ]);
    expect(r.summary.rulesRun).toEqual([]);
    const ok = validate(plan, { rules: [a], refdata: { lookupUnlocode: () => undefined } });
    expect(ok.summary.rulesRun).toEqual(["BPL-TST-001"]);
  });
  it("maps each refdata requirement to its own lookup", () => {
    const rules = [
      stub({ id: "BPL-TST-001", requires: ["refdata:unlocode"] }),
      stub({ id: "BPL-TST-002", requires: ["refdata:terminals"] }),
      stub({ id: "BPL-TST-003", requires: ["refdata:liners"] }),
    ];
    const r = validate(plan, { rules, refdata: { lookupLiner: () => ({}) } });
    expect(r.summary.rulesRun).toEqual(["BPL-TST-003"]);
    expect(r.diagnostics.map((d) => d.message)).toEqual([
      "Requirement not provided: refdata:terminals (skipped: BPL-TST-002)",
      "Requirement not provided: refdata:unlocode (skipped: BPL-TST-001)",
    ]);
  });
  it("turns a throwing rule into BPL-VAL-002", () => {
    const r = validate(plan, {
      rules: [
        stub({
          check: () => {
            throw new Error("boom");
          },
        }),
      ],
    });
    expect(r.diagnostics).toMatchObject([
      { ruleId: "BPL-VAL-002", severity: "error", message: "Rule BPL-TST-001 failed: boom" },
    ]);
  });
  it("is deterministic and ordered by segment, then rule", () => {
    const first = validate(plan);
    expect(validate(plan)).toEqual(first);
    const idx = first.diagnostics.map((d) => d.location?.source?.segmentIndex ?? -1);
    expect(idx).toEqual([...idx].sort((x, y) => x - y));
    const d = first.diagnostics.find((x) => !x.ruleId.startsWith("BPL-VAL-"));
    expect(d?.migRef).toBeDefined();
    expect(d?.explanation).toBeDefined();
  });
  it("does not mutate the plan", () => {
    const before = JSON.stringify(plan);
    validate(plan);
    expect(JSON.stringify(plan)).toBe(before);
  });
});
