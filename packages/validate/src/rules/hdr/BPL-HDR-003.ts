import type { Finding, Rule } from "../../types.js";
import { locatePlan } from "../locate.js";
import { isUnknownUnlocode } from "../unlocode.js";

export const rule: Rule = {
  id: "BPL-HDR-003",
  title: "Port of departure or next port not a valid UN/LOCODE",
  severity: "error",
  appliesTo: ["v2", "v3"],
  requires: ["refdata:unlocode"],
  migRef: "3.1.1 pos 00170 (LOC 5, 61; C517.3225); 2.2.1 p. 9 (LOC 5, 61); UN/ECE Rec. 16",
  explanation:
    'The port of departure (LOC+5) and the next port of call (LOC+61) carry a UN/LOCODE (UN/ECE Rec. 16; 3.1.1 pos 00170, 2.2.1 p. 9). The code is looked up in the UN/LOCODE reference data, which the caller provides (requirement refdata:unlocode; the rule is skipped without it). Whether the code is a sea port (function 1) is not checked: the MIG says "place". In v2 a port may also be a US Census Schedule D/K code or an agreed code (3055 112 or ZZZ), and the model does not keep the agency (Q-V2-LOC-4): a v2 value not shaped like a UN/LOCODE is never reported.',
  check(ctx) {
    const { portOfDeparture, nextPortOfCall } = ctx.plan.voyage;
    const out: Finding[] = [];
    for (const [label, port] of [
      ["Port of departure", portOfDeparture],
      ["Next port of call", nextPortOfCall],
    ] as const) {
      if (port === undefined || !isUnknownUnlocode(ctx, port.unlocode)) continue;
      out.push({
        message: `${label} '${port.unlocode}' is not a known UN/LOCODE`,
        location: locatePlan(ctx.plan),
        fix: "Use the 5-character UN/LOCODE of the port",
      });
    }
    return out;
  },
};
