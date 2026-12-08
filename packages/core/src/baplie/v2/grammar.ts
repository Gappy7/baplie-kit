import type { Segment } from "../../edifact/types.js";
import { group, seg } from "../grammar/engine.js";

const loc = (q: (code: string) => boolean) => (s: Segment) => q(s.elements[0]?.[0] ?? "");

/**
 * BAPLIE 2.2.1 message structure: docs/mig/baplie-2.2.1.md §2, from the chapter 4 segment pages
 * (usage, repetition) and the chapter 7 diagram. `pos` is the manual's printed page. There is no
 * `UNS` and no `CNT`. `LOC` is told apart by its qualifier: 147 opens a stowage cell (grp2), any
 * other `LOC` is a port, in grp1 (5/61) or inside the cell (9, 11, 13, …).
 *
 * Header `RFF`, header `NAD` and grp1 `FTX` are X in chapter 4 but present in the chapter 7
 * diagram and in public samples (Q-V2-STR-2): they are listed as optional and mapped with a
 * BPL-SYN-009. Header `DTM` is M1 in chapter 4; grp1 `DTM` is M99 (at least one).
 */
export const V2_GRAMMAR = group(
  "message",
  "M",
  1,
  "",
  seg("UNH", "M", 1, "2"),
  seg("BGM", "M", 1, "3"),
  seg("DTM", "M", 1, "4"),
  seg("RFF", "O", 1, "5"),
  seg("NAD", "O", 9, "6"),
  group(
    "grp1",
    "M",
    1,
    "7",
    seg("TDT", "M", 1, "7"),
    seg(
      "LOC",
      "M",
      9,
      "9",
      loc((c) => c !== "147"),
    ),
    seg("DTM", "M", 99, "10"),
    seg("RFF", "C", 1, "11"),
    seg("FTX", "O", 1, "12"),
  ),
  group(
    "grp2",
    "C",
    99999,
    "13",
    seg(
      "LOC",
      "M",
      1,
      "13",
      loc((c) => c === "147"),
    ),
    seg("GID", "C", 1, "14"),
    seg("GDS", "C", 9, "15"),
    seg("FTX", "C", 9, "16"),
    seg("MEA", "M", 9, "18"),
    seg("DIM", "C", 9, "19"),
    seg("TMP", "C", 1, "20"),
    seg("RNG", "C", 1, "21"),
    seg(
      "LOC",
      "C",
      9,
      "22",
      loc((c) => c !== "147"),
    ),
    // M9 in chapter 4, but public samples omit it: tolerated, one BPL-SYN-009 (Q-V2-STR-4).
    seg("RFF", "C", 9, "24"),
    group(
      "grp3",
      "C",
      9,
      "25",
      seg("EQD", "M", 1, "25"),
      seg("EQA", "C", 9, "27"),
      seg("NAD", "C", 1, "28"),
    ),
    group("grp4", "C", 999, "29", seg("DGS", "M", 1, "29"), seg("FTX", "C", 1, "31")),
  ),
  seg("UNT", "M", 1, "32"),
);
