import type { Finding, Rule, RuleOptions } from "../../types.js";
import { locate } from "../locate.js";
import { massKg } from "./mass.js";

interface Opts extends RuleOptions {
  emptyMaxKg: number;
  tareToleranceKg: number;
}

export const rule: Rule<Opts> = {
  id: "BPL-WGT-005",
  title: "Weight inconsistent with full/empty indicator",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00250 (4079), pos 00270 (AET, VGM, T); 2.2.1 p. 18, p. 25",
  explanation:
    "An empty container whose mass is cargo-like, or a full container whose mass equals its tare, has a wrong full/empty indicator or a wrong weight. The empty bound is a configurable heuristic above the heaviest empty 40' and 45' units (the MIG states none, Q-WGT-1). The tare comparison needs a declared tare (MEA+AAE+T, BAPLIE 3 only) and a mass; the verified mass is used when present, else the gross weight. Units without full/empty indicator and equipment other than containers are not checked.",
  options: {
    defaults: { emptyMaxKg: 7000, tareToleranceKg: 100 },
    describe: {
      emptyMaxKg:
        "Highest plausible mass in kg of an empty container; configurable heuristic, no normative source",
      tareToleranceKg: "A full container at most this many kg above its declared tare is flagged",
    },
  },
  check(ctx, options) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      const kg = massKg(e);
      if (e.kind !== "CN" || kg === undefined) continue;
      const who = `${e.id ?? "(no id)"} at ${location.position.raw}`;
      if (e.fullEmpty === "empty" && kg > options.emptyMaxKg) {
        out.push({
          message: `Empty container ${who} weighs ${String(kg)} kg (limit ${String(options.emptyMaxKg)} kg)`,
          location: locate(location, e),
          fix: "Check the full/empty indicator and the weight",
        });
      } else if (
        e.fullEmpty === "full" &&
        e.weights.tareKg !== undefined &&
        kg <= e.weights.tareKg + options.tareToleranceKg
      ) {
        out.push({
          message: `Full container ${who} weighs ${String(kg)} kg, no more than its tare ${String(e.weights.tareKg)} kg`,
          location: locate(location, e),
          fix: "Check the full/empty indicator and the weight",
        });
      }
    }
    return out;
  },
};
