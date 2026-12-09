import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

export const rule: Rule = {
  id: "BPL-EQD-002",
  title: "ISO 6346 owner, category or serial format invalid",
  severity: "warning",
  appliesTo: ["v3"],
  requires: [],
  migRef: "3.1.1 pos 00250 (C237.8260, 1131 6346); design §8.2, §11.4; open question Q-EQD-6",
  explanation:
    'An id declared as ISO 6346 (1131 6346) must be three owner letters, a category letter U, J, Z or R, six serial digits and a check digit. The MIG only says "ISO 6346 id" and lists no category letters (Q-EQD-6), so the rule follows design §11.4 and defaults to warning. Ids declared non-ISO (CNID), TBN, break-bulk and missing ids are never checked, and so are v2 ids: v2 cannot declare an id non-ISO (Q-V2-EQD-3), so an odd-looking id there may be deliberate. The check digit is BPL-EQD-001.',
  check(ctx) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      if (e.idKind !== "iso6346" || e.id === undefined) continue;
      let problem: string | undefined;
      if (!/^[A-Z]{3}[UJZR]/.test(e.id))
        problem = "owner code (3 letters) or category (U, J, Z, R)";
      else if (!/^.{4}\d{7}$/.test(e.id)) problem = "serial number and check digit (7 digits)";
      if (problem === undefined) continue;
      out.push({
        message: `Equipment ${e.id} at ${location.position.raw} is declared ISO 6346 but its ${problem} is invalid`,
        location: locate(location, e),
        fix: "Correct the id, or declare it non-ISO (1131 CNID) if it is not an ISO 6346 number",
      });
    }
    return out;
  },
};
