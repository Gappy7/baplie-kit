import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseDateValue, parseInterchangeDate } from "../../src/baplie/dates.js";
import {
  checkDigit,
  deckOfTier,
  decodeSizeType,
  isValidIso6346,
  parsePosition,
  validateIso6346,
} from "../../src/index.js";

describe("iso6346", () => {
  it("computes the check digit of the standard's example", () => {
    expect(checkDigit("CSQU305438")).toBe(3);
    expect(isValidIso6346("CSQU3054383")).toBe(true);
  });
  it("flags a wrong check digit", () => {
    expect(validateIso6346("CSQU3054384")).toBe("bad-check-digit");
  });
  it("rejects bad shapes", () => {
    for (const id of ["", "CSQU305438", "CSQX3054383", "csqu3054383", "NONE0000123", "TBN1"]) {
      expect(validateIso6346(id)).toBe("bad-format");
    }
    expect(checkDigit("short")).toBeUndefined();
  });
  it("accepts every id of the authored v3 fixtures declared as 6346", () => {
    const d = fileURLToPath(new URL("../../../../fixtures/authored/v3/", import.meta.url));
    const bad: string[] = [];
    for (const f of readdirSync(d).filter((x) => x.endsWith(".edi"))) {
      for (const m of readFileSync(d + f, "latin1").matchAll(/EQD\+CN\+([A-Z0-9]+):6346/g)) {
        if (!isValidIso6346(m[1] ?? "")) bad.push(`${f}:${m[1]}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe("position", () => {
  it("parses 7 digits BBBRRTT", () => {
    expect(parsePosition("0200688")).toEqual({
      raw: "0200688",
      scheme: "iso9711",
      bay: 20,
      row: 6,
      tier: 88,
      iso9711: "0200688",
      deck: "deck",
      padded: false,
    });
  });
  it("pads 6 digits BBRRTT to 7", () => {
    const p = parsePosition("020688");
    expect(p).toMatchObject({ iso9711: "0020688", bay: 2, row: 6, tier: 88, padded: true });
    expect(p.raw).toBe("020688");
  });
  it("centre line row 00 and hold tiers", () => {
    expect(parsePosition("0010002")).toMatchObject({ row: 0, tier: 2, deck: "hold" });
  });
  it("classifies deck from the tier, 72–80 stays unknown", () => {
    expect([2, 70, 72, 80, 82, 98].map(deckOfTier)).toEqual([
      "hold",
      "hold",
      "unknown",
      "unknown",
      "deck",
      "deck",
    ]);
  });
  it("keeps RoRo 9-digit STOLOC positions apart", () => {
    expect(parsePosition("030100282", { list: "STOLOC", agency: "87" })).toMatchObject({
      scheme: "stoloc",
      deckNumber: 3,
      bay: 10,
      row: 2,
      tier: 82,
      deck: "unknown",
    });
    expect(parsePosition("030100282", { list: "STOLOC" }).iso9711).toBeUndefined();
  });
  it("never throws and gives scheme unknown for junk", () => {
    for (const raw of ["", "ABC", "12345", "12345678", "0200 88", "99999999999"]) {
      expect(parsePosition(raw)).toMatchObject({ scheme: "unknown", deck: "unknown", raw });
    }
  });
});

describe("sizetype", () => {
  it("decodes common codes", () => {
    expect(decodeSizeType("22G1")).toMatchObject({
      lengthFt: 20,
      heightCode: "2",
      heightFt: 8.5,
      typeGroup: "G",
      typeGroupName: "general",
      typeDetail: "1",
      partial: false,
    });
    expect(decodeSizeType("45R1")).toMatchObject({
      lengthFt: 40,
      heightFt: 9.5,
      typeGroupName: "reefer",
    });
    expect(decodeSizeType("L5G1")).toMatchObject({ lengthFt: 45, heightFt: 9.5 });
    expect(decodeSizeType("42P1")?.typeGroupName).toBe("platform");
    expect(decodeSizeType("22T6")?.typeGroupName).toBe("tank");
    expect(decodeSizeType("42U1")?.typeGroupName).toBe("open-top");
  });
  it("marks %% placeholders as partial", () => {
    const d = decodeSizeType("22%%");
    expect(d).toMatchObject({ partial: true, lengthFt: 20 });
    expect(d?.typeGroup).toBeUndefined();
    expect(decodeSizeType("L5%%")?.partial).toBe(true);
  });
  it("does not guess unknown length or type letters", () => {
    expect(decodeSizeType("Q2Z1")).toMatchObject({ lengthCode: "Q", typeGroup: "Z" });
    expect(decodeSizeType("Q2Z1")?.lengthFt).toBeUndefined();
    expect(decodeSizeType("Q2Z1")?.typeGroupName).toBeUndefined();
  });
  it("rejects malformed codes", () => {
    for (const c of ["", "22G", "22G11", "2%G1", "22g1"]) expect(decodeSizeType(c)).toBeUndefined();
  });
});

describe("dates", () => {
  it("builds ISO values for 4-digit-year formats", () => {
    expect(parseDateValue("20261208", "102").date.iso).toBe("2026-12-08");
    expect(parseDateValue("202612080930", "203").date.iso).toBe("2026-12-08T09:30");
    expect(parseDateValue("201606211600UTC", "303").date.iso).toBe("2016-06-21T16:00Z");
    expect(parseDateValue("201605220830CEST", "303").date.iso).toBe("2016-05-22T08:30");
    expect(parseDateValue("201605220830+0200", "205").date.iso).toBe("2016-05-22T08:30+02:00");
  });
  it("never guesses a century for 2-digit years", () => {
    for (const [v, f] of [
      ["261208", "101"],
      ["2612080930", "201"],
      ["2612080930UTC", "301"],
    ] as const) {
      const p = parseDateValue(v, f);
      expect(p.twoDigitYear).toBe(true);
      expect(p.date.iso).toBeUndefined();
    }
  });
  it("rejects impossible values", () => {
    expect(parseDateValue("202613080930", "203").date.iso).toBeUndefined();
    expect(parseDateValue("202612082560", "203").date.iso).toBeUndefined();
  });
  it("UNB date: 6 digits raw, 8 digits ISO", () => {
    expect(parseInterchangeDate("261208", "0930")?.date.iso).toBeUndefined();
    expect(parseInterchangeDate("20261208", "0930")).toMatchObject({
      eightDigit: true,
      date: { iso: "2026-12-08T09:30" },
    });
  });
});
