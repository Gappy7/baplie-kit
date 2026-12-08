import type { Finding, Rule, RuleOptions } from "../../types.js";
import { locate } from "../locate.js";

interface Opts extends RuleOptions {
  maxDeviationPct: number;
}

export const rule: Rule<Opts> = {
  id: "BPL-WGT-004",
  title: "VGM deviates from declared gross weight",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00270, §5.11; 2.2.1 p. 18; open question Q-WGT-2",
  explanation:
    "When a unit declares both a gross weight and a verified gross mass, the two normally agree closely. The MIG sets no tolerance (Q-WGT-2), so the allowed deviation is a configurable heuristic, relative to the gross weight. Units that declare only one of the two are not checked. BAPLIE 2 allows exactly one of WT and VGM per unit (Q-V2-MEA-1), so in practice this rule fires for BAPLIE 3 (AET and VGM together).",
  options: {
    defaults: { maxDeviationPct: 5 },
    describe: {
      maxDeviationPct:
        "Allowed |VGM - gross| as a percentage of the gross weight; configurable heuristic, no normative source",
    },
  },
  check(ctx, options) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      const { grossKg, vgmKg } = e.weights;
      if (grossKg === undefined || vgmKg === undefined || grossKg <= 0) continue;
      const pct = (Math.abs(vgmKg - grossKg) / grossKg) * 100;
      if (pct <= options.maxDeviationPct) continue;
      out.push({
        message: `Unit ${e.id ?? "(no id)"} at ${location.position.raw}: VGM ${String(vgmKg)} kg differs from gross weight ${String(grossKg)} kg by ${String(Math.round(pct * 10) / 10)} % (limit ${String(options.maxDeviationPct)} %)`,
        location: locate(location, e),
        fix: "Check which of the two masses is current, or send the verified mass only",
      });
    }
    return out;
  },
};
