import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";
import { settingsOf } from "./temp.js";

export const rule: Rule = {
  id: "BPL-RFR-001",
  title: "Set temperature missing on active reefer",
  severity: "warning",
  appliesTo: ["v3"],
  requires: [],
  migRef:
    "3.1.1 pos 00370-00390, §5.7.1; 2.2.1 pp. 20-21; open questions Q-TMP-1, Q-TMP-2, Q-RFR-1",
  explanation:
    "A reefer on a power plug (a temperature group is present) should say what it is set to. The MIG allows several constructs without a set temperature: a range only (RNG), -999 CEL for a plugged unit with unknown setting, and in time-dependent control a first instance sent without C239 on purpose (Q-TMP-1). Whether a bare TMP+2 is valid is not stated (Q-TMP-2, Q-RFR-1), so the default severity is warning. Only a reefer whose instances carry none of a set temperature, a range or -999 is reported. A dry or unplugged reefer has no TMP and is never reported. BAPLIE 2 makes the value mandatory (C239, 2.2.1 p. 20) and the parser then maps no reefer for a bare TMP, so the rule is v3 only.",
  check(ctx) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      const r = e.reefer;
      if (!r?.active) continue;
      const given = settingsOf(r).some(
        (s) => s.setTemp !== undefined || s.range !== undefined || s.settingUnknown === true,
      );
      if (given) continue;
      out.push({
        message: `Active reefer ${e.id ?? "(no id)"} at ${location.position.raw} has no set temperature`,
        location: locate(location, e),
        fix: "Add the set temperature to TMP+2, or -999 CEL when it is unknown",
      });
    }
    return out;
  },
};
