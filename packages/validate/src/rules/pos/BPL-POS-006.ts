import { deckOfTier, type StowageLocation } from "@baplie-kit/core";
import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

const pad = (n: number, w: number) => String(n).padStart(w, "0");
const holds = (l: StowageLocation) => l.equipment.length > 0 || l.status === "blocked";

export const rule: Rule = {
  id: "BPL-POS-006",
  title: "Floating unit: nothing listed below it in the stack",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 §5.3 (location semantics), §5.3.1; README §11.3; open question Q-LOC-6",
  explanation:
    "A unit cannot float: the tier below it must be occupied or blocked. The MIG says that a location which is not listed is not thereby free (Q-LOC-6), so the rule only reports a gap inside what the message lists: a unit is reported when the stack has a listed lower tier in the same deck section (hold below tier 72, deck from 82) but nothing listed at the tier directly below it, in its own bay or in a neighbouring bay (a 40' unit may rest on two 20' stacks and the reverse). The lowest listed unit of a stack is never reported, so raised tank tops cannot cause findings. Tiers 72 to 80 (hold or deck, Q-LOC-2) and partial messages are skipped.",
  check(ctx) {
    if (ctx.plan.meta.scope === "partial") return [];
    const stacks = ctx.index.byStack;
    const supported = (bay: number, row: number, tier: number) =>
      [bay, bay - 1, bay + 1].some((b) =>
        (stacks.get(`${pad(b, 3)}:${pad(row, 2)}`) ?? []).some(
          (l) => l.position.tier === tier && holds(l),
        ),
      );
    const out: Finding[] = [];
    for (const locs of stacks.values()) {
      for (const loc of locs) {
        const { bay, row, tier } = loc.position;
        if (loc.equipment.length === 0 || bay === undefined || row === undefined) continue;
        if (tier === undefined) continue;
        const section = deckOfTier(tier);
        if (section === "unknown") continue;
        const lower = locs.some(
          (l) =>
            (l.position.tier ?? tier) < tier &&
            deckOfTier(l.position.tier ?? tier) === section &&
            holds(l),
        );
        if (!lower || supported(bay, row, tier - 2)) continue;
        out.push({
          message: `Unit ${loc.equipment[0]?.id ?? "(no id)"} at ${loc.position.raw} floats: tier ${pad(tier - 2, 2)} below it is not listed`,
          location: locate(loc, loc.equipment[0]),
          fix: "Check the tier, or list the unit or blocked slot below",
        });
      }
    }
    return out;
  },
};
