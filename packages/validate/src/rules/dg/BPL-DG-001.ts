import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";
import { imdgBase } from "./imdg.js";

export const rule: Rule = {
  id: "BPL-DG-001",
  title: "Invalid IMDG class",
  severity: "error",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00450 (DGS C205 8351); 2.2.1 p. 29; IMDG Code part 2; open question Q-DG-1",
  explanation:
    "For regulation IMD the class in DGS C205 (8351) is an IMDG class or division: 1.1-1.6, 2.1-2.3, 3, 4.1-4.3, 5.1-5.2, 6.1-6.2, 7, 8 or 9. A class 1 division followed by a compatibility group letter (1.4S) is tolerated: the MIG does not say whether it is allowed (Q-DG-1). US CFR 49 goods (regulation CFR, e.g. COMB) are not IMDG classes and are not checked. A DGS without a class is a syntax problem reported by the parser, not here. Subsidiary risk labels are not checked: v2 does not state whether the primary class is repeated (Q-V2-DGS-1).",
  check(ctx) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      for (const dg of e.dangerousGoods) {
        if (dg.regulation !== "IMD" || dg.imdgClass === undefined) continue;
        if (imdgBase(dg.imdgClass) !== undefined) continue;
        out.push({
          message: `Unit ${e.id ?? "(no id)"} at ${location.position.raw}: "${dg.imdgClass}" is not an IMDG class or division`,
          location: locate(location, e),
          fix: "Use a class from IMDG Code part 2, e.g. 3, 6.1 or 1.4",
        });
      }
    }
    return out;
  },
};
