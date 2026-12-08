import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

export const rule: Rule = {
  id: "BPL-POS-007",
  title: "Same equipment id at two positions",
  severity: "error",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00250 (C237.8260: every unit on board has a unique id); 2.2.1 p. 25, p. 35",
  explanation:
    "A unit is on board once: the same equipment id in two units is a duplicated line or a stale position after a restow. One finding per id, on the second unit, listing every position. Break-bulk and blocks are skipped because one piece legitimately appears in each cell it occupies (v2 repeats the same EQD+BB per cell, 2.2.1 p. 35). Units without an id are not compared.",
  check(ctx) {
    const out: Finding[] = [];
    for (const [id, refs] of ctx.index.byEquipmentId) {
      const units = refs.filter(
        ({ equipment: e }) => e.idKind !== "breakbulk" && e.kind !== "BB" && e.kind !== "BL",
      );
      const second = units[1];
      if (!second) continue;
      const positions = units.map((u) => u.location.position.raw).join(", ");
      out.push({
        message: `Equipment ${id} appears ${String(units.length)} times, at ${positions}`,
        location: locate(second.location, second.equipment),
        fix: "Remove the duplicate or correct the position of one unit",
      });
    }
    return out;
  },
};
