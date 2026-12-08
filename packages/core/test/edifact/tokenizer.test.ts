/// <reference types="node" />
import { describe, expect, it } from "vitest";
import { iterSegments, tokenize } from "../../src/index.js";

const ids = (r: ReturnType<typeof tokenize>) => r.diagnostics.map((d) => d.ruleId);
const enc = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));

describe("segments and elements", () => {
  it("splits tag, elements and components with spans", () => {
    const r = tokenize("UNB+UNOA:2+A+B'\nUNZ+0+X'");
    expect(r.segments[0]).toMatchObject({
      tag: "UNB",
      elements: [["UNOA", "2"], ["A"], ["B"]],
      span: { segmentIndex: 0, line: 1, column: 1, offset: 0, length: 14 },
    });
    expect(r.segments[1]?.span).toMatchObject({ segmentIndex: 1, line: 2, column: 1, offset: 16 });
  });

  it("keeps empty elements and a tag-only segment", () => {
    const r = tokenize("UNS'XXX+a++:b+'");
    expect(r.segments[0]?.elements).toEqual([]);
    expect(r.segments[1]?.elements).toEqual([["a"], [""], ["", "b"], [""]]);
  });

  it("handles the release character", () => {
    const r = tokenize("FTX+AAA+a?+b?:c?'d??e'");
    expect(r.segments[0]?.elements).toEqual([["AAA"], ["a+b:c'd?e"]]);
    expect(r.segments).toHaveLength(1);
  });

  it("does not treat an escaped terminator as the end", () => {
    expect(tokenize("FTX+a?'b'").segments).toHaveLength(1);
  });
});

describe("UNA", () => {
  it("applies custom separators", () => {
    const r = tokenize("UNA>*,! ;FTX*a>b!*c;LOC*x;");
    expect(r.una).toBe(true);
    expect(r.separators).toMatchObject({
      component: ">",
      data: "*",
      decimal: ",",
      release: "!",
      terminator: ";",
    });
    expect(r.segments.map((s) => s.elements)).toEqual([[["a", "b*c"]], [["x"]]]);
    expect(r.diagnostics).toEqual([]);
  });

  it("uses defaults without UNA", () => {
    const r = tokenize("LOC+a'");
    expect(r.una).toBe(false);
    expect(r.separators.data).toBe("+");
  });

  it("falls back to defaults on invalid or truncated UNA", () => {
    expect(ids(tokenize("UNA:+.?'LOC+a'"))).toContain("BPL-SYN-001");
    expect(ids(tokenize("UNAAB.?  'LOC+a'"))).toContain("BPL-SYN-001");
    expect(ids(tokenize("UNA"))).toContain("BPL-SYN-001");
  });

  it("accepts the standard UNA", () => {
    const r = tokenize("UNA:+.? 'LOC+a'");
    expect(r.una).toBe(true);
    expect(r.diagnostics).toEqual([]);
  });
});

describe("tolerance", () => {
  it.each(["\n", "\r\n", "\r", " \n\t"])("accepts %j between segments", (nl) => {
    const r = tokenize(`UNB+UNOA:2+A+B${"'"}${nl}UNZ+0+X'${nl}`);
    expect(r.segments.map((s) => s.tag)).toEqual(["UNB", "UNZ"]);
    expect(
      r.diagnostics.filter((d) => d.severity === "error" && d.ruleId === "BPL-SYN-001"),
    ).toEqual([]);
  });

  it("counts CRLF lines once", () => {
    const r = tokenize("AAA+1'\r\nBBB+2'\r\nCCC+3'");
    expect(r.segments.map((s) => s.span.line)).toEqual([1, 2, 3]);
  });

  it("joins wrapped lines inside a segment", () => {
    const r = tokenize("LOC+147+AB\r\nCD'");
    expect(r.segments[0]?.elements[1]).toEqual(["ABCD"]);
  });

  it("strips a BOM (string and bytes)", () => {
    expect(tokenize("﻿LOC+a'").segments[0]?.span.offset).toBe(0);
    const b = tokenize(Uint8Array.from([0xef, 0xbb, 0xbf, ...enc("UNA:+.? 'LOC+a'")]));
    expect(b.una).toBe(true);
    expect(b.segments[0]?.tag).toBe("LOC");
  });

  it("warns on a missing final terminator and trims trailing whitespace", () => {
    const r = tokenize("LOC+a'\nLOC+b  \n");
    expect(r.segments[1]?.elements).toEqual([["b"]]);
    const d = r.diagnostics.find((x) => x.message.includes("terminator"));
    expect(d?.severity).toBe("warning");
  });

  it("ignores trailing whitespace after the last terminator", () => {
    const r = tokenize("LOC+a'  \r\n\r\n");
    expect(r.segments).toHaveLength(1);
    expect(r.diagnostics).toEqual([]);
  });

  it("returns nothing and does not throw for empty input", () => {
    expect(tokenize("").segments).toEqual([]);
    expect(tokenize(new Uint8Array()).segments).toEqual([]);
  });

  it("flags an invalid tag but keeps the segment", () => {
    const r = tokenize("garbage+1'");
    expect(r.segments).toHaveLength(1);
    expect(ids(r)).toContain("BPL-SYN-001");
  });
});

