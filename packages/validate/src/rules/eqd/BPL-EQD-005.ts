import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

/** ISO type groups that are never temperature controlled: general, ventilated, bulk, open top, platform. */
const NO_TEMPERATURE = new Set(["G", "V", "B", "U", "P"]);

export const rule: Rule = {
  id: "BPL-EQD-005",
  title: "Reefer data on a non-reefer size-type",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00370, 00380 (§5.7); 2.2.1 p. 20–21 (§3.4); open question Q-EQD-8",
  explanation:
    'Temperature data (TMP, RNG) on a unit whose size-type group is general (G), ventilated (V), bulk (B), open top (U) or platform (P) is usually a keying error in the size-type or the id. The design spec also lists "reefer type without reefer data", but the MIG makes that legitimate: a dry or unplugged reefer has no TMP (2.2.1 p. 20) and v3 SG9 only means the unit is plugged (pos 00370), so that half is not reported (Q-EQD-8). Thermal (H), tank (T) and other groups, partial size-types and break-bulk are skipped because the MIG does not say which groups may carry temperature data.',
  check(ctx) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      if (e.reefer === undefined || e.typeGroup === undefined) continue;
      if (e.sizeTypePartial || !NO_TEMPERATURE.has(e.typeGroup)) continue;
      out.push({
        message: `${e.id ?? "(no id)"} at ${location.position.raw} has temperature data but size-type ${e.sizeType ?? "?"} is not a reefer type`,
        location: locate(location, e),
        fix: "Correct the size-type (for example 45R1), or remove the temperature data",
      });
    }
    return out;
  },
};
