import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

export const rule: Rule = {
  id: "BPL-POS-008",
  title: "Blocked location is occupied",
  severity: "warning",
  appliesTo: ["v3"],
  requires: [],
  migRef: "3.1.1 pos 00200, 00220, §5.3.2; open question Q-BLK-3",
  explanation:
    "A blocked location (FTX+AGW with a reason) is sent with CNT+8:0 and no equipment (§5.3.2). A location that carries both a block reason and a unit is contradictory, but the MIG does not say whether it is an error, for instance a reservation on top of a unit (Q-BLK-3), hence a warning. BAPLIE 2 has no blocked-location construct, so the rule is v3 only.",
  check(ctx) {
    const out: Finding[] = [];
    for (const loc of ctx.plan.locations) {
      const first = loc.equipment[0];
      if (loc.status !== "blocked" || !first) continue;
      const reason = loc.blockReason?.code ?? "(no code)";
      out.push({
        message: `Location ${loc.position.raw} is blocked (${reason}) but holds ${loc.equipment.map((e) => e.id ?? "(no id)").join(", ")}`,
        location: locate(loc, first),
        fix: "Send the location either as blocked or as occupied",
      });
    }
    return out;
  },
};
