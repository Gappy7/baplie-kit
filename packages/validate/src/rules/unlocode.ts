import type { ValidationContext } from "../types.js";

/** UN/LOCODE shape: country code and a three-character place code (digit 1 and 0 are not used). */
const SHAPE = /^[A-Z]{2}[A-Z2-9]{3}$/;

/**
 * True when reference data says `code` is not a UN/LOCODE. In v2 a port may also be a US Census
 * Schedule D/K code (3055 112) or an agreed code, and the model drops the agency (Q-V2-LOC-4):
 * a v2 value that is not shaped like a UN/LOCODE is never reported.
 */
export function isUnknownUnlocode(ctx: ValidationContext, code: string): boolean {
  const lookup = ctx.refdata.lookupUnlocode;
  if (lookup === undefined) return false;
  if (ctx.family === "v2" && !SHAPE.test(code)) return false;
  return lookup(code) === undefined;
}
