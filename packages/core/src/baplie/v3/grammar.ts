import type { Segment } from "../../edifact/types.js";
import { group, seg } from "../grammar/engine.js";

const loc = (q: (code: string) => boolean) => (s: Segment) => q(s.elements[0]?.[0] ?? "");

/**
 * BAPLIE 3.1.1 message structure: docs/mig/baplie-3.1.md §2, from MIG §4.4 (pos numbers) and the
 * tree on pp. 15–18. Usage is the MIG usage (R = required, D = dependent, O = optional);
 * `D` is a business condition and is never checked by the engine. UNB/UNZ are outside.
 */
export const V3_GRAMMAR = group(
  "message",
  "M",
  1,
  "",
  seg("UNH", "M", 1, "00010"),
  seg("BGM", "M", 1, "00020"),
  seg("DTM", "R", 9, "00030"),
  group("SG1", "O", 9, "00040", seg("RFF", "M", 1, "00050"), seg("DTM", "O", 9, "00060")),
  group(
    "SG2",
    "O",
    9,
    "00070",
    seg("NAD", "M", 1, "00080"),
    group("SG3", "O", 9, "00090", seg("CTA", "M", 1, "00100"), seg("COM", "O", 9, "00110")),
  ),
  group(
    "SG4",
    "M",
    9,
    "00120",
    seg("TDT", "M", 1, "00130"),
    seg("RFF", "R", 1, "00140"),
    seg("FTX", "O", 1, "00150"),
    group("SG5", "R", 9, "00160", seg("LOC", "M", 1, "00170"), seg("DTM", "R", 9, "00180")),
  ),
  seg("UNS", "M", 1, "00190"),
  group(
    "SG6",
    "R",
    99999,
    "00200",
    seg(
      "LOC",
      "M",
      1,
      "00210",
      loc((c) => c === "147"),
    ),
    seg("FTX", "D", 9, "00220"),
    seg("RFF", "D", 9, "00230"),
    group(
      "SG7",
      "D",
      9,
      "00240",
      seg("EQD", "M", 1, "00250"),
      seg("NAD", "D", 9, "00260"),
      seg("MEA", "R", 9, "00270"),
      seg("HAN", "O", 99, "00280"),
      seg("DIM", "O", 9, "00290"),
      seg("RFF", "D", 9, "00300"),
      seg("GDS", "O", 99, "00310"),
      seg("FTX", "O", 9, "00320"),
      group(
        "SG8",
        "O",
        9,
        "00330",
        seg(
          "LOC",
          "M",
          1,
          "00340",
          loc((c) => c !== "147"),
        ),
        seg("TSR", "O", 1, "00350"),
        seg("TDT", "O", 1, "00360"),
      ),
      group(
        "SG9",
        "O",
        9,
        "00370",
        seg("TMP", "M", 1, "00380"),
        seg("RNG", "O", 1, "00390"),
        seg("DTM", "D", 1, "00400"),
      ),
      group("SG10", "O", 9, "00410", seg("EQA", "M", 1, "00420"), seg("NAD", "O", 1, "00430")),
      group(
        "SG11",
        "O",
        999,
        "00440",
        seg("DGS", "M", 1, "00450"),
        seg("ATT", "O", 9, "00460"),
        seg("MEA", "O", 9, "00470"),
        seg("FTX", "O", 9, "00480"),
        group("SG12", "O", 9, "00490", seg("CTA", "M", 1, "00500"), seg("COM", "R", 9, "00510")),
      ),
    ),
    seg("CNT", "M", 1, "00520"),
  ),
  seg("UNT", "M", 1, "00530"),
);