describe("charset", () => {
  it("decodes UNOC bytes as latin1", () => {
    const r = tokenize(enc("UNB+UNOC:3+A+B'FTX+AAA+caf\xe9'"));
    expect(r.charset).toBe("latin1");
    expect(r.segments[1]?.elements[1]).toEqual(["café"]);
  });

  it("decodes UNOY bytes as utf-8", () => {
    const bytes = new TextEncoder().encode("UNB+UNOY:3+A+B+x+X'FTX+AAA+café €'UNZ+0+X'");
    const r = tokenize(bytes);
    expect(r.charset).toBe("utf-8");
    expect(r.segments[1]?.elements[1]).toEqual(["café €"]);
    expect(r.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
  });

  it("reports invalid UTF-8 under UNOY", () => {
    const r = tokenize(enc("UNB+UNOY:3+A+B'FTX+AAA+\xff'"));
    expect(r.diagnostics.some((d) => d.severity === "error" && d.message.includes("UTF-8"))).toBe(
      true,
    );
  });

  it("falls back to latin1 with a diagnostic for unknown or missing syntax id", () => {
    for (const s of ["UNB+UNOD:3+A+B'", "LOC+a'"]) {
      const r = tokenize(enc(s));
      expect(r.charset).toBe("latin1");
      expect(r.diagnostics[0]?.severity).toBe("warning");
    }
  });

  it("flags non-latin1 characters in a string declared UNOC", () => {
    expect(tokenize("UNB+UNOC:3+A+B'FTX+a€'").diagnostics.some((d) => d.severity === "error")).toBe(
      true,
    );
  });
});

describe("envelope", () => {
  const msg = (unt = "UNT+2+M1", unz = "UNZ+1+I1") =>
    `UNB+UNOA:2+A+B+261208:0930+I1'UNH+M1+BAPLIE:D:95B:UN:SMDG22'${unt}'${unz}'`;
  const syn = (s: string) => ids(tokenize(s)).filter((i) => i !== "BPL-SYN-001");

  it("accepts a consistent interchange", () => {
    expect(tokenize(msg()).diagnostics).toEqual([]);
  });

  it("SYN-002 on UNT count", () => expect(syn(msg("UNT+9+M1"))).toEqual(["BPL-SYN-002"]));
  it("SYN-004 on UNH/UNT ref", () => expect(syn(msg("UNT+2+M2"))).toEqual(["BPL-SYN-004"]));
  it("SYN-003 on UNZ count", () =>
    expect(syn(msg(undefined, "UNZ+2+I1"))).toEqual(["BPL-SYN-003"]));
  it("SYN-003 on UNZ ref", () => expect(syn(msg(undefined, "UNZ+1+I9"))).toEqual(["BPL-SYN-003"]));
  it("flags missing UNT, UNZ", () => {
    expect(syn("UNB+UNOA:2+A+B+x+I1'UNH+M1+B'")).toEqual(["BPL-SYN-004", "BPL-SYN-003"]);
  });

  it("checks UNG/UNE", () => {
    const g = (une: string, unz = "UNZ+1+I1") =>
      `UNB+UNOA:2+A+B+x+I1'UNG+BAPLIE+A+B+x+G1'UNH+M1+B'UNT+2+M1'${une}'${unz}'`;
    expect(tokenize(g("UNE+1+G1")).diagnostics).toEqual([]);
    expect(syn(g("UNE+2+G1"))).toEqual(["BPL-SYN-003"]);
    expect(syn(g("UNE+1+G2"))).toEqual(["BPL-SYN-003"]);
    expect(syn(g("UNE+1+G1", "UNZ+5+I1"))).toEqual(["BPL-SYN-003"]);
  });
});

describe("bounds", () => {
  it("skips a segment longer than maxSegmentLength", () => {
    const r = tokenize(`AAA+${"x".repeat(100)}'BBB+1'`, { maxSegmentLength: 50 });
    expect(r.segments.map((s) => s.tag)).toEqual(["BBB"]);
    expect(r.diagnostics.some((d) => d.severity === "error")).toBe(true);
  });

  it("stops at maxSegments and skips end-of-input checks", () => {
    const r = tokenize("UNB+UNOA:2+A+B+x+I1'AAA'BBB'CCC'", { maxSegments: 2 });
    expect(r.segments).toHaveLength(2);
    expect(r.truncated).toBe(true);
    expect(ids(r)).toEqual(["BPL-SYN-001"]);
  });

  it("caps diagnostics", () => {
    const r = tokenize("x+1'".repeat(100), { maxDiagnostics: 5 });
    expect(r.diagnostics).toHaveLength(6);
    expect(r.diagnostics[5]?.severity).toBe("info");
  });
});

describe("streaming", () => {
  it("yields lazily and exposes diagnostics", () => {
    const stream = iterSegments("UNA>*,! ;AAA*1;BBB*2");
    expect(stream.separators.data).toBe("*");
    const tags: string[] = [];
    for (const s of stream) tags.push(s.tag);
    expect(tags).toEqual(["AAA", "BBB"]);
    expect(stream.diagnostics.map((d) => d.severity)).toEqual(["warning"]);
  });

  it("can be iterated only once", () => {
    const s = iterSegments("AAA'");
    [...s];
    expect(() => [...s]).toThrow(TypeError);
  });
});
