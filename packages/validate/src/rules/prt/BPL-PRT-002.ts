import type { PortRef } from "@baplie-kit/core";
import type { Finding, Rule, RuleOptions } from "../../types.js";
import { locate } from "../locate.js";
import { isUnknownUnlocode } from "../unlocode.js";

interface Opts extends RuleOptions {
  requirePortFunction: boolean;
}

export const rule: Rule<Opts> = {
  id: "BPL-PRT-002",
  title: "Port of loading or discharge not a valid UN/LOCODE",
  severity: "error",
  appliesTo: ["v2", "v3"],
  requires: ["refdata:unlocode"],
  migRef:
    "3.1.1 pos 00340 (SG8 LOC 9, 11; 3225); 2.2.1 p. 22 (LOC 9, 11); UN/ECE Rec. 16; open question Q-LOC-9",
  explanation:
    'The port of loading (LOC+9) and port of discharge (LOC+11) of each unit carry a UN/LOCODE (UN/ECE Rec. 16; 3.1.1 pos 00340, 2.2.1 p. 22), looked up in the reference data the caller provides (requirement refdata:unlocode; the rule is skipped without it). design §11.6 also asks for UN/LOCODE function 1 (sea port), but the MIG calls LOC+9 and LOC+11 a "place" (Q-LOC-9), so that part is the option requirePortFunction, off by default. In v2 a value not shaped like a UN/LOCODE is not reported (Q-V2-LOC-4). Optional discharge ports, final and original ports are not checked: they may be inland places.',
  options: {
    defaults: { requirePortFunction: false },
    describe: {
      requirePortFunction:
        'Also report a known UN/LOCODE whose function field does not start with 1 (sea port). Off by default: the MIG says "place", not "port" (Q-LOC-9)',
    },
  },
  check(ctx, options) {
    const lookup = ctx.refdata.lookupUnlocode;
    if (lookup === undefined) return [];
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      const ports: [string, PortRef | undefined][] = [
        ["Port of loading", e.ports.loading],
        ["Port of discharge", e.ports.discharge],
      ];
      for (const [label, port] of ports) {
        if (port === undefined) continue;
        let why: string | undefined;
        if (isUnknownUnlocode(ctx, port.unlocode)) why = "is not a known UN/LOCODE";
        else if (options.requirePortFunction) {
          const fn = lookup(port.unlocode)?.functions;
          if (fn !== undefined && !fn.startsWith("1")) why = "is not a sea port (function 1)";
        }
        if (why === undefined) continue;
        out.push({
          message: `${label} '${port.unlocode}' of ${e.id ?? "(no id)"} at ${location.position.raw} ${why}`,
          location: locate(location, e),
          fix: "Use the 5-character UN/LOCODE of the port",
        });
      }
    }
    return out;
  },
};
