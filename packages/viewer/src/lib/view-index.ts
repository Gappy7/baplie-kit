import type { Diagnostic, Severity, StowagePlan } from "@baplie-kit/core";

/** One unit (equipment in a location), flattened for the bay plan and the table. */
export interface UnitRow {
  /** Index in `ViewIndex.units`. */
  i: number;
  loc: number;
  eq: number;
  /** `BBBRRTT` when the position is ISO 9711, else as sent. */
  position: string;
  bay?: number;
  row?: number;
  tier?: number;
  deck: "hold" | "deck" | "unknown";
  id?: string;
  sizeType?: string;
  lengthFt?: number;
  empty: boolean;
  pol?: string;
  pod?: string;
  operator?: string;
  /** VGM, else gross weight (kg). */
  weightKg?: number;
  /** Which weight `weightKg` holds. */
  weightKind?: "VGM" | "gross";
  reefer: boolean;
  dg: boolean;
  oog: boolean;
  worst?: Severity;
  /** Indexes into the diagnostics array. */
  diags: number[];
}

/** One cell of a bay cross-section: a 40' slot of the even bay and/or 20' slots of the odd bays. */
export interface Slot {
  row: number;
  tier: number;
  forty: number[];
  fore: number[];
  aft: number[];
}

/** A 40' bay position: even bay `bay` with its odd neighbours `bay - 1` (fore) and `bay + 1` (aft). */
export interface BayView {
  bay: number;
  label: string;
  rows: number[];
  deckTiers: number[];
  holdTiers: number[];
  unknownTiers: number[];
  slots: Slot[];
  units: number;
  worst?: Severity;
}

export interface Counts {
  units: number;
  teu: number;
  reefers: number;
  dg: number;
  oog: number;
  empties: number;
  /** Units whose position is not ISO 9711 (shown in the table only). */
  unplaced: number;
}

export interface ViewIndex {
  units: UnitRow[];
  bays: BayView[];
  counts: Counts;
  /** Diagnostic index → unit index (or -1 for plan-level diagnostics). */
  diagUnit: number[];
}

const RANK: Record<Severity, number> = { error: 3, warning: 2, info: 1 };
export const worse = (a: Severity | undefined, b: Severity | undefined): Severity | undefined =>
  a === undefined ? b : b === undefined ? a : RANK[b] > RANK[a] ? b : a;

/** Even bay that a bay belongs to: 01 and 03 → 02, 05 and 07 → 06 (odd = 20', even = 40'). */
export const pairOf = (bay: number): number =>
  bay % 2 === 0 ? bay : bay % 4 === 1 ? bay + 1 : bay - 1;

const pad = (n: number) => String(n).padStart(2, "0");

/** Row order across the beam, looking forward: even rows to port (left), 00, odd rows to starboard. */
export function rowOrder(rows: Iterable<number>): number[] {
  const set = [...new Set(rows)];
  const even = set.filter((r) => r % 2 === 0 && r !== 0).sort((a, b) => b - a);
  const odd = set.filter((r) => r % 2 === 1).sort((a, b) => a - b);
  return [...even, ...(set.includes(0) ? [0] : []), ...odd];
}

