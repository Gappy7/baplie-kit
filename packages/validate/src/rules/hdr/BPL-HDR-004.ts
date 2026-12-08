import type { Finding, Rule } from "../../types.js";
import { locatePlan } from "../locate.js";

export const rule: Rule = {
  id: "BPL-HDR-004",
  title: "Terminal code not in the SMDG Terminal Code List for that port",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: ["refdata:terminals"],
  migRef:
    "3.1.1 pos 00080 (NAD WZ, list TERMINALS), pos 00170 (LOC C519); 2.2.1 p. 9 (LOC C519); open question Q-V2-LOC-2",
  explanation:
    "A terminal code sent with the port of departure or the next port of call (LOC C519, list TERMINALS agency 306) or as the departure terminal operator (NAD+WZ, list TERMINALS) must be in the SMDG Terminal Code List for that port's UN/LOCODE (3.1.1 pos 00080, pos 00170; 2.2.1 p. 9). The codes are looked up in the terminal reference data the caller provides (requirement refdata:terminals; the rule is skipped without it). A NAD+WZ code is checked against the port of departure and only when it is sent with list TERMINALS. Warning: the list is revised often and a new terminal may not be in the caller's copy.",
  check(ctx) {
    const lookup = ctx.refdata.lookupTerminal;
    if (lookup === undefined) return [];
    const { portOfDeparture, nextPortOfCall } = ctx.plan.voyage;
    const out: Finding[] = [];
    const report = (label: string, code: string, unlocode: string) => {
      if (lookup(unlocode, code) !== undefined) return;
      out.push({
        message: `${label} '${code}' is not in the SMDG Terminal Code List for ${unlocode}`,
        location: locatePlan(ctx.plan),
        fix: "Use a terminal code listed for this UN/LOCODE, or omit it",
      });
    };
    for (const [label, port] of [
      ["Terminal of the port of departure", portOfDeparture],
      ["Terminal of the next port of call", nextPortOfCall],
    ] as const) {
      if (port?.terminal !== undefined) report(label, port.terminal, port.unlocode);
    }
    if (portOfDeparture !== undefined) {
      for (const p of ctx.plan.extensions.parties ?? []) {
        if (p.qualifier === "WZ" && p.party.list === "TERMINALS") {
          report("Departure terminal operator", p.party.code, portOfDeparture.unlocode);
        }
      }
    }
    return out;
  },
};
