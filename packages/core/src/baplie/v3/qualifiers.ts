/**
 * Qualifier tables for BAPLIE 3.1.1 (docs/mig/baplie-3.1.md). A code that is not listed here is
 * never guessed: the segment goes to `extensions.unmapped`. `ref` = MIG §4.4 position / section.
 */
export interface Q<T extends string = string> {
  to: T;
  ref: string;
}

const q = <T extends string>(to: T, ref: string): Q<T> => ({ to, ref });

/** BGM C002.1001: scope of the message. */
export const BGM_1001: Record<string, Q<"full" | "partial">> = {
  "658": q("full", "pos 00020, §5.1"),
  "659": q("partial", "pos 00020, §5.1"),
};

/** BGM 1373: stage. */
export const BGM_1373: Record<string, Q<"draft" | "final">> = {
  "29": q("draft", "pos 00020 (provisional)"),
  "38": q("final", "pos 00020"),
};

/** BGM C002.1000 (required with 659). */
export const BGM_1000 = new Set(["SINGLEOP", "LOADONLY"]);

/** DTM 2005 in the port group SG5 (pos 00180) → `voyage.dates` key. */
export const DTM_PORT: Record<string, Q<"eta" | "etd" | "atd" | "ata">> = {
  "132": q("eta", "pos 00180"),
  "133": q("etd", "pos 00180"),
  "136": q("atd", "pos 00180"),
  "178": q("ata", "pos 00180"),
};

/** RFF 1153 in SG1 (pos 00050). */
export const RFF_HEADER = new Set(["ACW", "AGO", "MS"]);
/** NAD 3035 in SG2 (pos 00080). */
export const NAD_HEADER = new Set(["CA", "CG", "WZ"]);

/** LOC 3227 in SG5 (pos 00170). */
export const LOC_PORT: Record<string, Q<"portOfDeparture" | "nextPortOfCall">> = {
  "5": q("portOfDeparture", "pos 00170"),
  "61": q("nextPortOfCall", "pos 00170"),
};

/** LOC 3227 in SG8 (pos 00340). 12 is not in the list (Q-LOC-3). */
export const LOC_EQUIPMENT: Record<
  string,
  Q<"loading" | "discharge" | "finalDestination" | "other">
> = {
  "9": q("loading", "pos 00340"),
  "11": q("discharge", "pos 00340"),
  "83": q("finalDestination", "pos 00340 (place of delivery)"),
  "64": q("other", "pos 00340"),
  "65": q("other", "pos 00340"),
  "68": q("other", "pos 00340"),
  "70": q("other", "pos 00340"),
  "76": q("other", "pos 00340"),
  "97": q("other", "pos 00340"),
  "198": q("other", "pos 00340"),
};

/** TDT C220.8067 (pos 00360). */
export const TDT_MODE: Record<string, string> = {
  "1": "maritime",
  "2": "rail",
  "3": "road",
  "8": "inland-waterway",
};

/** EQD C237.1131 → id kind (pos 00250). */
export const EQD_1131: Record<string, Q<"iso6346" | "tbn" | "non-iso" | "breakbulk">> = {
  "6346": q("iso6346", "pos 00250"),
  TBN: q("tbn", "pos 00250"),
  CNID: q("non-iso", "pos 00250"),
  BBID: q("breakbulk", "pos 00250"),
};

/** EQD 8169. */
export const EQD_8169: Record<string, Q<"empty" | "full">> = {
  "4": q("empty", "pos 00250"),
  "5": q("full", "pos 00250"),
};

export type MeaTarget =
  | "gross"
  | "vgm"
  | "tare"
  | "maxStack"
  | "vcg"
  | "humidity"
  | "airFlow"
  | "oxygen"
  | "co2";

/** MEA C502.6313 with 6311 = AAE (pos 00270, §5.4.10, §5.7.2, §5.11). */
export const MEA_6313: Record<string, Q<MeaTarget>> = {
  AET: q("gross", "pos 00270"),
  VGM: q("vgm", "pos 00270, §5.11"),
  T: q("tare", "pos 00270"),
  BRK: q("maxStack", "pos 00270, §5.4.10"),
  BRJ: q("vcg", "pos 00270, §5.5"),
  AAO: q("humidity", "pos 00270, §5.7.2"),
  AAS: q("airFlow", "pos 00270, §5.7.2"),
  ZO: q("oxygen", "pos 00270, §5.7.2"),
  BRL: q("co2", "pos 00270, §5.7.2"),
};
/** Example spellings accepted with a BPL-SYN-009 (Q-MEA-1, Q-MEA-2). */
export const MEA_6313_VARIANTS: Record<string, { to: MeaTarget; id: "mea-vcg" | "mea-co2-zc2" }> = {
  VCG: { to: "vcg", id: "mea-vcg" },
  ZC2: { to: "co2", id: "mea-co2-zc2" },
};

/** DIM 6145 → OOG side and the component of C211 that carries its value (pos 00290, §5.4.6). */
export const DIM_OOG: Record<
  string,
  Q<"front" | "back" | "right" | "left" | "height"> & { at: 1 | 2 | 3 }
> = {
  "5": { ...q("front", "§5.4.6"), at: 1 },
  "6": { ...q("back", "§5.4.6"), at: 1 },
  "7": { ...q("right", "§5.4.6"), at: 2 },
  "8": { ...q("left", "§5.4.6"), at: 2 },
  "13": { ...q("height", "§5.4.6"), at: 3 },
};
/** DIM 6145 kept uninterpreted in `extensions.dimensions` (§5.4, §5.5). */
export const DIM_OTHER = new Set(["1", "10", "17", "18", "19", "20", "21", "22", "23"]);

/** RFF 1153 in SG7 (pos 00300). */
export const RFF_EQUIPMENT = new Set(["EQ", "AWN", "SQ", "BN", "CN", "ALF"]);

/** EQA 8053 (pos 00420). */
export const EQA_8053 = new Set(["CN", "CH", "RG"]);

/** ATT C955.9021 types (pos 00460, §5.6.1). RZD is newer than the MIG and not mapped. */
export const ATT_TYPES = new Set(["AGR", "BNR", "HAZ", "PSN", "QTY", "SEG", "TNM", "UNX"]);

/** MEA 6313 in the DG group (pos 00470). */
export const DG_MEA_6313 = new Set(["AAA", "AAB", "AAF", "AFN", "AEN", "AEO", "AFO"]);
