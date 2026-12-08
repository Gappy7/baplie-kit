import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseBaplie } from "../../src/index.js";
import { cell, HEAD, ids, msg, parse, swap } from "./helpers.js";

describe("structural diagnostics", () => {
  it("BPL-SYN-005: mandatory CNT missing", () => {
    const r = parse(cell().slice(0, -1));
    const d = r.diagnostics.filter((x) => x.ruleId === "BPL-SYN-005");
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({ severity: "error", migRef: "BAPLIE 3.1.1 MIG §4.4 pos 00520" });
  });
  it("BPL-SYN-005: BGM missing", () => {
    const r = parse(
      cell(),
      HEAD.filter((l) => !l.startsWith("BGM")),
    );
    expect(ids(r)).toContain("BPL-SYN-005");
    expect(r.diagnostics.find((d) => d.ruleId === "BPL-SYN-005")?.message).toContain("BGM");
  });
  it("BPL-SYN-006: segment in the wrong place goes to unmapped, state untouched", () => {
    const c = cell();
    c.splice(1, 0, "MEA+AAE+AET+KGM:1");
    const r = parse(c);
    expect(ids(r)).toEqual(["BPL-SYN-006"]);
    expect(r.plan.extensions.unmapped?.[0]).toMatchObject({
      tag: "MEA",
      reason: "out-of-order",
      path: "SG6",
      position: "0010282",
    });
    expect(r.plan.locations[0]?.equipment).toHaveLength(1);
  });
  it("BPL-SYN-006: segment repeated beyond its maximum (MEA max 9)", () => {
    const r = parse(
      cell(
        "0010282:9711:5",
        Array.from({ length: 9 }, (_, i) => `MEA+AAE+AAO+P1:${i}`),
      ),
    );
    expect(ids(r)).toEqual(["BPL-SYN-006"]);
  });
  it("BPL-SYN-007: an unknown segment is kept and does not close open groups", () => {
    const c = cell();
    c.splice(3, 0, "XYZ+1+2");
    const r = parse(c);
    expect(ids(r)).toEqual(["BPL-SYN-007"]);
    expect(r.plan.extensions.unmapped?.[0]).toMatchObject({
      tag: "XYZ",
      raw: "XYZ+1+2'",
      reason: "unknown-segment",
      equipmentId: "KITU0000015",
    });
    expect(r.plan.locations[0]?.equipment[0]?.ports.discharge).toEqual({ unlocode: "NLRTM" });
    expect(r.plan.locations[0]?.declaredCount).toBe(1);
  });
  it("two LOC+147 for one position merge; every group is recorded (Q-STR-2)", () => {
    const second = cell("0010282:9711:5", [], "EQD+CN+KITU0000020:6346:5+22G1:6346:5+++5");
    const r = parse([...cell(), ...second]);
    const l = r.plan.locations;
    expect(l).toHaveLength(1);
    expect(l[0]?.equipment.map((e) => e.id)).toEqual(["KITU0000015", "KITU0000020"]);
    expect(l[0]?.sourceGroups).toHaveLength(2);
    expect(l[0]?.sourceGroups[1]?.segmentIndex).toBeGreaterThan(
      l[0]?.sourceGroups[0]?.segmentIndex ?? 0,
    );
    expect(l[0]?.equipment.map((e) => e.source.segmentIndex)).toEqual([
      (l[0]?.sourceGroups[0]?.segmentIndex ?? 0) + 1,
      (l[0]?.sourceGroups[1]?.segmentIndex ?? 0) + 1,
    ]);
    expect(l[0]?.declaredCount).toBe(2);
    expect(r.diagnostics).toMatchObject([{ ruleId: "BPL-SYN-006", severity: "info" }]);
  });
  it("source spans cover whole groups", () => {
    const r = parse(cell());
    const loc = r.plan.locations[0];
    expect(loc?.source.segmentCount).toBe(7);
    expect(loc?.equipment[0]?.source.segmentCount).toBe(5);
  });
  it("BPL-SYN-010: additional messages are not mapped", () => {
    const body = [...HEAD, ...cell(), "UNT+18+M1"].join("'");
    const two = `UNB+UNOA:2+S+R+261208:0930+IC1'${body}'${body.replace("M1", "M2")}'UNZ+2+IC1'`;
    const r = parseBaplie(two);
    expect(r.plan.meta.messageRef).toBe("M1");
    expect(r.diagnostics.filter((d) => d.ruleId === "BPL-SYN-010")).toMatchObject([
      { severity: "warning", message: expect.stringContaining("M2") },
    ]);
    expect(r.plan.locations).toHaveLength(1);
  });
});

