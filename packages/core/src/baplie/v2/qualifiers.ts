/**
 * Qualifier tables for BAPLIE 2.2.1 (docs/mig/baplie-2.2.1.md). A code that is not listed here is
 * never guessed: the segment goes to `extensions.unmapped`. `ref` = manual page (`p. n`, ch. 4)
 * or section.
 */
import type { Q } from "../v3/qualifiers.js";

const q = <T extends string>(to: T, ref: string): Q<T> => ({ to, ref });

/** DTM 2005 in the port group grp1 (p. 10) → `voyage.dates` key. */
export const DTM_PORT: Record<string, Q<"eta" | "etd" | "atd" | "ata">> = {
  "132": q("eta", "p. 10"),
  "133": q("etd", "p. 10"),
  "136": q("atd", "p. 10"),
  "178": q("ata", "p. 10"),
};

/** LOC 3227 in grp1 (p. 9). */
export const LOC_PORT: Record<string, Q<"portOfDeparture" | "nextPortOfCall">> = {
  "5": q("portOfDeparture", "p. 9"),
  "61": q("nextPortOfCall", "p. 9"),
};

/** RFF 1153 in the header (marked X, Q-V2-STR-2): only the qualifier seen in public samples. */
export const RFF_HEADER = new Set(["AGO"]);
/** NAD 3035 in the header (marked X, Q-V2-STR-2): only the qualifier seen in public samples. */
export const NAD_HEADER = new Set(["CA"]);

/** LOC 3227 in the cell (p. 22). 13 and 152 have no canonical field and keep their qualifier. */
export const LOC_CARGO: Record<
  string,
  Q<"loading" | "discharge" | "finalDestination" | "other">
> = {
  "9": q("loading", "p. 22"),
  "11": q("discharge", "p. 22, Q-V2-LOC-1"),
  "83": q("finalDestination", "p. 22 (place of delivery)"),
  "13": q("other", "p. 22 (transshipment)"),
  "64": q("other", "p. 22"),
  "68": q("other", "p. 22"),
  "70": q("other", "p. 22"),
  "76": q("other", "p. 22"),
  "97": q("other", "p. 22"),
  "152": q("other", "p. 22 (next port of discharge)"),
};

/** TDT C222.1131 (p. 8). `ZZZ` may be an IMO number or anything else (Q-V2-TDT-1): not mapped. */
export const TDT_1131: Record<string, Q<"imo" | "callSign">> = {
  "146": q("imo", "p. 8"),
  "103": q("callSign", "p. 8"),
};

/** MEA 6311 (p. 18); the VGM-in-6311 form is the v2 reference (Q-V2-MEA-1). */
export const MEA_6311: Record<string, Q<"gross" | "vgm">> = {
  WT: q("gross", "p. 18"),
  VGM: q("vgm", "p. 18, §5.2 (Q-V2-MEA-1)"),
};

/** DIM 6145 → OOG side and the component of C211 that carries its value (p. 19). */
export const DIM_OOG: Record<
  string,
  Q<"front" | "back" | "right" | "left" | "height"> & { at: 1 | 2 | 3 }
> = {
  "5": { ...q("front", "p. 19"), at: 1 },
  "6": { ...q("back", "p. 19"), at: 1 },
  "7": { ...q("right", "p. 19"), at: 2 },
  "8": { ...q("left", "p. 19"), at: 2 },
  "9": { ...q("height", "p. 19, Q-V2-DIM-1"), at: 3 },
};
/** DIM 6145 kept uninterpreted in `extensions.dimensions` (p. 19, §3.6). */
export const DIM_OTHER = new Set(["1", "10"]);

/** RNG 6167: 4 is the reference, 5 a known variant (Q-V2-TMP-1). */
export const RNG_REFERENCE = "4";
export const RNG_VARIANT = "5";

/** RFF 1153 in the cell (p. 24). */
export const RFF_CELL = new Set(["BM", "BN", "ET", "ZZZ"]);
/** RFF 1154 dummy sent where a reference is mandatory but unknown (p. 24, Q-V2-STR-4). */
export const RFF_DUMMY = "1";

/** EQA 8053 (p. 27). */
export const EQA_8053 = new Set(["CN", "CH", "RG"]);

/** EQD 8169 (p. 25). */
export const EQD_8169: Record<string, Q<"empty" | "full">> = {
  "4": q("empty", "p. 25"),
  "5": q("full", "p. 25"),
};

/** List markers for the manual's own FTX code tables (Q-V2-FTX-1); not SMDG code lists. */
export const FTX_LIST = {
  HAN: "BAPLIE2.2.1-FTX-HAN",
  CLR: "BAPLIE2.2.1-FTX-CLR",
  SIN: "BAPLIE2.2.1-FTX-SIN",
} as const;

/** FTX 4451 HAN codes (p. 17). */
export const FTX_HAN = new Set([
  "AB",
  "OD",
  "TS",
  "UD",
  "UT",
  "UW",
  "OT",
  "EO",
  "OP",
  "KC",
  "AL",
  "BC",
  "AF",
  "NO",
  "FC",
  "OS",
  "OQ",
  "SM",
]);
/** FTX 4451 CLR codes (p. 17). */
export const FTX_CLR = new Set(["BD", "DM", "SW", "ER", "DR", "HT", "DO", "MB", "ND"]);
/** FTX 4451 SIN codes (p. 16); a 3-digit flow value such as `050` follows the same pattern. */
export const FTX_SIN = new Set(["SWS", "CLS", "QUA", "HLF", "THR", "FLL"]);
export const FTX_SIN_FLOW = /^\d{3}$/;
/** FTX 4451 that carry free text (p. 16). */
export const FTX_TEXT = new Set(["AAA", "AAI", "ZZZ"]);

/** NAD 3035 in grp3 (p. 28): CA is the reference; CF is a known variant (Q-V2-NAD-1). */
export const NAD_CELL_CA = "CA";
export const NAD_CELL_CF = "CF";

/** DGS 8273 (p. 29): only IMD. */
export const DGS_8273 = "IMD";
/** FTX 4451 in grp4 (p. 31). */
export const DG_FTX = new Set(["AAC", "AAD"]);
