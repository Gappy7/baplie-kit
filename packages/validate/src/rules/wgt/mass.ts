import type { Equipment } from "@baplie-kit/core";

/**
 * Best known gross mass in kg: the verified mass when declared, else the declared gross mass.
 * `core` has already converted KGM, LBR and TNE to kilograms.
 */
export const massKg = (e: Equipment): number | undefined => e.weights.vgmKg ?? e.weights.grossKg;

/** A full container (`EQD+CN`), the only kind the weight rules reason about. */
export const isFullContainer = (e: Equipment): boolean => e.kind === "CN" && e.fullEmpty === "full";