export function buildViewIndex(plan: StowagePlan, diagnostics: readonly Diagnostic[]): ViewIndex {
  const units: UnitRow[] = [];
  const byPos = new Map<string, number[]>();
  const counts: Counts = { units: 0, teu: 0, reefers: 0, dg: 0, oog: 0, empties: 0, unplaced: 0 };

  plan.locations.forEach((l, loc) => {
    const p = l.position;
    const position = p.iso9711 ?? p.raw;
    l.equipment.forEach((e, eq) => {
      const i = units.length;
      const len = e.lengthFt;
      const u: UnitRow = {
        i,
        loc,
        eq,
        position,
        deck: p.deck,
        empty: e.fullEmpty === "empty",
        reefer: e.reefer?.active === true,
        dg: e.dangerousGoods.length > 0,
        oog: e.oog !== undefined,
        diags: [],
      };
      if (p.iso9711 && p.bay !== undefined && p.row !== undefined && p.tier !== undefined) {
        u.bay = p.bay;
        u.row = p.row;
        u.tier = p.tier;
      } else counts.unplaced++;
      if (e.id) u.id = e.id;
      if (e.sizeType) u.sizeType = e.sizeType;
      if (len !== undefined) u.lengthFt = len;
      if (e.ports.loading) u.pol = e.ports.loading.unlocode;
      if (e.ports.discharge) u.pod = e.ports.discharge.unlocode;
      if (e.operator) u.operator = e.operator.code;
      const w = e.weights.vgmKg ?? e.weights.grossKg;
      if (w !== undefined) {
        u.weightKg = w;
        u.weightKind = e.weights.vgmKg !== undefined ? "VGM" : "gross";
      }
      units.push(u);
      counts.units++;
      counts.teu += len !== undefined && len >= 40 ? 2 : 1;
      if (u.reefer) counts.reefers++;
      if (u.dg) counts.dg++;
      if (u.oog) counts.oog++;
      if (u.empty) counts.empties++;
      const list = byPos.get(position);
      if (list) list.push(i);
      else byPos.set(position, [i]);
    });
  });

  // Diagnostics → units: the unit with the same id at that position, else every unit there.
  const diagUnit = diagnostics.map((d, di) => {
    const pos = d.location?.position;
    const id = d.location?.equipmentId;
    const here = pos ? (byPos.get(pos) ?? []) : [];
    const exact = here.filter((i) => id === undefined || units[i]?.id === id);
    const hits = exact.length > 0 ? exact : here;
    for (const i of hits) {
      const u = units[i] as UnitRow;
      u.diags.push(di);
      u.worst = worse(u.worst, d.severity) ?? d.severity;
    }
    return hits[0] ?? -1;
  });

  // Bays: group placed units by their even bay.
  const groups = new Map<number, UnitRow[]>();
  for (const u of units) {
    if (u.bay === undefined) continue;
    const k = pairOf(u.bay);
    const g = groups.get(k);
    if (g) g.push(u);
    else groups.set(k, [u]);
  }
  const bays: BayView[] = [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .map(([bay, list]) => {
      const slots = new Map<string, Slot>();
      let worst: Severity | undefined;
      const odd = new Set<number>();
      for (const u of list) {
        const key = `${String(u.row)}:${String(u.tier)}`;
        let s = slots.get(key);
        if (!s) {
          s = { row: u.row as number, tier: u.tier as number, forty: [], fore: [], aft: [] };
          slots.set(key, s);
        }
        const b = u.bay as number;
        if (b === bay) s.forty.push(u.i);
        else {
          odd.add(b);
          (b < bay ? s.fore : s.aft).push(u.i);
        }
        worst = worse(worst, u.worst);
      }
      const tiers = (pred: (t: number) => boolean) =>
        [...new Set(list.map((u) => u.tier as number).filter(pred))].sort((a, b) => b - a);
      const deckOf = (t: number) => (t >= 82 ? "deck" : t < 72 ? "hold" : "unknown");
      const oddLabel = [...odd]
        .sort((a, b) => a - b)
        .map(pad)
        .join(" + ");
      const v: BayView = {
        bay,
        label: oddLabel ? `Bay ${pad(bay)} (${oddLabel})` : `Bay ${pad(bay)}`,
        rows: rowOrder(list.map((u) => u.row as number)),
        deckTiers: tiers((t) => deckOf(t) === "deck"),
        holdTiers: tiers((t) => deckOf(t) === "hold"),
        unknownTiers: tiers((t) => deckOf(t) === "unknown"),
        slots: [...slots.values()],
        units: list.length,
      };
      if (worst) v.worst = worst;
      return v;
    });

  return { units, bays, counts, diagUnit };
}
