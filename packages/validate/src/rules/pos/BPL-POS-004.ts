import type { Equipment, StowageLocation } from "@baplie-kit/core";
import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

/** Units that the 20'/40' overlap does not apply to: break-bulk, blocks, on-board equipment. */
const exempt = (e: Equipment) =>
  e.idKind === "breakbulk" || e.kind === "BB" || e.kind === "BL" || e.kind === "DPL";

/** Occupying units of a cell that may be of the wanted length (an unknown length may be either). */
function units(loc: StowageLocation | undefined, ok: (ft: number) => boolean): Equipment[] {
  return (loc?.equipment ?? []).filter(
    (e) => !exempt(e) && (e.lengthFt === undefined || ok(e.lengthFt)),
  );
}

export const rule: Rule = {
  id: "BPL-POS-004",
  title: "40' position overlaps an occupied 20' position",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef:
    "3.1.1 §5.3.1, pos 00210; ISO 9711-1 (bay, row, tier numbering); README §8.1 (convention); open question Q-LOC-4",
  explanation:
    "A unit in an even bay (a 40'/45' position) spans the two neighbouring odd bays, so it cannot share row and tier with a unit in either of them. The MIG gives the position format but does not state the bay convention (Q-LOC-4), so the default severity is warning. Break-bulk, blocks and on-board equipment are skipped, as are 20' units declared in an even bay and 40' units declared in an odd bay (BPL-POS-003 reports those); units of unknown length are treated as the bay implies. One finding per 40' cell.",
  check(ctx) {
    const out: Finding[] = [];
    for (const [key, entry] of ctx.index.overlap) {
      const forty = units(entry.forty, (ft) => ft >= 40);
      if (!entry.forty || forty.length === 0) continue;
      const twenties = entry.twenties.flatMap((l) =>
        units(l, (ft) => ft <= 30).length > 0 ? [l.position.raw] : [],
      );
      if (twenties.length === 0) continue;
      const first = forty[0] as Equipment;
      out.push({
        message: `${first.id ?? "(no id)"} at ${entry.forty.position.raw} overlaps occupied 20' position${twenties.length > 1 ? "s" : ""} ${twenties.join(", ")} (cell ${key})`,
        location: locate(entry.forty, first),
        fix: "Correct the position of the 40' or of the 20' unit(s)",
      });
    }
    return out;
  },
};