describe("version detection", () => {
  const head = (unh: string) => swap(HEAD, "UNH", unh);
  it("BPL-SYN-008: wrong association code still maps as v3, with a warning", () => {
    const r = parse(cell(), head("UNH+M1+BAPLIE:D:13B:UN:SMDG30"));
    expect(r.plan.meta).toMatchObject({
      family: "v3",
      bapliVersion: "unknown",
      associationCode: "SMDG30",
    });
    expect(r.diagnostics).toMatchObject([{ ruleId: "BPL-SYN-008", severity: "warning" }]);
  });
  it("BPL-SYN-008: unknown release is decided from the structure (UNS/CNT → v3)", () => {
    const r = parse(cell(), head("UNH+M1+BAPLIE:D:99Z:UN"));
    expect(r.plan.meta.family).toBe("v3");
    expect(r.plan.locations).toHaveLength(1);
    expect(r.diagnostics[0]).toMatchObject({ ruleId: "BPL-SYN-008" });
    expect(r.diagnostics[0]?.message).toContain("guessed v3");
  });
  it("structure without UNS/CNT and MEA before EQD is guessed v2 and mapped", () => {
    const text =
      "UNB+UNOA:2+S+R+261208:0930+IC1'UNH+M1+BAPLIE:D:99Z:UN'BGM++M1+9'LOC+147+0010282::5'MEA+WT++KGM:1000'RFF+BM:1'EQD+CN+X'UNT+7+M1'UNZ+1+IC1'";
    const r = parseBaplie(text);
    expect(r.plan.meta.family).toBe("v2");
    expect(r.plan.locations).toHaveLength(1);
    expect(r.plan.locations[0]?.equipment[0]?.weights).toEqual({ grossKg: 1000 });
    expect(ids(r)).toContain("BPL-SYN-008");
    expect(ids(r)).not.toContain("BPL-SYN-001");
  });
  it("v2 messages (SMDG22) are recognised and mapped (M2c)", () => {
    const d = fileURLToPath(new URL("../../../../fixtures/authored/v2/", import.meta.url));
    const r = parseBaplie(readFileSync(`${d}01-sizes-vgm-empty.edi`));
    expect(r.plan.meta).toMatchObject({ family: "v2", bapliVersion: "2.2" });
    expect(r.plan.locations).toHaveLength(7);
    expect(r.diagnostics.map((x) => x.ruleId)).toEqual(["BPL-SYN-009"]);
  });
  it("options.version overrides a missing identifier", () => {
    const r = parseBaplie(msg(cell(), head("UNH+M1+FOO:D:00A:UN")), { version: "v3" });
    expect(r.plan.locations).toHaveLength(1);
  });
  it("no UNH at all", () => {
    const r = parseBaplie("UNB+UNOA:2+S+R+261208:0930+IC1'UNZ+0+IC1'");
    expect(ids(r)).toEqual(expect.arrayContaining(["BPL-SYN-005", "BPL-SYN-008"]));
    expect(r.plan.locations).toEqual([]);
  });
});

describe("parseBaplie never throws", () => {
  const good = msg(cell());
  it("empty and junk input", () => {
    for (const x of [
      "",
      " ",
      "'",
      "UNB",
      "UNH+",
      "\u0000\u0001",
      "UNA:+.? '",
      new Uint8Array(0),
      new Uint8Array([255, 254, 0]),
    ]) {
      expect(() => parseBaplie(x)).not.toThrow();
      expect(parseBaplie(x).plan.locations).toEqual([]);
    }
  });
  it("random strings and mutated messages", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 400 }), (s) => {
        const r = parseBaplie(s);
        return Array.isArray(r.diagnostics) && Array.isArray(r.plan.locations);
      }),
      { numRuns: 300 },
    );
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: good.length }),
        fc.integer({ min: 0, max: 60 }),
        fc.string({ maxLength: 6 }),
        (at, cut, ins) => {
          const t = good.slice(0, at) + ins + good.slice(at + cut);
          return Array.isArray(parseBaplie(t).diagnostics);
        },
      ),
      { numRuns: 500 },
    );
  });
  it("truncated at every position", () => {
    for (let i = 0; i < good.length; i += 7)
      expect(() => parseBaplie(good.slice(0, i))).not.toThrow();
  });
});
