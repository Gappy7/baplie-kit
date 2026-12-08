import type { Finding, Rule } from "../../types.js";
import { locate } from "../locate.js";
import { isFullContainer } from "./mass.js";

export const rule: Rule = {
  id: "BPL-WGT-001",
  title: "Gross weight missing on full container",
  severity: "error",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00270 (MEA+AAE+AET/VGM), §5.11; 2.2.1 p. 18 (MEA mandatory in grp2)",
  explanation:
    "A full container needs a gross mass for stowage planning. In BAPLIE 2 MEA is mandatory in every equipment group (WT or VGM); in BAPLIE 3 it is MEA+AAE+AET (not verified) or MEA+AAE+VGM (verified). A verified mass alone counts as a gross weight. Only full containers (EQD+CN) are checked: empty containers, break-bulk and other equipment kinds are not, and a zero or implausible value is left to BPL-WGT-002.",
  check(ctx) {
    const out: Finding[] = [];
    for (const { location, equipment: e } of ctx.index.units) {
      if (!isFullContainer(e) || e.weights.grossKg !== undefined || e.weights.vgmKg !== undefined)
        continue;
      out.push({
        message: `Full container ${e.id ?? "(no id)"} at ${location.position.raw} has no gross weight`,
        location: locate(location, e),
        fix: "Add MEA with the gross mass (v3: MEA+AAE+AET or MEA+AAE+VGM; v2: MEA+WT or MEA+VGM)",
      });
    }
    return out;
  },
};
