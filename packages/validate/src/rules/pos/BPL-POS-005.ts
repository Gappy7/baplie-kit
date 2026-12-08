import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

export const rule: Rule = {
  id: "BPL-POS-005",
  title: "Odd tier number",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef:
    "3.1.1 §5.3.1, pos 00210; ISO 9711-1 (bay, row, tier numbering); README §8.1 (convention); open question Q-LOC-7",
  explanation:
    "ISO 9711 numbers tiers with even numbers (02, 04, …; on deck from 82, or 72 under SMDG Recommendation #1). An odd tier is usually a keying error or a position in another scheme. The MIG only states that on-deck tiers start at 82 and rise by 2 (§5.3.1), not that every tier is even (Q-LOC-7), hence a warning. Only ISO 9711 positions are checked; Ro/Ro and other schemes are skipped. Blocked and empty locations are checked as well as occupied ones.",
  check(ctx) {
    const out: Finding[] = [];
    for (const loc of ctx.plan.locations) {
      const { scheme, tier } = loc.position;
      if (scheme !== "iso9711" || tier === undefined || tier % 2 === 0) continue;
      out.push({
        message: `Tier ${String(tier)} at ${loc.position.raw} is odd`,
        location: locate(loc, loc.equipment[0]),
        fix: "Tiers are even in ISO 9711: check the position",
      });
    }
    return out;
  },
};
