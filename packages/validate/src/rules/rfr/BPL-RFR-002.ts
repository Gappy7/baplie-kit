import type { Finding, Rule, RuleOptions } from "../../types.js";
import { locate } from "../locate.js";
import { readings, settingsOf, toCelsius } from "./temp.js";

interface Opts extends RuleOptions {
  minCelsius: number;
  maxCelsius: number;
}

export const rule: Rule<Opts> = {
  id: "BPL-RFR-002",
  title: "Reefer temperature outside plausible range",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00380-00390, §5.7; 2.2.1 pp. 20-21; open question Q-RFR-2",
  explanation:
    "Set temperatures and range limits are converted to degrees Celsius (FAH: (F - 32) x 5/9) and compared with a plausible window. The MIG gives no limits; the defaults are the README bounds, from ultra-low-temperature units to warm ambient, and are a configurable heuristic (Q-RFR-2). The -999 value (plugged in, setting unknown) is never reported. Every instance of a time-dependent schedule is checked.",
  options: {
    defaults: { minCelsius: -70, maxCelsius: 40 },
    describe: {
      minCelsius:
        "Lowest plausible temperature in CEL; configurable heuristic, no normative source",
      maxCelsius:
        "Highest plausible temperature in CEL; configurable heuristic, no normative source",
    },
  },
  check(ctx, options) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      if (!e.reefer) continue;
      for (const setting of settingsOf(e.reefer)) {
        for (const r of readings(setting)) {
          const c = toCelsius(r);
          if (c >= options.minCelsius && c <= options.maxCelsius) continue;
          out.push({
            message: `Reefer ${e.id ?? "(no id)"} at ${location.position.raw}: ${r.what} ${String(r.value)} ${r.unit} (${String(Math.round(c * 10) / 10)} CEL) is outside ${String(options.minCelsius)} to ${String(options.maxCelsius)} CEL`,
            location: locate(location, e),
            fix: "Check the value and its unit (CEL or FAH)",
          });
        }
      }
    }
    return out;
  },
};
