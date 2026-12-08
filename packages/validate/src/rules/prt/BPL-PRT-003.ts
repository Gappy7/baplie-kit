import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

export const rule: Rule = {
  id: "BPL-PRT-003",
  title: "Port of discharge equals the current port",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef:
    "3.1.1 pos 00170 (LOC 5), pos 00340 (LOC 11); 2.2.1 p. 9 (LOC 5), p. 22 (LOC 11); open question Q-PRT-1",
  explanation:
    'A BAPLIE describes the vessel as it leaves the port in LOC+5 ("place of departure" in 3.1.1 pos 00170, "sender\'s port" in 2.2.1 p. 9, with ETD and ATD); that port is the current port in both versions. A unit still on board whose port of discharge (LOC+11) is that same port should have been discharged. The rule is skipped when the message has no LOC+5. Only the UN/LOCODE is compared, not the terminal. The MIG does not say whether a message sent before the call completes (stage draft) shows the state before or after discharge (Q-PRT-1), hence the warning.',
  check(ctx) {
    const current = ctx.plan.voyage.portOfDeparture?.unlocode;
    if (current === undefined) return [];
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      if (e.ports.discharge?.unlocode !== current) continue;
      out.push({
        message: `${e.id ?? "(no id)"} at ${location.position.raw} is on board at ${current} but its port of discharge is ${current}`,
        location: locate(location, e),
        fix: "Discharge the unit, or correct its port of discharge",
      });
    }
    return out;
  },
};
