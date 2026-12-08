import type { Segment } from "../edifact/types.js";
import type { Diagnostic, SourceSpan } from "./model.js";

/** Known non-reference variants the parser accepts (ADR 0002 §3, ADR 0003 §7). */
export const VARIANTS = {
  "unb-date-8": {
    desc: "UNB S004 date with 8 digits (CCYYMMDD) instead of YYMMDD",
    q: "Q-UNB-1",
  },
  "dtm-2digit-year": {
    desc: "DTM format 101/201/301 with a 2-digit year: no century assumed, no ISO value",
    q: "Q-V2-DTM-1",
  },
  "loc147-no-agency": {
    desc: "LOC+147 position without code list (9711) or agency (5)",
    q: "Q-LOC-1",
  },
  "pos-6digit": {
    desc: "6-digit BBRRTT position padded to BBBRRTT",
    q: "README §8.1",
  },
  "blocking-stowloc": {
    desc: "FTX+AGW with code list STOWLOC instead of BLOCKING; code kept untranslated",
    q: "Q-BLK-1",
  },
  "tsr-list": {
    desc: "TSR priority C537 not written as PRI:ZZZ (e.g. 1::306)",
    q: "Q-TSR-1",
  },
  "mea-vcg": { desc: "MEA 6313 VCG instead of BRJ (vertical centre of gravity)", q: "Q-MEA-1" },
  "mea-co2-zc2": { desc: "MEA 6313 ZC2 instead of BRL (carbon dioxide)", q: "Q-MEA-2" },
  "tdt-c222-short": {
    desc: "TDT vessel identification one '+' short (C222 in element 7)",
    q: "Q-TDT-1",
  },
  "tdt-c222-no-list": {
    desc: "TDT vessel id without IMO/CALLSIGN qualifier, kind taken from the agency",
    q: "Q-TDT-1",
  },
  "bgm-stage-4343": { desc: "BGM stage code in element 4 (4343) instead of 1373", q: "Q-BGM-2" },
  "bgm-c002-layout": {
    desc: "BGM C002 scope detail in the 3rd component instead of the 4th",
    q: "Q-BGM-2",
  },
  "bgm-stage-code": {
    desc: "BGM stage code other than 29/38 (e.g. X38, 39): stage left unknown",
    q: "Q-BGM-1",
  },
  "eqd-status-8249": { desc: "EQD 8249 equipment status filled (marked X)", q: "Q-EQD-1" },
  "eqd-id-no-list": {
    desc: "EQD equipment id without code list; id kind inferred from its shape",
    q: "Q-EQD-1",
  },
  "rff-sq-plus": { desc: "RFF+SQ with the sequence in a separate element", q: "Q-RFF-1" },
  "nad-ca-sg7": { desc: "NAD+CA in an equipment group (only CF and GF defined)", q: "Q-NAD-1" },
  "dgs-amendment-8078": { desc: "DGS IMDG amendment in 8078 instead of 8092", q: "Q-DGS-1" },
  "dgs-flashpoint": { desc: "DGS flashpoint not n3 (decimal or negative)", q: "Q-DGS-1" },
  "att-layout": { desc: "ATT PSN/TNM/BNR value not in the C956 position of §4.4", q: "Q-ATT-1" },
  "loc-sg8-list": { desc: "Equipment LOC with C517 list/agency (marked X)", q: "Q-LOC-3" },
  "v2-rng-5": {
    desc: "RNG+5 (temperature range, as in v3) instead of RNG+4 (quantity range)",
    q: "Q-V2-TMP-1",
  },
  "v2-loc11-ambiguous": {
    desc: "LOC+11 sent with LOC+13/LOC+83: the discharge port may be the first or the final POD; kept as sent",
    q: "Q-V2-LOC-1",
  },
  "v2-loc147-no-agency": {
    desc: "LOC+147 position without code list agency (3055: 5, 87 or ZZZ)",
    q: "Q-V2-LOC-3",
  },
  "v2-header-rff": { desc: "Header RFF (marked X in chapter 4)", q: "Q-V2-STR-2" },
  "v2-header-nad": { desc: "Header NAD (marked X in chapter 4)", q: "Q-V2-STR-2" },
  "v2-grp1-ftx": { desc: "FTX in the voyage group (marked X in chapter 4)", q: "Q-V2-STR-2" },
  "v2-rff-missing": {
    desc: "grp2 without the mandatory RFF (the dummy RFF+BM:1 is normally sent)",
    q: "Q-V2-STR-4",
  },
  "v2-nad-cf": {
    desc: "NAD+CF (container operator) in an equipment group that only defines CA",
    q: "Q-V2-NAD-1",
  },
} as const satisfies Record<string, { desc: string; q: string }>;

export type VariantId = keyof typeof VARIANTS;

interface Seen {
  first: Segment;
  count: number;
}

/** One info diagnostic per variant: first occurrence plus a count (ADR 0003 §7). */
export class VariantTracker {
  private readonly seen = new Map<VariantId, Seen>();

  note(id: VariantId, s: Segment): void {
    const e = this.seen.get(id);
    if (e) e.count++;
    else this.seen.set(id, { first: s, count: 1 });
  }

  diagnostics(source: (s: Segment) => SourceSpan): Diagnostic[] {
    return [...this.seen].map(([id, { first, count }]) => {
      const v = VARIANTS[id];
      return {
        ruleId: "BPL-SYN-009",
        severity: "info" as const,
        message: `Known variant accepted: ${v.desc}${count > 1 ? ` (${count} occurrences)` : ""}`,
        migRef: v.q,
        location: { source: source(first) },
      };
    });
  }
}
