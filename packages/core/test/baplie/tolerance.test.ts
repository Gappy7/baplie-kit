import { describe, expect, it } from "vitest";
import { cell, HEAD, ids, parse, swap, variants } from "./helpers.js";

const eq0 = (r: ReturnType<typeof parse>) => r.plan.locations[0]?.equipment[0];
const unmapped = (r: ReturnType<typeof parse>) => r.plan.extensions.unmapped ?? [];

describe("ADR 0003 §7: known variants are mapped with one BPL-SYN-009 each", () => {
  it("UNB date with 8 digits (Q-UNB-1)", () => {
    const r = parse(cell(), HEAD, "UNB+UNOA:2+S+R+20261208:0930+IC1");
    expect(variants(r)).toEqual(["Q-UNB-1"]);
    expect(r.plan.meta.interchange.preparedAt?.iso).toBe("2026-12-08T09:30");
  });
  it("2-digit-year DTM (Q-V2-DTM-1): kept raw, no century guessed", () => {
    const r = parse(cell(), swap(HEAD, "DTM+137", "DTM+137:261208:101"));
    expect(variants(r)).toEqual(["Q-V2-DTM-1"]);
    expect(r.plan.extensions.messageDate).toEqual({ raw: "261208", format: "101" });
  });
  it("LOC+147 without list/agency (Q-LOC-1), counted once", () => {
    const r = parse([...cell("0010282::5"), ...cell("0030282")]);
    expect(variants(r)).toEqual(["Q-LOC-1"]);
    expect(r.diagnostics.find((d) => d.ruleId === "BPL-SYN-009")?.message).toContain(
      "2 occurrences",
    );
    expect(r.plan.locations.map((l) => l.position.iso9711)).toEqual(["0010282", "0030282"]);
  });
  it("6-digit position (design §8.1)", () => {
    const r = parse(cell("010282:9711:5"));
    expect(variants(r)).toEqual(["design §8.1"]);
    expect(r.plan.locations[0]?.position).toMatchObject({ raw: "010282", iso9711: "0010282" });
  });
  it("FTX+AGW with STOWLOC list (Q-BLK-1), code not translated", () => {
    const r = parse(["LOC+147+0010282:9711:5", "FTX+AGW++LST:STOWLOC:306", "CNT+8:0"]);
    expect(variants(r)).toEqual(["Q-BLK-1"]);
    expect(r.plan.locations[0]).toMatchObject({
      status: "blocked",
      blockReason: { code: "LST", list: "STOWLOC" },
    });
  });
  it("TSR C537 as 1::306 (Q-TSR-1)", () => {
    const r = parse(
      cell("0010282:9711:5", [], undefined, []).flatMap((l) =>
        l === "LOC+11+NLRTM" ? [l, "TSR+++1::306"] : [l],
      ),
    );
    expect(variants(r)).toEqual(["Q-TSR-1"]);
    expect(eq0(r)?.extensions?.transportPriorities).toEqual([
      { locQualifier: "11", unlocode: "NLRTM", priority: 1 },
    ]);
  });
  it("MEA VCG and ZC2 spellings (Q-MEA-1, Q-MEA-2)", () => {
    const r = parse(cell("0010282:9711:5", ["MEA+AAE+VCG+CMT:345", "MEA+AAE+ZC2+P1:5"]));
    expect(variants(r).sort()).toEqual(["Q-MEA-1", "Q-MEA-2"]);
    expect(eq0(r)?.extensions).toMatchObject({
      vcg: { value: 345, unit: "CMT" },
      atmosphere: { co2: { value: 5, unit: "P1" } },
    });
  });
  it("TDT one '+' short and without IMO qualifier (Q-TDT-1)", () => {
    const r = parse(cell(), swap(HEAD, "TDT", "TDT+20+V1+1++CMA:LINES:306+++9501344::11:NAME"));
    expect(variants(r)).toEqual(["Q-TDT-1", "Q-TDT-1"]);
    expect(r.plan.voyage.vessel).toMatchObject({ imo: "9501344", name: "NAME" });
    const c = parse(cell(), swap(HEAD, "TDT", "TDT+20+V1+1++CMA:LINES:306++++4XYZ::296:NAME"));
    expect(c.plan.voyage.vessel.callSign).toBe("4XYZ");
  });
  it("BGM with the stage in 4343 and C002 in the 3rd component (Q-BGM-2)", () => {
    const r = parse(cell(), swap(HEAD, "BGM", "BGM+659::LOADONLY+M1++38"));
    expect(variants(r)).toEqual(["Q-BGM-2", "Q-BGM-2"]);
    expect(r.plan.meta).toMatchObject({
      scope: "partial",
      scopeDetail: "LOADONLY",
      stage: "final",
    });
  });
  it("BGM stage X38 stays unknown (Q-BGM-1)", () => {
    const r = parse(cell(), swap(HEAD, "BGM", "BGM+658+M1+9++X38"));
    expect(variants(r)).toEqual(["Q-BGM-1"]);
    expect(r.plan.meta.stage).toBe("unknown");
  });
  it("EQD with 8249 and an id without list (Q-EQD-1)", () => {
    const r = parse(cell("0010282:9711:5", [], "EQD+CN+KITU0000015+22G1:6346:5++2+5"));
    expect(variants(r)).toEqual(["Q-EQD-1", "Q-EQD-1"]);
    expect(eq0(r)).toMatchObject({
      idKind: "iso6346",
      fullEmpty: "full",
      extensions: { equipmentStatus: "2" },
    });
  });
  it("RFF+SQ+1 (Q-RFF-1)", () => {
    const r = parse(cell("0010282:9711:5", ["RFF+SQ+1"]));
    expect(variants(r)).toEqual(["Q-RFF-1"]);
    expect(eq0(r)?.sequence).toBe(1);
  });
  it("NAD+CA in an equipment group (Q-NAD-1): not the operator", () => {
    const c = cell();
    c.splice(3, 0, "NAD+CA+MSC:LINES:306");
    const r = parse(c);
    expect(variants(r)).toEqual(["Q-NAD-1"]);
    expect(eq0(r)?.extensions?.parties?.[0]?.party.code).toBe("MSC");
    expect(eq0(r)?.operator?.code).toBe("CMA");
  });
  it("DGS amendment in 8078 and decimal/negative flashpoint (Q-DGS-1)", () => {
    const r = parse(cell("0010282:9711:5", [], undefined, ["DGS+IMD+3:35-10+1263+-4.5:CEL+2"]));
    expect(variants(r)).toEqual(["Q-DGS-1", "Q-DGS-1"]);
    expect(eq0(r)?.dangerousGoods[0]).toMatchObject({
      amendment: "35-10",
      flashpoint: { value: -4.5, unit: "CEL" },
    });
  });
  it("ATT PSN as :::TEXT (Q-ATT-1)", () => {
    const r = parse(
      cell("0010282:9711:5", [], undefined, [
        "DGS+IMD+3::36-12+1263",
        "ATT+26+PSN:DGATT:306+:::PAINT",
      ]),
    );
    expect(variants(r)).toEqual(["Q-ATT-1"]);
    expect(eq0(r)?.dangerousGoods[0]?.properShippingName).toBe("PAINT");
  });
  it("equipment LOC with C517 list/agency, LOC+11+DEHAM:16:6 (Q-LOC-3)", () => {
    const r = parse(cell().map((l) => (l === "LOC+11+NLRTM" ? "LOC+11+NLRTM:16:6" : l)));
    expect(variants(r)).toEqual(["Q-LOC-3"]);
    expect(eq0(r)?.ports.discharge).toEqual({ unlocode: "NLRTM" });
  });
});

