import { checkDigit, validateIso6346 } from "@baplie-kit/core";
import type { Finding, Rule } from "../../types.js";

export const rule: Rule = {
  id: "BPL-EQD-001",
  title: "ISO 6346 check digit invalid",
  severity: "error",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00250 (C237.8260, 1131 6346); 2.2.1 p. 25 (EQD)",
  explanation:
    "An id declared as ISO 6346 must carry the check digit computed from owner code, category and serial. A wrong digit is usually a keying error and makes the unit unmatched in other systems. Ids that are not ISO 6346 (non-ISO, TBN, break-bulk, missing) are never checked.",
  check(ctx) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      if (e.idKind !== "iso6346" || e.id === undefined) continue;
      if (validateIso6346(e.id) !== "bad-check-digit") continue;
      const expected = checkDigit(e.id.slice(0, 10));
      out.push({
        message: `Equipment ${e.id} at ${location.position.raw} has check digit ${e.id.slice(10)}, expected ${String(expected)}`,
        location: {
          position: location.position.iso9711 ?? location.position.raw,
          equipmentId: e.id,
          source: e.source,
        },
        fix: `Use ${e.id.slice(0, 10)}${String(expected)} if the owner, category and serial are right`,
      });
    }
    return out;
  },
};
