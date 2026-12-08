import type { Finding, Rule, RuleOptions } from "../../types.js";
import { locate } from "../locate.js";
import { readings, settingsOf } from "./temp.js";

interface Opts extends RuleOptions {
  fahFloor: number;
}

export const rule: Rule<Opts> = {
  id: "BPL-RFR-003",
  title: "Fahrenheit value that looks like Celsius",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00380-00390 (6411 CEL/FAH), §5.7; 2.2.1 pp. 20-21; open question Q-RFR-2",
  explanation:
    "The unit of a temperature is CEL or FAH. Heuristic: a FAH value below the floor (default -15 F, about -26 C) is colder than almost all frozen cargo, while the same number is a very common Celsius frozen set point (-18, -20, -25), so the unit is probably wrong. The MIG gives no such limit (Q-RFR-2), hence a warning and a configurable floor. Set temperatures and range limits of every schedule instance are checked; -999 is skipped. Values in CEL are never reported here (see BPL-RFR-002 for range).",
  options: {
    defaults: { fahFloor: -15 },
    describe: {
      fahFloor:
        "FAH values below this are reported; -15 F is about -26 C, colder than almost all frozen cargo; configurable heuristic",
    },
  },
  check(ctx, options) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      if (!e.reefer) continue;
      for (const setting of settingsOf(e.reefer)) {
        for (const r of readings(setting)) {
          if (r.unit !== "FAH" || r.value >= options.fahFloor) continue;
          out.push({
            message: `Reefer ${e.id ?? "(no id)"} at ${location.position.raw}: ${r.what} ${String(r.value)} FAH looks like a Celsius value (below ${String(options.fahFloor)} FAH)`,
            location: locate(location, e),
            fix: "Use unit CEL if the value is in degrees Celsius",
          });
        }
      }
    }
    return out;
  },
};