describe("ADR 0003 §7: version-specific or untraceable forms are NOT accepted (unmapped, BPL-SYN-007)", () => {
  const body = (extra: string[]) => cell("0010282:9711:5", extra);
  it("LOC+12 (Q-LOC-3)", () => {
    const r = parse(body([]).flatMap((l) => (l === "LOC+11+NLRTM" ? [l, "LOC+12+DEHAM"] : [l])));
    expect(unmapped(r).map((u) => [u.tag, u.reason])).toEqual([["LOC", "unknown-qualifier"]]);
    expect(ids(r)).toEqual(["BPL-SYN-007"]);
  });
  it("RNG+4 (the v2 qualifier)", () => {
    const r = parse(cell("0010282:9711:5", [], undefined, ["TMP+2+-18:CEL", "RNG+4+CEL:-20:-16"]));
    expect(unmapped(r).map((u) => u.raw)).toEqual(["RNG+4+CEL:-20:-16'"]);
    expect(eq0(r)?.reefer?.range).toBeUndefined();
  });
  it("DIM+9 (the v2 over-height qualifier)", () => {
    const r = parse(body(["DIM+9+CMT:::28"]));
    expect(unmapped(r).map((u) => u.tag)).toEqual(["DIM"]);
    expect(eq0(r)?.oog).toBeUndefined();
  });
  it("MEA+VGM++KGM:n (VGM in 6311, the v2 form)", () => {
    const r = parse(body(["MEA+VGM++KGM:9000"]));
    expect(unmapped(r).map((u) => u.tag)).toEqual(["MEA"]);
    expect(eq0(r)?.weights.vgmKg).toBeUndefined();
  });
  it("example typos: CNT+8+3, MEA+AEE, DIM+13+CMT+::68", () => {
    const r = parse([...body(["MEA+AEE+T+KGM:2000", "DIM+13+CMT+::68"]).slice(0, -1), "CNT+8+1"]);
    expect(unmapped(r).map((u) => u.tag)).toEqual(["MEA", "DIM", "CNT"]);
    expect(
      unmapped(r).every((u) => u.reason === "malformed" || u.reason === "unknown-qualifier"),
    ).toBe(true);
  });
  it("RZD attribute (newer than the MIG)", () => {
    const r = parse(
      cell("0010282:9711:5", [], undefined, ["DGS+IMD+3::36-12+1263", "ATT+26+RZD:DGATT:306+X"]),
    );
    expect(unmapped(r).map((u) => u.tag)).toEqual(["ATT"]);
  });
});

