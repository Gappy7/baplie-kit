import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

export const rule: Rule = {
  id: "BPL-POS-003",
  title: "Bay parity does not match unit length",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef:
    "3.1.1 §5.3.1, pos 00210, 00250; ISO 9711-1 (bay, row, tier numbering); design §8.1 (convention); open question Q-LOC-4",
  explanation:
    "By the ISO 9711 convention a 20' container sits in an odd bay and a 40'/45' container in an even bay (the 40' position spans the two neighbouring odd bays). The MIG gives the position format but does not state this convention (Q-LOC-4), and vessels may have exceptions, so the default severity is warning. Only containers (EQD+CN) with a known length of 20 or 40 ft or more are checked: unknown or placeholder lengths, 10' and 30' units, other equipment kinds and non-ISO 9711 positions are skipped.",
  check(ctx) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      const { bay, scheme } = location.position;
      if (scheme !== "iso9711" || bay === undefined || e.kind !== "CN") continue;
      const ft = e.lengthFt;
      if (ft === undefined) continue;
      const odd = bay % 2 === 1;
      if (ft === 20 && !odd) {
        out.push({
          message: `20' unit ${e.id ?? "(no id)"} is in even bay ${String(bay)} at ${location.position.raw}`,
          location: locate(location, e),
          fix: "Use the odd bay of the 20' slot, or check the size type",
        });
      } else if (ft >= 40 && odd) {
        out.push({
          message: `${String(ft)}' unit ${e.id ?? "(no id)"} is in odd bay ${String(bay)} at ${location.position.raw}`,
          location: locate(location, e),
          fix: "Use the even bay between the two odd bays the unit spans, or check the size type",
        });
      }
    }
    return out;
  },
};
