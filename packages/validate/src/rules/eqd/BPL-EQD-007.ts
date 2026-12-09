import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

export const rule: Rule = {
  id: "BPL-EQD-007",
  title: "Operator code not in the SMDG Liner Code List",
  severity: "warning",
  appliesTo: ["v3"],
  requires: ["refdata:liners"],
  migRef: "3.1.1 pos 00260 (NAD CF, list LINES agency 306); open question Q-V2-NAD-2",
  explanation:
    "The container operator (NAD+CF) is a code from the SMDG Liner Code List (list LINES, agency 306; 3.1.1 pos 00260, §5.8.2). The code is looked up in the liner reference data the caller provides (requirement refdata:liners; the rule is skipped without it). Only codes sent with list LINES or agency 306 are checked. v2 is not checked: its NAD+CA carries a BIC, SCAC or agreed code (1131 172, 3055 20, 166 or ZZZ; 2.2.1 p. 28), not a liner code (Q-V2-NAD-2). The slot owner (NAD+GF) is not checked. Warning, as in design §11.4: new liners appear before the caller's copy is updated.",
  check(ctx) {
    const lookup = ctx.refdata.lookupLiner;
    if (lookup === undefined) return [];
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      const op = e.operator;
      if (op === undefined) continue;
      if (!(op.list === "LINES" || (op.list === undefined && op.agency === "306"))) continue;
      if (lookup(op.code) !== undefined) continue;
      out.push({
        message: `Operator '${op.code}' of ${e.id ?? "(no id)"} at ${location.position.raw} is not in the SMDG Liner Code List`,
        location: locate(location, e),
        fix: "Use the SMDG liner code of the operator",
      });
    }
    return out;
  },
};
