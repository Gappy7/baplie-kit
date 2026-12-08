import { describe, expect, it } from "vitest";
import {
  PRESET_NAMES,
  PRESETS,
  RULES,
  resolveConfig,
  STRICT_RULES,
  withPreset,
} from "../src/index.js";

describe("presets", () => {
  it("strict only names registered warning rules", () => {
    for (const id of STRICT_RULES) {
      expect(RULES.find((r) => r.id === id)?.severity, id).toBe("warning");
    }
    expect(PRESET_NAMES).toEqual(["recommended", "strict"]);
  });

  it("strict never contains configurable heuristics", () => {
    for (const id of ["WGT-002", "WGT-004", "WGT-006", "RFR-002", "RFR-003"]) {
      expect(STRICT_RULES).not.toContain(`BPL-${id}`);
    }
  });

  it("recommended leaves the config untouched", () => {
    const cfg = { rules: { "BPL-WGT-006": "off" } };
    expect(withPreset("recommended", cfg)).toBe(cfg);
    expect(withPreset("recommended", undefined)).toBeUndefined();
  });

  it("strict raises the listed rules to error", () => {
    const resolved = resolveConfig(withPreset("strict"), RULES);
    for (const id of STRICT_RULES) expect(resolved.get(id)?.severity).toBe("error");
    expect(resolved.get("BPL-WGT-002")?.severity).toBe("warning");
  });

  it("explicit user entries win over the preset", () => {
    const merged = withPreset("strict", { rules: { "BPL-POS-003": "off" } });
    const resolved = resolveConfig(merged, RULES);
    expect(resolved.get("BPL-POS-003")?.enabled).toBe(false);
    expect(resolved.get("BPL-POS-004")?.severity).toBe("error");
  });

  it("passes a malformed config through for resolveConfig to report", () => {
    expect(withPreset("strict", [])).toEqual([]);
    expect(withPreset("strict", { rules: 3 })).toEqual({ rules: 3 });
    expect(Object.keys(PRESETS.strict.rules)).toHaveLength(STRICT_RULES.length);
  });
});
