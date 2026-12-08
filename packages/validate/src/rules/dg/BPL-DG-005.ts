import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";
import { imdgBase } from "./imdg.js";

export const rule: Rule = {
  id: "BPL-DG-005",
  title: "Explosives or radioactive material on board",
  severity: "info",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00450 (DGS C205 8351); 2.2.1 p. 29; IMDG Code part 2",
  explanation:
    "Class 1 (explosives, divisions 1.1-1.6) and class 7 (radioactive material) have the strictest stowage and handling requirements, so each such unit is flagged for information. Only the primary class of an IMDG DGS is considered: subsidiary risk labels are not (v2 does not say whether the primary class is repeated, Q-V2-DGS-1), and CFR 49 goods have no IMDG class.",
  check(ctx) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      for (const dg of e.dangerousGoods) {
        if (dg.regulation !== "IMD" || dg.imdgClass === undefined) continue;
        const base = imdgBase(dg.imdgClass);
        if (base === undefined || !(base === "7" || base.startsWith("1."))) continue;
        out.push({
          message: `Unit ${e.id ?? "(no id)"} at ${location.position.raw} carries class ${base} goods: special handling`,
          location: locate(location, e),
        });
      }
    }
    return out;
  },
};
