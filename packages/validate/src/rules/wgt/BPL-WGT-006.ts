import type { StowageLocation } from "@baplie-kit/core";
import type { Finding, Rule, RuleOptions } from "../../types.js";
import { locate } from "../locate.js";
import { massKg } from "./mass.js";

interface Opts extends RuleOptions {
  ratio: number;
  minExcessKg: number;
}

export const rule: Rule<Opts> = {
  id: "BPL-WGT-006",
  title: "Heavy unit stowed over a much lighter one",
  severity: "info",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00270 (BRK), §5.3.1; ISO 9711-1; README §11.5",
  explanation:
    "Stowage practice puts heavy containers low in a stack. A unit that is more than the configured ratio heavier than the unit directly below it (next tier, same stack and deck section) is reported for information only: the plan may be deliberate and the MIG sets no stacking rule, so this is a configurable heuristic. Only locations holding exactly one container with a declared mass are compared; unknown masses, gaps in the stack, hold/deck boundaries and other equipment kinds are skipped. The finding is reported at the upper unit.",
  options: {
    defaults: { ratio: 1.5, minExcessKg: 5000 },
    describe: {
      ratio: "Upper mass must exceed lower mass times this ratio; configurable heuristic",
      minExcessKg:
        "and exceed it by at least this many kg, to ignore small absolute differences; configurable heuristic",
    },
  },
  check(ctx, options) {
    const out: Finding[] = [];
    for (const stack of ctx.index.byStack.values()) {
      for (let i = 1; i < stack.length; i++) {
        const below = stack[i - 1];
        const above = stack[i];
        if (below === undefined || above === undefined) continue;
        const { tier: t0, deck: d0 } = below.position;
        const { tier: t1, deck: d1 } = above.position;
        if (t0 === undefined || t1 === undefined || t1 - t0 !== 2 || d0 !== d1 || d0 === "unknown")
          continue;
        const lo = single(below);
        const hi = single(above);
        const m0 = lo && massKg(lo);
        const m1 = hi && massKg(hi);
        if (!lo || !hi || m0 === undefined || m1 === undefined || m0 <= 0) continue;
        if (m1 > m0 * options.ratio && m1 - m0 >= options.minExcessKg) {
          out.push({
            message: `Unit ${hi.id ?? "(no id)"} at ${above.position.raw} (${String(m1)} kg) is stowed over a lighter unit at ${below.position.raw} (${String(m0)} kg)`,
            location: locate(above, hi),
          });
        }
      }
    }
    return out;
  },
};

function single(loc: StowageLocation) {
  const [e] = loc.equipment;
  return loc.status === "occupied" && loc.equipment.length === 1 && e?.kind === "CN"
    ? e
    : undefined;
}
