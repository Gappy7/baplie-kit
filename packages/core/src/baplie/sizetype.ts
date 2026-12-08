/** ISO 6346 size-type code decoding (README §8.3, MIG 3.1.1 pos 00250). Only well-known codes. */

export interface SizeTypeInfo {
  code: string;
  /** Characters 3–4 are `%%` (or `%`): only length and height are known (Q-EQD-4). */
  partial: boolean;
  lengthCode: string;
  lengthFt?: number;
  heightCode: string;
  heightFt?: number;
  /** Third character, e.g. `G`, `R`; absent when partial. */
  typeGroup?: string;
  typeGroupName?: string;
  /** Fourth character, e.g. `1`. */
  typeDetail?: string;
}

const LENGTH_FT: Record<string, number> = { "1": 10, "2": 20, "3": 30, "4": 40, L: 45 };
const HEIGHT_FT: Record<string, number> = { "0": 8, "2": 8.5, "4": 9, "5": 9.5, "8": 4.25 };
const TYPE_GROUP: Record<string, string> = {
  G: "general",
  V: "ventilated",
  B: "bulk",
  S: "named-cargo",
  R: "reefer",
  H: "thermal",
  U: "open-top",
  P: "platform",
  T: "tank",
  A: "air-surface",
};

/** Returns undefined unless `code` is 4 characters, `%` allowed only in positions 3–4. */
export function decodeSizeType(code: string): SizeTypeInfo | undefined {
  if (!/^[0-9A-Z]{2}[0-9A-Z%]{2}$/.test(code)) return undefined;
  const lengthCode = code.charAt(0);
  const heightCode = code.charAt(1);
  const t = code.charAt(2);
  const d = code.charAt(3);
  const partial = t === "%" || d === "%";
  const out: SizeTypeInfo = { code, partial, lengthCode, heightCode };
  const l = LENGTH_FT[lengthCode];
  if (l !== undefined) out.lengthFt = l;
  const h = HEIGHT_FT[heightCode];
  if (h !== undefined) out.heightFt = h;
  if (t !== "%") {
    out.typeGroup = t;
    const n = TYPE_GROUP[t];
    if (n !== undefined) out.typeGroupName = n;
  }
  if (d !== "%") out.typeDetail = d;
  return out;
}
