/** IMDG classes and divisions as the MIG lists them (3.1.1 pos 00450, 2.2.1 p. 29). */
// biome-ignore format: one class family per line
export const IMDG_CLASSES: ReadonlySet<string> = new Set([
  "1.1", "1.2", "1.3", "1.4", "1.5", "1.6",
  "2.1", "2.2", "2.3",
  "3",
  "4.1", "4.2", "4.3",
  "5.1", "5.2",
  "6.1", "6.2",
  "7",
  "8",
  "9",
]);

/** Class 1 division with an explosives compatibility group (`1.4S`): tolerated, Q-DG-1. */
const COMPATIBILITY_GROUP = /^(1\.[1-6])[A-HJKLNS]$/;

/** Class or division without a compatibility group; undefined when it is not an IMDG class. */
export function imdgBase(value: string): string | undefined {
  const base = COMPATIBILITY_GROUP.exec(value)?.[1] ?? value;
  return IMDG_CLASSES.has(base) ? base : undefined;
}
