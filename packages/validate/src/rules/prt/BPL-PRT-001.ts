import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

/** Kinds that travel: containers, break-bulk and supporting equipment (not blocks, not on-board). */
const KINDS = new Set(["CN", "BB", "CH", "TE"]);

export const rule: Rule = {
  id: "BPL-PRT-001",
  title: "Port of loading or discharge missing",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00340 (SG8 LOC 9, 11); 2.2.1 p. 22 (LOC 9, 11); open question Q-LOC-8",
  explanation:
    'Each unit that is moved carries its port of loading (LOC+9) and its port of discharge (LOC+11). v2 states "at least POL and POD" (2.2.1 p. 22); v3 makes the route group optional (SG8 is conditional, 3.1.1 pos 00330) and does not say the ports are required (Q-LOC-8), so the default severity is warning, not the design spec\'s error. Containers, break-bulk and supporting equipment (chassis, trailers) are checked; blocks and on-board equipment are not. A unit sent in several cells (v2 puts its data on the leading cell, 2.2.1 p. 13) is satisfied when any of its cells carries the port.',
  check(ctx) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      if (!KINDS.has(e.kind)) continue;
      const same = e.id === undefined ? [] : (ctx.index.byEquipmentId.get(e.id) ?? []);
      const has = (k: "loading" | "discharge") =>
        e.ports[k] !== undefined || same.some((u) => u.equipment.ports[k] !== undefined);
      const missing = [
        ...(has("loading") ? [] : ["loading"]),
        ...(has("discharge") ? [] : ["discharge"]),
      ];
      if (missing.length === 0) continue;
      out.push({
        message: `${e.id ?? "(no id)"} at ${location.position.raw} has no port of ${missing.join(" and no port of ")}`,
        location: locate(location, e),
        fix: "Send LOC+9 (port of loading) and LOC+11 (port of discharge) for the unit",
      });
    }
    return out;
  },
};
