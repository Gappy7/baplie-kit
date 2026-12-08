import { describe, expect, it } from "vitest";
import { createRefData } from "../src/refdata/index.js";

describe("createRefData", () => {
  it("provides only the lookups whose dataset was given", () => {
    expect(Object.keys(createRefData({}))).toEqual([]);
    expect(Object.keys(createRefData({ liners: { CMA: "CMA CGM" } }))).toEqual(["lookupLiner"]);
  });

  it("looks up UN/LOCODEs and returns name and functions", () => {
    const r = createRefData({
      unlocode: [
        ["FRLEH", "Le Havre", "FR", "12345---", 49.5, 0.1],
        ["FRXXX", "Nowhere", "FR", "--3-----"],
      ],
    });
    expect(r.lookupUnlocode?.("FRLEH")).toEqual({ name: "Le Havre", functions: "12345---" });
    expect(r.lookupUnlocode?.("FRABC")).toBeUndefined();
  });

  it("looks up terminals under their UN/LOCODE and liners by code", () => {
    const r = createRefData({
      terminals: { FRLEH: { TNMSC: "Terminal Nord" } },
      liners: { CMA: "CMA CGM" },
    });
    expect(r.lookupTerminal?.("FRLEH", "TNMSC")).toEqual({ name: "Terminal Nord" });
    expect(r.lookupTerminal?.("FRLEH", "NOPE")).toBeUndefined();
    expect(r.lookupTerminal?.("DEHAM", "TNMSC")).toBeUndefined();
    expect(r.lookupLiner?.("CMA")).toEqual({ name: "CMA CGM" });
    expect(r.lookupLiner?.("ZZZ")).toBeUndefined();
  });

  it("is not fooled by prototype property names", () => {
    const r = createRefData({ terminals: {}, liners: {} });
    expect(r.lookupLiner?.("constructor")).toBeUndefined();
    expect(r.lookupTerminal?.("__proto__", "toString")).toBeUndefined();
  });

  it("looks up IMDG classes", () => {
    const r = createRefData({
      imdg: [{ code: "2.1", name: "Gases", description: "Flammable gas" }],
    });
    expect(r.lookupImdgClass?.("2.1")?.name).toBe("Gases");
    expect(r.lookupImdgClass?.("9.9")).toBeUndefined();
  });
});
