import { decodeSizeType } from "@baplie-kit/core";
import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";

export const rule: Rule = {
  id: "BPL-EQD-004",
  title: "Size-type code malformed",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00250 (C224.8155); 2.2.1 p. 25; open question Q-EQD-7",
  explanation:
    "The size-type is 4 characters (upper-case letters and digits); only the first two are mandatory, so characters 3–4 may be % when unknown, and v2 accepts the placeholders 9999, x999 and xx99. The MIG ships no list of ISO 6346 size-type codes, so a code that is well formed but unknown cannot be told from a valid one without reference data (Q-EQD-7); only the format is checked and the default severity is warning. Units without a size-type (break-bulk, blocks) are skipped.",
  check(ctx) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      if (e.sizeType === undefined || decodeSizeType(e.sizeType) !== undefined) continue;
      out.push({
        message: `Size-type "${e.sizeType}" of ${e.id ?? "(no id)"} at ${location.position.raw} is not 4 characters of A-Z, 0-9 (% allowed in positions 3-4)`,
        location: locate(location, e),
        fix: "Send a 4-character ISO 6346 size-type such as 22G1, or % in positions 3-4 when unknown",
      });
    }
    return out;
  },
};
