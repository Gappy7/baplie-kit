import type { Finding, Rule, RuleOptions } from "../../types.js";
import { locate } from "../locate.js";

interface Opts extends RuleOptions {
  maxGrossKg: number;
  minKg20: number;
  minKg40: number;
}

export const rule: Rule<Opts> = {
  id: "BPL-WGT-002",
  title: "Weight out of plausible range",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00270; 2.2.1 p. 18; ISO 668 (maximum gross mass); open question Q-WGT-1",
  explanation:
    "Gross and verified masses are compared with a plausible range for the container length. The upper bound defaults to 30 480 kg, the historical ISO 668 maximum gross mass; later editions of ISO 668 (7th edition, 2020, Amd 1:2022) are reported to rate some 20' and 40' types higher (36 000 kg), which could not be verified against the standard text, so a legitimate heavy-duty container may be flagged: raise maxGrossKg for such fleets; the lower bounds are configurable heuristics near the lightest empty 20' and 40' tare (the MIG states no limits, Q-WGT-1), so the default severity is warning. Masses are compared in kilograms: core has already converted KGM, LBR and TNE. Only containers (EQD+CN) are checked; the lower bound needs a known length of 20 ft (or 40 ft and more), the upper bound applies to every container.",
  options: {
    defaults: { maxGrossKg: 30480, minKg20: 1500, minKg40: 2500 },
    describe: {
      maxGrossKg:
        "Upper bound in kg, any container. Default 30 480: the historical ISO 668 maximum gross mass. ISO 668:2020 (Amd 1:2022) is reported to allow up to 36 000 kg for some types, not verified against the standard; the default may flag legitimate heavy-duty containers",
      minKg20:
        "Lower bound in kg for a 20' container; configurable heuristic below the lightest 20' tare",
      minKg40:
        "Lower bound in kg for a 40' or longer container; configurable heuristic below the lightest 40' tare",
    },
  },
  check(ctx, options) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      if (e.kind !== "CN") continue;
      const ft = e.lengthFt;
      const min = ft === 20 ? options.minKg20 : ft !== undefined && ft >= 40 ? options.minKg40 : 0;
      const values: [string, number | undefined][] = [
        ["gross weight", e.weights.grossKg],
        ["VGM", e.weights.vgmKg],
      ];
      for (const [label, kg] of values) {
        if (kg === undefined) continue;
        const bound =
          kg > options.maxGrossKg
            ? `above the maximum of ${String(options.maxGrossKg)} kg`
            : kg < min
              ? `below the plausible minimum of ${String(min)} kg`
              : undefined;
        if (bound === undefined) continue;
        out.push({
          message: `Unit ${e.id ?? "(no id)"} at ${location.position.raw}: ${label} ${String(kg)} kg is ${bound}`,
          location: locate(location, e),
          fix: "Check the value and its unit (KGM, LBR, TNE)",
        });
      }
    }
    return out;
  },
};