describe("mapping facts", () => {
  it("unit conversion: LBR and TNE to kg", () => {
    const r = parse(cell().map((l) => (l.startsWith("MEA+AAE+AET") ? "MEA+AAE+AET+LBR:1000" : l)));
    expect(eq0(r)?.weights.grossKg).toBe(453.592);
  });
  it("detail kept: stack weight significance, bundle attachments", () => {
    const r = parse(
      cell("0010282:9711:5", ["MEA+AAE+BRK:6+KGM:40000"], undefined, [
        "EQA+CN+KITU0000020:6346:5",
        "NAD+CF+CMA:LINES:306",
      ]),
    );
    expect(eq0(r)?.extensions?.maxStackWeight).toEqual({ kg: 40000, significance: "6" });
    expect(eq0(r)?.attached).toEqual([
      { kind: "CN", id: "KITU0000020", operator: { code: "CMA", list: "LINES", agency: "306" } },
    ]);
  });
  it("time-dependent reefer settings: first instance is the default", () => {
    const r = parse(
      cell("0010282:9711:5", [], "EQD+CN+KITU0000015:6346:5+22R1:6346:5+++5", [
        "TMP+2",
        "RNG+5+CEL:-20:-16",
        "TMP+2+-18:CEL",
        "DTM+194:202612090600:203",
      ]),
    );
    expect(r.diagnostics).toEqual([]);
    const rf = eq0(r)?.reefer;
    expect(rf?.schedule).toHaveLength(2);
    expect(rf?.range).toEqual({ unit: "CEL", min: -20, max: -16 });
    expect(rf?.setTemp).toBeUndefined();
    expect(rf?.schedule[1]).toMatchObject({
      setTemp: { value: -18, unit: "CEL" },
      from: { iso: "2026-12-09T06:00" },
    });
  });
  it("a clean message gives no diagnostics", () => {
    expect(parse(cell()).diagnostics).toEqual([]);
  });
});
