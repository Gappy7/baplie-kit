import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

const UN_NUMBER = /^\d{4}$/;

export const rule: Rule = {
  id: "BPL-DG-002",
  title: "Invalid UN number format",
  severity: "error",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00450 (DGS C234 7124); 2.2.1 p. 29 (n4)",
  explanation:
    "The UN number in DGS C234 (7124) is exactly four digits, leading zeros included (0004). This holds for IMDG and for US CFR 49 goods (for CFR the NA prefix goes in 8078, not in the number). Only the format is checked, not that the number exists: no UN number list is shipped. In BAPLIE 2 the number is optional, so a DGS without one is not reported.",
  check(ctx) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      for (const dg of e.dangerousGoods) {
        if (dg.unNumber === undefined || UN_NUMBER.test(dg.unNumber)) continue;
        out.push({
          message: `Unit ${e.id ?? "(no id)"} at ${location.position.raw}: "${dg.unNumber}" is not a four-digit UN number`,
          location: locate(location, e),
          fix: "Send the UN number as four digits, e.g. 1203",
        });
      }
    }
    return out;
  },
};
