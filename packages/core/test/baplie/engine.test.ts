import { describe, expect, it } from "vitest";
import { detectFromSegments, detectFromUnh } from "../../src/baplie/detect.js";
import { GrammarEngine, type GrammarIssue, group, seg } from "../../src/baplie/grammar/engine.js";
import { tokenize } from "../../src/edifact/index.js";

const grammar = group(
  "root",
  "M",
  1,
  "",
  seg("UNH", "M", 1, "p1"),
  group(
    "G1",
    "O",
    9,
    "p2",
    seg("AAA", "M", 1, "p3"),
    seg("BBB", "R", 1, "p4"),
    seg("CCC", "O", 9, "p5"),
  ),
  group(
    "G2",
    "O",
    9,
    "p6",
    seg("DDD", "M", 1, "p7", (s) => s.elements[0]?.[0] === "X"),
  ),
  seg("UNT", "M", 1, "p8"),
);

function run(text: string) {
  const log: string[] = [];
  const issues: GrammarIssue[] = [];
  const e = new GrammarEngine(
    grammar,
    {
      open: (g) => log.push(`open ${g.name}`),
      segment: (_r, s) => log.push(`seg ${s.tag}`),
      close: (g) => log.push(`close ${g.name}`),
      unmapped: (s, why) => log.push(`unmapped ${s.tag} ${why}`),
    },
    (i) => issues.push(i),
  );
  for (const s of tokenize(text).segments) e.push(s);
  e.finish();
  return { log, issues: issues.map((i) => `${i.ruleId} ${i.pos ?? ""}`.trim()) };
}

describe("grammar engine", () => {
  it("opens a group on its trigger, repeats segments, closes on the next group", () => {
    const r = run("UNH+1'AAA+1'BBB'CCC'CCC'DDD+X'UNT+1'");
    expect(r.log).toEqual([
      "seg UNH",
      "open G1",
      "seg AAA",
      "seg BBB",
      "seg CCC",
      "seg CCC",
      "close G1",
      "open G2",
      "seg DDD",
      "close G2",
      "seg UNT",
      "close root",
    ]);
    expect(r.issues).toEqual([]);
  });
  it("a repeated trigger starts a new group instance, not a repeat of the trigger", () => {
    const r = run("UNH+1'AAA'BBB'AAA'BBB'UNT+1'");
    expect(r.log.filter((l) => l.startsWith("open"))).toEqual(["open G1", "open G1"]);
    expect(r.issues).toEqual([]);
  });
  it("reports a missing required segment when the group closes (BPL-SYN-005)", () => {
    expect(run("UNH+1'AAA'UNT+1'").issues).toEqual(["BPL-SYN-005 p4"]);
  });
  it("reports a missing mandatory segment at the end of the message", () => {
    expect(run("UNH+1'AAA'BBB'").issues).toEqual(["BPL-SYN-005 p8"]);
  });
  it("reports repetition above the maximum (BPL-SYN-006) but still maps it", () => {
    const r = run("UNH+1'AAA'BBB'BBB'UNT+1'");
    expect(r.issues).toEqual(["BPL-SYN-006 p4"]);
    expect(r.log.filter((l) => l === "seg BBB")).toHaveLength(2);
  });
  it("a segment out of order is unmapped and leaves the open groups alone", () => {
    const r = run("UNH+1'AAA'BBB'UNH+2'CCC'UNT+1'");
    expect(r.log).toContain("unmapped UNH out-of-order");
    expect(r.log.filter((l) => l === "close G1")).toHaveLength(1);
    expect(r.log.indexOf("seg CCC")).toBeGreaterThan(r.log.indexOf("unmapped UNH out-of-order"));
  });
  it("a trigger condition (`when`) decides which instance a segment may open", () => {
    expect(run("UNH+1'DDD+Y'UNT+1'").log).toContain("unmapped DDD out-of-order");
  });
  it("an unknown segment is reported as such", () => {
    expect(run("UNH+1'ZZZ'UNT+1'").log).toContain("unmapped ZZZ unknown-segment");
  });
});

describe("detect", () => {
  const unh = (id: string) => {
    const s = tokenize(`UNH+1+${id}'`).segments[0];
    if (!s) throw new Error("no segment");
    return s;
  };
  it("reads UNH S009", () => {
    expect(detectFromUnh(unh("BAPLIE:D:13B:UN:SMDG31"))).toMatchObject({
      family: "v3",
      version: "3.1",
      certain: true,
    });
    expect(detectFromUnh(unh("BAPLIE:D:95B:UN:SMDG22"))).toMatchObject({
      family: "v2",
      version: "2.2",
      certain: true,
    });
    expect(detectFromUnh(unh("BAPLIE:D:13B:UN"))).toMatchObject({
      family: "v3",
      version: "unknown",
      certain: true,
    });
    expect(detectFromUnh(unh("BAPLIE:D:95B:UN"))).toMatchObject({
      family: "v2",
      version: "unknown",
    });
    expect(detectFromUnh(unh("MOVINS:D:13B:UN:SMDG31"))).toMatchObject({
      family: "unknown",
      certain: false,
    });
    expect(detectFromUnh(unh("BAPLIE:D:21B:UN"))).toMatchObject({ certain: false });
  });
  it("guesses from structure: UNS/CNT or EQD first → v3, MEA first → v2, else v2", () => {
    const g = (t: string) => detectFromSegments(tokenize(t).segments).family;
    expect(g("UNH+1'UNS+D'")).toBe("v3");
    expect(g("LOC+147+1'EQD+CN+X'")).toBe("v3");
    expect(g("LOC+147+1'MEA+WT++KGM:1'EQD+CN+X'")).toBe("v2");
    expect(g("LOC+147+1'LOC+9+DEHAM'")).toBe("v2");
    expect(g("UNH+1'")).toBe("v2");
  });
});
