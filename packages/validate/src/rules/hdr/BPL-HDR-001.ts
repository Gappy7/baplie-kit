import type { Finding, Rule } from "../../types.js";
import { locatePlan } from "../locate.js";

export const rule: Rule = {
  id: "BPL-HDR-001",
  title: "Vessel identification missing",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00130 (TDT C222); 2.2.1 p. 7 (TDT C222)",
  explanation:
    "The vessel is identified in TDT C222: by IMO number (preferred) or call sign, plus the vessel name (3.1.1 pos 00130; 2.2.1 p. 7). The rule reports a plan that has none of IMO number, call sign and name. A TDT the parser could not map (a v2 id list ZZZ is kept unmapped, Q-V2-TDT-1) may hold the identification, so the rule stays silent then; the parser has already reported that segment.",
  check(ctx) {
    const { vessel } = ctx.plan.voyage;
    if (vessel.imo !== undefined || vessel.callSign !== undefined || vessel.name !== undefined) {
      return [];
    }
    if (ctx.plan.extensions.unmapped?.some((u) => u.tag === "TDT")) return [];
    const f: Finding = {
      message: "No vessel IMO number, call sign or name in the TDT segment",
      location: locatePlan(ctx.plan),
      fix: "Send the IMO number (C222 list IMO, agency 11) and the vessel name",
    };
    return [f];
  },
};
