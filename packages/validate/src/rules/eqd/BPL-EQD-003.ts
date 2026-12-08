import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

export const rule: Rule = {
  id: "BPL-EQD-003",
  title: "Equipment id missing on occupied full container",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00250 (C237.8260 is required, §5.4.8); 2.2.1 p. 25",
  explanation:
    "A full container in a location must be identified: the id is required in both versions, and a unit sent without one cannot be matched with bookings or other messages. A not yet known id is sent as TBNx in v3 (never as an empty element). Empty containers, break-bulk, blocks, chassis and on-board equipment are not checked here.",
  check(ctx) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      if (e.kind !== "CN" || e.fullEmpty !== "full" || e.id !== undefined) continue;
      out.push({
        message: `Full container at ${location.position.raw} has no equipment id`,
        location: locate(location, e),
        fix: "Send the container id, or TBNx (1131 TBN) in BAPLIE 3 when it is not known yet",
      });
    }
    return out;
  },
};
