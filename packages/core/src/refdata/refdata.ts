import type { ImdgClassRow, RefDatasets } from "./types.js";

/**
 * The lookups `@baplie-kit/validate` asks for. Declared here, structurally identical to
 * validate's `RefData`, so `core` does not depend on `validate`.
 */
export interface RefData {
  lookupUnlocode(code: string): { name?: string; functions?: string } | undefined;
  lookupTerminal(unlocode: string, code: string): { name?: string } | undefined;
  lookupLiner(code: string): { name?: string } | undefined;
  lookupImdgClass(code: string): ImdgClassRow | undefined;
}

/** A lookup exists only for a dataset that was provided, so validate skips rules it cannot run. */
export type CreatedRefData = Partial<RefData>;

const own = <T>(table: Readonly<Record<string, T>>, key: string): T | undefined =>
  Object.hasOwn(table, key) ? table[key] : undefined;

export function createRefData(datasets: RefDatasets): CreatedRefData {
  const out: CreatedRefData = {};
  const { unlocode, terminals, liners, imdg } = datasets;
  if (unlocode) {
    const byCode = new Map<string, { name: string; functions: string }>();
    for (const [code, name, , functions] of unlocode) byCode.set(code, { name, functions });
    out.lookupUnlocode = (code) => byCode.get(code);
  }
  if (terminals) {
    out.lookupTerminal = (unlocode, code) => {
      const name = own(own(terminals, unlocode) ?? {}, code);
      return name === undefined ? undefined : { name };
    };
  }
  if (liners) {
    out.lookupLiner = (code) => {
      const name = own(liners, code);
      return name === undefined ? undefined : { name };
    };
  }
  if (imdg) {
    const byCode = new Map(imdg.map((r) => [r.code, r]));
    out.lookupImdgClass = (code) => byCode.get(code);
  }
  return out;
}
