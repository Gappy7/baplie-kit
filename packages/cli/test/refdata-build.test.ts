import { describe, expect, it } from "vitest";
import {
  buildImdg,
  buildLiners,
  buildTerminals,
  buildUnlocode,
  parseCoordinates,
} from "../src/refdata/build.ts";
import { parseCsv } from "../src/refdata/csv.ts";
import { readZip } from "../src/refdata/zip.ts";
import {
  IMDG_CSV,
  LINERS_ROWS,
  makeXlsx,
  makeZip,
  TERMINALS_CSV,
  UNLOCODE_CSV,
} from "./refdata-helpers.ts";

describe("parseCsv", () => {
  it("handles quotes, doubled quotes, embedded newlines, CRLF and a BOM", () => {
    expect(parseCsv('﻿a,"b,""c""",d\r\n"x\ny",,\n')).toEqual([
      ["a", 'b,"c"', "d"],
      ["x\ny", "", ""],
    ]);
  });
});

describe("readZip", () => {
  it("reads deflated entries and rejects non-zip input", () => {
    const z = readZip(makeZip({ "a/b.txt": "hello", "c.txt": "x".repeat(5000) }));
    expect(Buffer.from(z.get("a/b.txt") as Uint8Array).toString()).toBe("hello");
    expect(z.get("c.txt")?.length).toBe(5000);
    expect(() => readZip(new Uint8Array(40))).toThrow(/not a ZIP/);
  });
});

describe("parseCoordinates", () => {
  it("converts degrees and minutes to signed decimal degrees", () => {
    expect(parseCoordinates("4930N 00006E")).toEqual([49.5, 0.1]);
    expect(parseCoordinates("4042N 07400W")).toEqual([40.7, -74]);
    expect(parseCoordinates("3351S 15112E")).toEqual([-33.85, 151.2]);
    expect(parseCoordinates("")).toBeUndefined();
  });
});

describe("buildUnlocode", () => {
  const zip = makeZip({
    "release/csv/UNLOCODE CodeListPart1.csv": UNLOCODE_CSV,
    "release/x.mdb": "",
  });
  it("keeps code, name, country, functions and coordinates; skips headings and removals", () => {
    const b = buildUnlocode(zip);
    expect(b.data).toEqual([
      ["FRLEH", "Le Havre", "FR", "12345---", 49.5, 0.1],
      ["FROLD", "Gone", "FR", "--3-----"],
      ["USNYC", "New York, NY", "US", "12345---", 40.7, -74],
    ]);
    expect(b).toMatchObject({ count: 3, version: "2025-01" });
  });
  it("fails clearly on a zip without the CSV parts", () => {
    expect(() => buildUnlocode(makeZip({ "x.txt": "" }))).toThrow(/CodeListPart/);
  });
});

describe("buildTerminals", () => {
  it("keys terminals by UN/LOCODE, also under the alternative one", () => {
    const b = buildTerminals(TERMINALS_CSV);
    expect(b.data).toEqual({
      FRLEH: { TNMSC: "TERMINAL NORD", TPO: "TERMINAL DE NORMANDIE" },
      USEWR: { APM: "APM TERMINALS" },
      USNYC: { APM: "APM TERMINALS" },
    });
    expect(b).toMatchObject({ count: 4, version: "2022-05-04" });
  });
  it("names a missing column", () => {
    expect(() => buildTerminals("a,b\n1,2")).toThrow(/missing column "UNLOCODE"/);
  });
});

describe("buildLiners", () => {
  it("reads codes and names below the header row and the version above it", () => {
    const b = buildLiners(makeXlsx(LINERS_ROWS));
    expect(b.data).toEqual({ CMA: "CMA CGM", MSC: "Mediterranean Shipping &" });
    expect(b).toMatchObject({ count: 2, version: "v20261028" });
  });
});

describe("buildImdg", () => {
  it("maps divisions to codes", () => {
    expect(buildImdg(IMDG_CSV)).toMatchObject({
      count: 2,
      data: [
        { code: "1.1", name: "Explosives", description: "Mass explosion hazard" },
        { code: "2.1", name: "Gases", description: "Flamable Gas" },
      ],
    });
  });
});
