import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

/** Kinds for which 8169 is required: containers and supporting equipment. */
const KINDS = new Set(["CN", "CH", "TE"]);

export const rule: Rule = {
  id: "BPL-EQD-006",
  title: "Full/empty indicator missing",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00250 (EQD 8169); 2.2.1 p. 25",
  explanation:
    "EQD 8169 (5 full, 4 empty) is required for containers and supporting equipment (chassis, trailers) and blank for break-bulk and blocks (3.1.1 pos 00250; 2.2.1 p. 25). Without it weights, VGM and discharge planning cannot tell whether the unit is loaded. Break-bulk, blocks and on-board equipment are not checked. A code that is present but unknown is already reported by the parser.",
  check(ctx) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      if (!KINDS.has(e.kind) || e.fullEmpty !== undefined) continue;
      out.push({
        message: `${e.id ?? "(no id)"} at ${location.position.raw} has no full/empty indicator`,
        location: locate(location, e),
        fix: "Send 5 (full) or 4 (empty) in EQD 8169",
      });
    }
    return out;
  },
};
