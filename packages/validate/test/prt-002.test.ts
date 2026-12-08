import { describe, expect, it } from "vitest";
import { validate } from "../src/index.js";
import { parse, REFDATA, readFixture } from "./helpers.js";

describe("BPL-PRT-002 requirePortFunction", () => {
  const plan = parse(readFixture("BPL-PRT-002", "pass-v3-inland-place-by-default.edi"));
  const run = (config: unknown) =>
    validate(plan, { config, refdata: REFDATA }).diagnostics.filter(
      (d) => d.ruleId === "BPL-PRT-002",
    );
  it("reports a place without function 1 only when asked", () => {
    expect(run({})).toEqual([]);
    const on = run({ rules: { "BPL-PRT-002": ["error", { requirePortFunction: true }] } });
    expect(on.map((d) => d.message)).toEqual([
      "Port of discharge 'DEMUC' of KITU0000015 at 0010282 is not a sea port (function 1)",
    ]);
  });
});
