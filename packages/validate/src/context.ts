import type { StowageLocation, StowagePlan } from "@baplie-kit/core";
import type {
  Family,
  OverlapEntry,
  UnitRef,
  ValidateOptions,
  ValidationContext,
  ValidationIndex,
} from "./types.js";

const pad = (n: number, w: number) => String(n).padStart(w, "0");

export function positionKey(l: StowageLocation): string {
  return l.position.iso9711 ?? l.position.raw;
}

function isoCell(l: StowageLocation) {
  const { scheme, bay, row, tier } = l.position;
  if (scheme !== "iso9711" || bay === undefined || row === undefined || tier === undefined) {
    return undefined;
  }
  return { bay, row, tier };
}

function memo<T>(f: () => T): () => T {
  let v: T | undefined;
  let done = false;
  return () => {
    if (!done) {
      v = f();
      done = true;
    }
    return v as T;
  };
}

/** Build the shared context. Indexes are computed on first access and memoised. */
export function createContext(plan: StowagePlan, opts: ValidateOptions = {}): ValidationContext {
  const family: Family | "unknown" = plan.meta.family;
  const byPosition = memo(() => {
    const m = new Map<string, StowageLocation>();
    for (const l of plan.locations) m.set(positionKey(l), l);
    return m;
  });
  const units = memo<UnitRef[]>(() =>
    plan.locations.flatMap((location) =>
      location.equipment.map((equipment) => ({ location, equipment })),
    ),
  );
  const byEquipmentId = memo(() => {
    const m = new Map<string, UnitRef[]>();
    for (const u of units()) {
      const id = u.equipment.id;
      if (id === undefined) continue;
      const list = m.get(id);
      if (list) list.push(u);
      else m.set(id, [u]);
    }
    return m;
  });
  const byStack = memo(() => {
    const m = new Map<string, StowageLocation[]>();
    for (const l of plan.locations) {
      const c = isoCell(l);
      if (!c) continue;
      const key = `${pad(c.bay, 3)}:${pad(c.row, 2)}`;
      const list = m.get(key);
      if (list) list.push(l);
      else m.set(key, [l]);
    }
    for (const list of m.values())
      list.sort((a, b) => (a.position.tier ?? 0) - (b.position.tier ?? 0));
    return m;
  });
  const overlap = memo(() => {
    const m = new Map<string, OverlapEntry>();
    const entry = (bay: number, row: number, tier: number) => {
      const key = `${pad(bay, 3)}:${pad(row, 2)}:${pad(tier, 2)}`;
      let e = m.get(key);
      if (!e) {
        e = { twenties: [] };
        m.set(key, e);
      }
      return e;
    };
    // Bay order, so `twenties` is stable.
    const cells = plan.locations
      .flatMap((l) => {
        const c = isoCell(l);
        return c ? [{ l, ...c }] : [];
      })
      .sort((a, b) => a.bay - b.bay);
    for (const { l, bay, row, tier } of cells) {
      if (bay % 2 === 0) entry(bay, row, tier).forty = l;
      else {
        if (bay > 1) entry(bay - 1, row, tier).twenties.push(l);
        entry(bay + 1, row, tier).twenties.push(l);
      }
    }
    return m;
  });
  const index: ValidationIndex = {
    get byPosition() {
      return byPosition();
    },
    get units() {
      return units();
    },
    get byEquipmentId() {
      return byEquipmentId();
    },
    get byStack() {
      return byStack();
    },
    get overlap() {
      return overlap();
    },
  };
  const ctx: ValidationContext = { plan, family, refdata: opts.refdata ?? {}, index };
  if (opts.vessel !== undefined) ctx.vessel = opts.vessel;
  if (opts.rotation !== undefined) ctx.rotation = opts.rotation;
  return ctx;
}
