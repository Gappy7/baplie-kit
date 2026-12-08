import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseBaplie } from "../../src/index.js";
import { cell2, HEAD2, ids, parse2, swap, variants } from "./helpers.js";

const dir = new URL("../../../../fixtures/authored/v2/", import.meta.url).pathname;
const snap = (n: string) => new URL(`./__snapshots__/${n}.json`, import.meta.url).pathname;
const names = readdirSync(dir)
  .filter((f) => f.endsWith(".edi"))
  .map((f) => f.slice(0, -4));
const run = (n: string) => parseBaplie(new Uint8Array(readFileSync(`${dir}${n}.edi`)));
const eq0 = (r: ReturnType<typeof parse2>) => r.plan.locations[0]?.equipment[0];
const unmapped = (r: ReturnType<typeof parse2>) => r.plan.extensions.unmapped ?? [];

describe("authored v2 fixtures follow the reference", () => {
  it("finds the fixtures", () => {
    expect(names).toHaveLength(8);
  });
  it.each(names)("%s: no error diagnostics, nothing unmapped", (n) => {
    const r = run(n);
    expect(r.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    // Only the 2-digit-year note (every DTM is 101/201/301) and the LOC+11 note (05) are expected.
    expect(r.diagnostics.map((d) => `${d.ruleId} ${d.migRef}`)).toEqual(
      expect.arrayContaining(["BPL-SYN-009 Q-V2-DTM-1"]),
    );
    for (const d of r.diagnostics) {
      expect(["BPL-SYN-009"]).toContain(d.ruleId);
    }
    expect(r.plan.extensions.unmapped).toBeUndefined();
    expect(r.plan.meta).toMatchObject({
      family: "v2",
      bapliVersion: "2.2",
      directory: "D95B",
      associationCode: "SMDG22",
      scope: "unknown",
      stage: "unknown",
    });
    expect(r.plan.locations.every((l) => l.status === "occupied")).toBe(true);
  });
  it("UNB 0032 and the header", () => {
    const r = run("01-sizes-vgm-empty").plan;
    expect(r.meta.interchange).toMatchObject({
      sender: "KITSENDER",
      controlRef: "KITIC21",
      communicationsAgreementId: "CMA",
    });
    expect(r.extensions).toMatchObject({ documentNumber: "KITM21", messageFunction: "9" });
    expect(r.extensions.messageDate).toEqual({ raw: "2612080930", format: "201" });
    expect(r.voyage).toMatchObject({
      voyageNumber: "KV021W",
      loadingVoyage: "KV021E",
      vessel: {
        name: "KIT TEST TWO",
        imo: "9999993",
        operator: { code: "CMA", list: "172", agency: "ZZZ" },
      },
      portOfDeparture: { unlocode: "DEHAM" },
      nextPortOfCall: { unlocode: "NLRTM" },
    });
    expect(r.voyage.dates.atd).toEqual({ raw: "2612081000", format: "201" });
  });
  it("01: sizes, WT vs VGM, empty", () => {
    const eq = run("01-sizes-vgm-empty").plan.locations.map((l) => l.equipment[0]);
    expect(eq.map((e) => e?.weights)).toEqual([
      { vgmKg: 18450 },
      { grossKg: 2250 },
      { vgmKg: 26120 },
      { grossKg: 21300 },
      { vgmKg: 27700 },
      { grossKg: 4800 },
      { vgmKg: 9200 },
    ]);
    expect(eq.map((e) => e?.fullEmpty)).toEqual([
      "full",
      "empty",
      "full",
      "full",
      "full",
      "empty",
      "full",
    ]);
    expect(eq[4]).toMatchObject({ sizeType: "L5G1", lengthFt: 45, idKind: "iso6346" });
    expect(eq[0]?.ports).toMatchObject({
      loading: { unlocode: "DEHAM" },
      discharge: { unlocode: "NLRTM" },
    });
  });
  it("02: reefer set point, range, dry reefer", () => {
    const eq = run("02-reefer").plan.locations.map((l) => l.equipment[0]);
    expect(eq.map((e) => e?.reefer?.setTemp?.value)).toEqual([-18.5, -25, 4, undefined]);
    expect(eq[0]?.reefer).toMatchObject({
      active: true,
      schedule: [{ setTemp: { value: -18.5 } }],
    });
    expect(eq[1]?.reefer?.range).toEqual({ unit: "CEL", min: -28, max: -22 });
    expect(eq[3]?.reefer).toBeUndefined(); // dry reefer: no TMP
    expect(eq[3]?.attributes).toEqual([{ code: "DR", list: "BAPLIE2.2.1-FTX-CLR" }]);
  });
  it("03: dangerous goods, several per unit", () => {
    const eq = run("03-dangerous-goods").plan.locations.map((l) => l.equipment[0]);
    expect(eq[0]?.dangerousGoods[0]).toMatchObject({
      imdgClass: "3",
      unNumber: "1263",
      flashpoint: { value: 23, unit: "CEL" },
      packingGroup: "3",
      properShippingName: "PAINT",
      netWeightKg: 1800,
    });
    expect(eq[1]?.dangerousGoods.map((d) => d.flashpoint?.value ?? null)).toEqual([-43, null]);
    expect(eq[1]?.dangerousGoods[1]).toMatchObject({
      properShippingName: "CORROSIVE LIQUID, N.O.S.",
      packingGroup: "2",
    });
    // The fixture sends no EmS (Q-V2-DGS-1): a packing group must never land there.
    expect(eq.flatMap((e) => e?.dangerousGoods ?? []).map((d) => d.emsNumber)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
    expect(eq[2]?.dangerousGoods[0]).toMatchObject({
      unNumber: "3077",
      packingGroup: "3",
      netWeightKg: 3000,
    });
    expect(eq[2]?.dangerousGoods[0]?.properShippingName).toBeUndefined(); // NIL
  });
  it("04: out-of-gauge on the cell's unit", () => {
    const eq = run("04-out-of-gauge").plan.locations.map((l) => l.equipment[0]);
    expect(eq[0]?.oog).toEqual({
      front: { value: 30, unit: "CMT" },
      back: { value: 30, unit: "CMT" },
      right: { value: 15, unit: "CMT" },
      left: { value: 15, unit: "CMT" },
      height: { value: 40, unit: "CMT" },
    });
    expect(eq[1]?.oog).toEqual({ height: { value: 25, unit: "CMT" } });
  });
  it("05: bundle, routing, status, references, VGM documents", () => {
    const [bundle, vgm, docs] = run("05-bundle-ports-vgm-docs").plan.locations.map(
      (l) => l.equipment[0],
    );
    expect(bundle?.attached).toEqual([
      { kind: "CN", id: "KITU2500025" },
      { kind: "CN", id: "KITU2500030" },
      { kind: "CN", id: "KITU2500046" },
    ]);
    expect(bundle?.attributes).toEqual([{ code: "BD", list: "BAPLIE2.2.1-FTX-CLR" }]);
    expect(vgm?.ports.other).toEqual([{ qualifier: "13", port: { unlocode: "ESALG" } }]);
    expect(vgm?.ports.finalDestination).toEqual({ unlocode: "MACAS" });
    expect(vgm?.bookingRefs).toEqual(["KITBKG0025"]);
    expect(vgm?.extensions).toMatchObject({ equipmentStatus: "6" });
    expect(vgm?.extensions?.vgmDocs?.[0]?.code).toBe("SM1");
    expect(docs?.extensions?.references).toEqual([{ qualifier: "BM", value: "KITBL0025" }]);
    expect(docs?.extensions?.vgmDocs?.[0]).toMatchObject({ code: "DRF" });
  });
  it("06: UNA with custom separators, release character and decimal comma", () => {
    const r = run("06-una-custom-separators").plan;
    const [a, b] = r.locations.map((l) => l.equipment[0]);
    expect(a?.reefer).toMatchObject({
      setTemp: { value: -18.5 },
      range: { min: -20.5, max: -16.5 },
    });
    expect(b?.freeTexts).toEqual([{ qualifier: "AAI", text: "TOP>BOTTOM 1*2; NOTE!" }]);
  });
  it("07: one segment per line, CRLF", () => {
    const r = run("07-segment-per-line-crlf");
    expect(r.plan.locations.map((l) => l.position.raw)).toEqual(["0010282", "0020482"]);
    expect(r.plan.voyage.portOfDeparture?.unlocode).toBe("SGSIN");
  });
});

describe("golden: authored v2 fixtures end to end", () => {
  for (const n of ["03-dangerous-goods", "05-bundle-ports-vgm-docs"]) {
    it(n, async () => {
      await expect(`${JSON.stringify(run(n), null, 2)}\n`).toMatchFileSnapshot(
        snap(`v2-${n.slice(0, 2)}`),
      );
    });
  }
});

describe("ADR 0003 §7: v2 variants are mapped with one BPL-SYN-009 each", () => {
  it("RNG+5 (Q-V2-TMP-1); RNG+4 is the reference and silent", () => {
    const ref = parse2(cell2("0010282::5", ["TMP+2+-18:CEL", "RNG+4+CEL:-20:-16"]));
    expect(variants(ref)).toEqual(["Q-V2-DTM-1"]);
    const r = parse2(cell2("0010282::5", ["TMP+2+-18:CEL", "RNG+5+CEL:-20:-16"]));
    expect(variants(r)).toEqual(["Q-V2-DTM-1", "Q-V2-TMP-1"]);
    expect(eq0(r)?.reefer?.range).toEqual({ unit: "CEL", min: -20, max: -16 });
    expect(eq0(r)?.reefer?.active).toBe(true);
  });
  it("TMP with sign, leading zeros and tenths (Q-V2-TMP-1)", () => {
    const t = (v: string) =>
      eq0(parse2(cell2("0010282::5", [`TMP+2+${v}:CEL`])))?.reefer?.setTemp?.value;
    expect([t("-018"), t("004"), t("-02.5"), t("04.5"), t("-18.0")]).toEqual([
      -18, 4, -2.5, 4.5, -18,
    ]);
  });
  it("RNG without TMP: range kept, not plugged in", () => {
    const r = parse2(cell2("0010282::5", ["RNG+4+CEL:-20:-16"]));
    expect(eq0(r)?.reefer).toMatchObject({ active: false, range: { min: -20, max: -16 } });
  });
  it("LOC+11 beside LOC+13/83 (Q-V2-LOC-1): kept as sent, noted once", () => {
    const body = cell2().flatMap((l) => (l === "LOC+11+NLRTM" ? [l, "LOC+83+BEANR"] : [l]));
    const r = parse2([
      ...body,
      ...body.map((l) => (l.startsWith("LOC+147") ? "LOC+147+0030182::5" : l)),
    ]);
    expect(variants(r)).toEqual(["Q-V2-DTM-1", "Q-V2-LOC-1"]);
    expect(r.diagnostics.find((d) => d.migRef === "Q-V2-LOC-1")?.message).toContain(
      "2 occurrences",
    );
    expect(eq0(r)?.ports).toMatchObject({
      discharge: { unlocode: "NLRTM" },
      finalDestination: { unlocode: "BEANR" },
    });
    expect(variants(parse2(cell2()))).toEqual(["Q-V2-DTM-1"]); // LOC+11 alone: no note
  });
  it("2-digit-year DTM stays raw, no century guessed (Q-V2-DTM-1)", () => {
    const r = parse2(cell2());
    expect(r.plan.extensions.messageDate).toEqual({ raw: "2612080930", format: "201" });
    expect(r.plan.voyage.dates.atd?.iso).toBeUndefined();
    const d303 = parse2(cell2(), swap(HEAD2, "DTM+137", "DTM+137:202612080930:203"));
    expect(d303.plan.extensions.messageDate?.iso).toBe("2026-12-08T09:30");
  });
  it("LOC+147 without 3055 (Q-V2-LOC-3) and 6-digit BBRRTT (README §8.1)", () => {
    const r = parse2([...cell2("0010282"), ...cell2("010382::5")]);
    expect(variants(r)).toEqual(["Q-V2-DTM-1", "Q-V2-LOC-3", "README §8.1"]);
    expect(r.plan.locations.map((l) => l.position.iso9711)).toEqual(["0010282", "0010382"]);
  });
  it("header RFF, header NAD, voyage FTX (Q-V2-STR-2)", () => {
    const head = [
      ...HEAD2.slice(0, 3),
      "RFF+AGO:AG1",
      "NAD+CA+CMA:172:20",
      ...HEAD2.slice(3),
      "FTX+AAI+++NOTE",
    ];
    const r = parse2(cell2(), head);
    expect(variants(r)).toEqual(["Q-V2-DTM-1", "Q-V2-STR-2", "Q-V2-STR-2", "Q-V2-STR-2"]);
    expect(r.plan.extensions.relatedMessages).toEqual([{ qualifier: "AGO", reference: "AG1" }]);
    expect(r.plan.extensions.parties).toEqual([
      { qualifier: "CA", party: { code: "CMA", list: "172", agency: "20" }, contacts: [] },
    ]);
    expect(r.plan.extensions.notes).toEqual([{ qualifier: "AAI", text: "NOTE" }]);
    expect(r.diagnostics.filter((d) => d.severity !== "info")).toEqual([]);
  });
  it("NAD+CA is the reference, NAD+CF a known variant (Q-V2-NAD-1)", () => {
    const ca = parse2(cell2("0010282::5", [], ["NAD+CA+CMA:172:20"]));
    expect(variants(ca)).toEqual(["Q-V2-DTM-1"]);
    expect(eq0(ca)?.operator).toBeUndefined();
    expect(eq0(ca)?.extensions?.parties?.[0]).toMatchObject({ qualifier: "CA" });
    const cf = parse2(cell2("0010282::5", [], ["NAD+CF+CMA:172:20"]));
    expect(variants(cf)).toEqual(["Q-V2-DTM-1", "Q-V2-NAD-1"]);
    expect(eq0(cf)?.operator).toEqual({ code: "CMA", list: "172", agency: "20" });
  });
  it("RFF dummy `1` is ignored, real references are kept (Q-V2-STR-4)", () => {
    const r = parse2(cell2("0010282::5", [], [], ["FTX+AAA+++X"]));
    expect(eq0(r)?.bookingRefs).toEqual([]);
    expect(eq0(r)?.extensions?.references).toBeUndefined();
    const real = parse2(cell2().map((l) => (l === "RFF+BM:1" ? "RFF+ET:0120006" : l)));
    expect(eq0(real)?.extensions?.references).toEqual([{ qualifier: "ET", value: "0120006" }]);
  });
});

describe("ADR 0003 §7: the other version's forms are NOT accepted (unmapped, BPL-SYN-007)", () => {
  it("MEA+AAE+VGM (the v3 form), DIM+13, DIM+9 is the v2 form", () => {
    const r = parse2(cell2("0010282::5", ["MEA+AAE+VGM+KGM:9000", "DIM+13+CMT:::28"]));
    expect(unmapped(r).map((u) => u.tag)).toEqual(["MEA", "DIM"]);
    expect(eq0(r)?.weights).toEqual({ grossKg: 9800 });
    expect(eq0(r)?.oog).toBeUndefined();
  });
  it("MEA+VGM++KGM in 6311 is the v2 reference, silent (Q-V2-MEA-1)", () => {
    const r = parse2(cell2().map((l) => (l.startsWith("MEA") ? "MEA+VGM++KGM:9000" : l)));
    expect(variants(r)).toEqual(["Q-V2-DTM-1"]);
    expect(eq0(r)?.weights).toEqual({ vgmKg: 9000 });
  });
  it("WT and VGM on one unit: both kept (Q-V2-MEA-1)", () => {
    const r = parse2(cell2("0010282::5", ["MEA+VGM++KGM:9000"]));
    expect(eq0(r)?.weights).toEqual({ grossKg: 9800, vgmKg: 9000 });
  });
  it("v3-only segments in a v2 message: HAN, TSR, CNT, UNS", () => {
    const r = parse2([...cell2(), "CNT+8:1"]);
    expect(unmapped(r).map((u) => [u.tag, u.reason])).toEqual([["CNT", "unknown-segment"]]);
  });
  it("vessel id under ZZZ is not mapped to imo (Q-V2-TDT-1); the name is", () => {
    const r = parse2(cell2(), swap(HEAD2, "TDT", "TDT+20+V1+++CMA:172:20+++1234567:ZZZ:ZZZ:SHIP"));
    expect(r.plan.voyage.vessel).toMatchObject({ name: "SHIP", operator: { code: "CMA" } });
    expect(r.plan.voyage.vessel.imo).toBeUndefined();
    expect(unmapped(r).map((u) => u.tag)).toEqual(["TDT"]);
  });
});

describe("mapping facts", () => {
  it("merges repeated LOC+147 (flats, half-heights) into one location, in order", () => {
    const second = cell2("0010282::5").map((l) => l.replace("KITU0000015", "KITU0000023"));
    const r = parse2([...cell2(), ...second, ...cell2("0030282::5")]);
    expect(r.plan.locations).toHaveLength(2);
    expect(r.plan.locations[0]?.equipment.map((e) => e.id)).toEqual(["KITU0000015", "KITU0000023"]);
    expect(r.plan.locations[0]?.sourceGroups).toHaveLength(2);
    expect(r.diagnostics.filter((d) => d.ruleId === "BPL-SYN-006").map((d) => d.severity)).toEqual([
      "info",
    ]);
  });
  it("ZZZ positions are kept raw and never normalised (p. 13)", () => {
    const r = parse2(cell2("0010282::ZZZ"));
    expect(r.plan.locations[0]?.position).toEqual({
      raw: "0010282",
      scheme: "unknown",
      deck: "unknown",
    });
    expect(variants(r)).toEqual(["Q-V2-DTM-1"]);
  });
  it("Ro/Ro position with agency 87", () => {
    const r = parse2(cell2("010010282::87"));
    expect(r.plan.locations[0]?.position).toMatchObject({
      scheme: "stoloc",
      deckNumber: 1,
      bay: 1,
      row: 2,
      tier: 82,
    });
  });
  it("LBR is converted to kg; other units are not", () => {
    const lbr = parse2(cell2().map((l) => (l.startsWith("MEA") ? "MEA+WT++LBR:1000" : l)));
    expect(eq0(lbr)?.weights.grossKg).toBe(453.592);
    const tne = parse2(cell2().map((l) => (l.startsWith("MEA") ? "MEA+WT++TNE:9" : l)));
    expect(unmapped(tne).map((u) => u.reason)).toEqual(["malformed"]);
  });
  it("size-type placeholders are partial (p. 25)", () => {
    const sz = (c: string) => {
      const e = eq0(parse2(cell2("0010282::5", [], []).map((l) => l.replace("22G1", c))));
      return [e?.sizeTypePartial, e?.lengthFt, e?.heightCode, e?.typeGroup];
    };
    expect(sz("22G1")).toEqual([false, 20, "2", "G"]);
    expect(sz("4999")).toEqual([true, 40, undefined, undefined]);
    expect(sz("4299")).toEqual([true, 40, "2", undefined]);
    expect(sz("9999")).toEqual([true, undefined, undefined, undefined]);
  });
  it("break-bulk and other equipment kinds", () => {
    const r = parse2(cell2().map((l) => (l.startsWith("EQD") ? "EQD+BB+DEHAM00001+++" : l)));
    expect(eq0(r)).toMatchObject({ kind: "BB", id: "DEHAM00001", idKind: "breakbulk" });
  });
  it("GID, GDS and the HAN/CLR/SIN code tables keep a list marker, nothing is translated", () => {
    const r = parse2(
      cell2(
        "0010282::5",
        [],
        [],
        [
          "GID++1:PK",
          "GDS+44",
          "FTX+HAN+++OD",
          "FTX+CLR+++BD",
          "FTX+SIN+++SWS",
          "FTX+SIN+++PLEASE ROTATE",
          "FTX+ZZZ+++AGREED",
        ],
      ),
    );
    expect(eq0(r)?.extensions).toMatchObject({
      packages: { count: 1, type: "PK" },
      hsCodes: ["44"],
    });
    expect(eq0(r)?.handling).toEqual([{ code: "OD", list: "BAPLIE2.2.1-FTX-HAN" }]);
    expect(eq0(r)?.attributes).toEqual([
      { code: "BD", list: "BAPLIE2.2.1-FTX-CLR" },
      { code: "SWS", list: "BAPLIE2.2.1-FTX-SIN" },
    ]);
    expect(eq0(r)?.freeTexts.map((f) => f.text)).toEqual(["PLEASE ROTATE", "AGREED"]);
    const bad = parse2(cell2("0010282::5", [], [], ["FTX+HAN+++XX"]));
    expect(unmapped(bad).map((u) => u.tag)).toEqual(["FTX"]);
  });
  it("a cell without RFF is tolerated: one aggregated note (Q-V2-STR-4)", () => {
    const noRff = (pos: string) => cell2(pos).filter((l) => !l.startsWith("RFF"));
    const r = parse2([...noRff("0010282::5"), ...noRff("0030282::5"), ...cell2("0050282::5")]);
    expect(ids(r)).not.toContain("BPL-SYN-005");
    expect(variants(r)).toEqual(["Q-V2-DTM-1", "Q-V2-STR-4"]);
    expect(r.diagnostics.find((d) => d.migRef === "Q-V2-STR-4")?.message).toContain(
      "2 occurrences",
    );
  });
  it("a missing mandatory MEA is BPL-SYN-005", () => {
    const r = parse2(cell2().filter((l) => !l.startsWith("MEA")));
    expect(ids(r)).toContain("BPL-SYN-005");
  });
  it("a second message in the interchange is not mapped (BPL-SYN-010)", () => {
    const one = cell2().join("'");
    const text = `UNB+UNOA:2+S+R+261208:0930+IC1'${HEAD2.join("'")}'${one}'UNT+${HEAD2.length + cell2().length + 1}+M1'${HEAD2.join("'")}'${one}'UNT+9+M1'UNZ+2+IC1'`;
    const r = parseBaplie(text);
    expect(ids(r)).toContain("BPL-SYN-010");
    expect(r.plan.locations).toHaveLength(1);
  });
});

describe("regressions: data that would be lost silently", () => {
  it("DGS C235 (element 8) and C236 (element 9) come after the unused 8126", () => {
    const r = parse2(
      cell2("0010282::5", [], ["DGS+IMD+3:123+1263+023:CEL+3+F-E+310++33:1263+3:8"]),
    );
    expect(eq0(r)?.dangerousGoods[0]).toMatchObject({
      imdgClass: "3",
      imdgPage: "123",
      emsNumber: "F-E",
      mfag: "310",
      hazardIdNumber: "33",
      substanceNumber: "1263",
      labelMarkings: ["3", "8"],
    });
    expect(eq0(r)?.dangerousGoods[0]?.subsidiaryRisks).toEqual([]); // not guessed (Q-V2-DGS-1)
    expect(unmapped(r)).toEqual([]);
  });
  it("FTX in grp4: net weight and planner reference are kept; NIL gives no name", () => {
    const r = parse2(cell2("0010282::5", [], ["DGS+IMD+3", "FTX+AAD+++NIL:12.5:REF1"]));
    expect(eq0(r)?.dangerousGoods[0]).toMatchObject({ netWeightKg: 12.5, plannerRef: "REF1" });
    expect(eq0(r)?.dangerousGoods[0]?.properShippingName).toBeUndefined();
    const bad = parse2(cell2("0010282::5", [], ["DGS+IMD+3", "FTX+AAD+++X:HEAVY"]));
    expect(unmapped(bad).map((u) => u.reason)).toEqual(["malformed"]);
  });
  it("vessel nationality (C222.8453) is kept", () => {
    const r = parse2(
      cell2(),
      swap(HEAD2, "TDT", "TDT+20+V1+++CMA:172:20+++9999993:146:11:SHIP:FR"),
    );
    expect(r.plan.voyage.vessel.nationality).toBe("FR");
  });
  it("a vessel id one '+' short is unmapped, not dropped", () => {
    const r = parse2(cell2(), swap(HEAD2, "TDT", "TDT+20+V1+++CMA:172:20++9999993:146:11:SHIP"));
    expect(unmapped(r).map((u) => [u.tag, u.reason])).toEqual([["TDT", "malformed"]]);
  });
  it("a second DIM for the same side is unmapped, not overwritten", () => {
    const r = parse2(cell2("0010282::5", ["DIM+9+CMT:::40", "DIM+9+CMT:::50"]));
    expect(eq0(r)?.oog?.height?.value).toBe(40);
    expect(unmapped(r).map((u) => u.tag)).toEqual(["DIM"]);
  });
  it("a second LOC with the same port qualifier is unmapped, not overwritten", () => {
    const r = parse2(cell2().flatMap((l) => (l === "LOC+9+DEHAM" ? [l, "LOC+9+BEANR"] : [l])));
    expect(eq0(r)?.ports.loading?.unlocode).toBe("DEHAM");
    expect(unmapped(r).map((u) => u.tag)).toEqual(["LOC"]);
  });
  it("DIM+1 / DIM+10 keep all three components", () => {
    const r = parse2(cell2("0010282::5", ["DIM+1+CMT:300:200:100", "DIM+10+INH:5"]));
    expect(eq0(r)?.extensions?.dimensions).toEqual([
      { qualifier: "1", unit: "CMT", length: 300, width: 200, height: 100 },
      { qualifier: "10", unit: "INH", length: 5 },
    ]);
  });
});
