import type { Equipment, StowageLocation, StowagePlan } from "@baplie-kit/core";
import type { Finding } from "../types.js";

/** `Finding.location` for a cell, or for a unit in it: position, equipment id, source span. */
export function locate(loc: StowageLocation, e?: Equipment): NonNullable<Finding["location"]> {
  return {
    position: loc.position.iso9711 ?? loc.position.raw,
    ...(e?.id !== undefined ? { equipmentId: e.id } : {}),
    source: e?.source ?? loc.source,
  };
}

/** `Finding.location` for a header-level finding: the whole message (no span per header segment). */
export function locatePlan(plan: StowagePlan): NonNullable<Finding["location"]> {
  return { source: plan.source };
}
