import type { Segment } from "../edifact/types.js";
import type { Length, PartyRef } from "./model.js";

/** Components of element `e`; empty when absent. */
export const el = (s: Segment, e: number): string[] => s.elements[e] ?? [];
/** Component `c` of element `e`; empty string when absent. */
export const cv = (s: Segment, e: number, c = 0): string => s.elements[e]?.[c] ?? "";

/** `{ [k]: v }` unless `v` is undefined or empty: keeps optional fields absent, not undefined. */
export const opt = <K extends string, V>(k: K, v: V | undefined | ""): { [P in K]?: V } =>
  v === undefined || v === "" ? {} : ({ [k]: v } as { [P in K]?: V });

/** Decimal number with `.` or `,`; undefined when not numeric. */
export function num(v: string | undefined): number | undefined {
  return v !== undefined && /^[+-]?\d+(?:[.,]\d+)?$/.test(v)
    ? Number(v.replace(",", "."))
    : undefined;
}

export function partyOf(c: readonly string[]): PartyRef | undefined {
  const code = c[0];
  if (code === undefined || code === "") return undefined;
  return { code, ...opt("list", c[1]), ...opt("agency", c[2]) };
}

const KG: Record<string, number> = { KGM: 1, LBR: 0.45359237, TNE: 1000 };

/** KGM, LBR and TNE to kilograms; undefined for any other unit or a non-number. */
export function toKg(unit: string, value: string | undefined): number | undefined {
  const f = KG[unit];
  const n = num(value);
  if (f === undefined || n === undefined) return undefined;
  return Math.round(n * f * 1000) / 1000;
}

export function lengthOf(unit: string, value: string | undefined): Length | undefined {
  const n = num(value);
  if (n === undefined || (unit !== "CMT" && unit !== "MMT" && unit !== "INH")) return undefined;
  return { value: n, unit };
}

/** `o[k]`, first setting it to `init` when absent (a lint-friendly `??=` usable in expressions). */
export function ensure<T, K extends keyof T>(
  o: T,
  k: K,
  init: NonNullable<T[K]>,
): NonNullable<T[K]> {
  const cur = o[k];
  if (cur !== undefined && cur !== null) return cur as NonNullable<T[K]>;
  o[k] = init as T[K];
  return init;
}
