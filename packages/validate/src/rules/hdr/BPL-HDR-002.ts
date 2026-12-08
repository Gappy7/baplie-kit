import type { Finding, Rule } from "../../types.js";
import { locatePlan } from "../locate.js";

/** IMO number check digit: weights 7..2 on the first six digits, last digit of the sum. */
export function imoCheckDigit(first6: string): number {
  let sum = 0;
  for (let i = 0; i < 6; i++) sum += Number(first6[i]) * (7 - i);
  return sum % 10;
}

export const rule: Rule = {
  id: "BPL-HDR-002",
  title: "IMO number check digit invalid",
  severity: "error",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00130 (TDT C222, list IMO); 2.2.1 p. 7 (C222.1131 146)",
  explanation:
    "An IMO number has seven digits; the last is a check digit: the first six digits are multiplied by 7, 6, 5, 4, 3, 2 and the sum modulo 10 must equal the seventh (IMO Resolution A.600(15); the MIG only says that the id is the IMO number). A value that is not seven digits is reported as well. Only the id sent as IMO is checked, never a call sign. In v2 a vessel id with list ZZZ is not mapped (Q-V2-TDT-1) and so not checked.",
  check(ctx) {
    const imo = ctx.plan.voyage.vessel.imo;
    if (imo === undefined) return [];
    const base = {
      location: locatePlan(ctx.plan),
      fix: "Check the IMO number against the vessel register",
    };
    if (!/^\d{7}$/.test(imo)) {
      const f: Finding = { message: `IMO number '${imo}' is not 7 digits`, ...base };
      return [f];
    }
    const expected = imoCheckDigit(imo.slice(0, 6));
    if (expected === Number(imo[6])) return [];
    return [
      {
        message: `IMO number ${imo} has check digit ${imo[6]}, expected ${String(expected)}`,
        ...base,
      },
    ];
  },
};
