import type { Segment } from "../edifact/types.js";
import type { BapliVersion } from "./model.js";
import { cv } from "./util.js";

export interface Detection {
  family: "v2" | "v3" | "unknown";
  version: BapliVersion;
  /** False when the UNH is inconsistent: call `detectFromSegments` on the message start. */
  certain: boolean;
  /** Message for a BPL-SYN-008 warning. */
  warning?: string;
}

/** UNH S009 (0065 type, 0052 `D`, 0054 release, 0057 association code). ADR 0003 §3. */
export function detectFromUnh(unh: Segment): Detection {
  const type = cv(unh, 1, 0);
  const dir = cv(unh, 1, 1);
  const rel = cv(unh, 1, 2);
  const assoc = cv(unh, 1, 4);
  const id = `${type}:${dir}:${rel}${assoc === "" ? "" : `:${assoc}`}`;
  if (type === "BAPLIE" && dir === "D") {
    if (rel === "13B") {
      if (assoc === "SMDG31") return { family: "v3", version: "3.1", certain: true };
      return {
        family: "v3",
        version: "unknown",
        certain: true,
        warning: `BAPLIE D.13B with association code '${assoc}' (expected SMDG31): treated as 3.x`,
      };
    }
    if (rel === "95B") {
      if (assoc === "SMDG22") return { family: "v2", version: "2.2", certain: true };
      return {
        family: "v2",
        version: "unknown",
        certain: true,
        warning: `BAPLIE D.95B with association code '${assoc}' (expected SMDG22): treated as 2.x`,
      };
    }
  }
  return {
    family: "unknown",
    version: "unknown",
    certain: false,
    warning: `Message identifier '${id}' is not a known BAPLIE version: structure used to guess`,
  };
}

/**
 * Structure-based guess over the start of a message. `UNS` or `CNT` exist only in v3. Otherwise
 * the first of EQD / MEA / GID / LOC after a `LOC+147` decides: v3 sends EQD first, v2 sends
 * MEA first and EQD last. Anything else: v2 (ADR 0003 §3).
 */
export function detectFromSegments(segments: readonly Segment[], prior?: Detection): Detection {
  let family: "v2" | "v3" | undefined;
  let afterCell = false;
  for (const s of segments) {
    if (s.tag === "UNS" || s.tag === "CNT") {
      family = "v3";
      break;
    }
    if (s.tag === "LOC" && cv(s, 0) === "147") afterCell = true;
    else if (afterCell) {
      if (s.tag === "EQD") {
        family = "v3";
        break;
      }
      if (s.tag === "MEA" || s.tag === "GID" || s.tag === "LOC") {
        family = "v2";
        break;
      }
    }
  }
  family ??= "v2";
  const note = `${prior?.warning ?? "BAPLIE version not identifiable"}; guessed ${family} from segment structure`;
  return { family, version: "unknown", certain: true, warning: note };
}

/** User override (`ParseOptions.version`). */
export function forced(family: "v2" | "v3", from: Detection): Detection {
  return from.family === family ? from : { family, version: "unknown", certain: true };
}
