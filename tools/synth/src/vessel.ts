/** Vessel grid: which (bay,row,tier) slots exist and where the reefer plugs are. */

export interface VesselParams {
  name: string;
  imo: string;
  callSign?: string;
  /** Number of 40' (even) bays; 20' (odd) bays = evenBays + 1. */
  evenBays: number;
  /** Rows per bay: odd = centre line 00 plus pairs, even = pairs only. */
  rows: number;
  tiersHold: number;
  tiersDeck: number;
  /** Reefer plugs; capped by the number of plug-capable slots. */
  reeferPlugs: number;
}

export interface Vessel {
  name: string;
  imo: string;
  callSign?: string;
  /** bay → row → ascending tiers. */
  bays: Map<number, Map<number, number[]>>;
  plugs: Set<string>;
  /** 20' slots (odd bays), the TEU capacity. */
  teu: number;
}

export const slotKey = (bay: number, row: number, tier: number) => `${bay}:${row}:${tier}`;

/** IMO number with a valid check digit from a six-digit stem. */
export function imoFromStem(stem: string): string {
  let sum = 0;
  for (let i = 0; i < 6; i++) sum += Number(stem.charAt(i)) * (7 - i);
  return `${stem}${sum % 10}`;
}

export function rowNumbers(rows: number): number[] {
  const list = rows % 2 === 1 ? [0] : [];
  for (let r = 1; r <= (rows % 2 === 1 ? rows - 1 : rows); r++) list.push(r);
  return list;
}

/**
 * Plug-capable slots: the lowest tier of each section. Spread evenly along the ship (every
 * n-th slot in bay order), so every block of bays has plugs for its reefers.
 */
function assignPlugs(v: Vessel, count: number): void {
  const cells: { bay: number; row: number; tier: number }[] = [];
  for (const [bay, rows] of v.bays)
    for (const [row, tiers] of rows) {
      const hold = tiers.filter((t) => t < 72);
      const deck = tiers.filter((t) => t >= 82);
      for (const section of [hold, deck]) {
        const t = section[0];
        if (t !== undefined) cells.push({ bay, row, tier: t });
      }
    }
  cells.sort((a, b) => a.bay - b.bay || a.row - b.row || a.tier - b.tier);
  const n = Math.min(count, cells.length);
  for (let i = 0; i < n; i++) {
    const c = cells[Math.floor(((i + 0.5) * cells.length) / n)];
    if (c) v.plugs.add(slotKey(c.bay, c.row, c.tier));
  }
}

function finish(v: Vessel, plugs: number): Vessel {
  for (const [bay, rows] of v.bays)
    if (bay % 2 === 1) for (const tiers of rows.values()) v.teu += tiers.length;
  assignPlugs(v, plugs);
  return v;
}

export function buildVessel(p: VesselParams): Vessel {
  const v: Vessel = { name: p.name, imo: p.imo, bays: new Map(), plugs: new Set(), teu: 0 };
  if (p.callSign !== undefined) v.callSign = p.callSign;
  const tiers = [
    ...Array.from({ length: p.tiersHold }, (_, i) => 2 + 2 * i),
    ...Array.from({ length: p.tiersDeck }, (_, i) => 82 + 2 * i),
  ];
  for (let bay = 1; bay <= 2 * p.evenBays + 1; bay++) {
    const rows = new Map<number, number[]>();
    for (const r of rowNumbers(p.rows)) rows.set(r, [...tiers]);
    v.bays.set(bay, rows);
  }
  return finish(v, p.reeferPlugs);
}

/** Pick vessel dimensions for a target TEU load at a given fill (default 85 %). */
export function vesselForTeu(teu: number, fill = 0.85, deckTiers?: number): VesselParams {
  const cap = Math.ceil(teu / Math.max(0.1, Math.min(1, fill)));
  const [rows, th, td0] =
    cap <= 2500 ? [9, 4, 4] : cap <= 9000 ? [15, 6, 6] : cap <= 16000 ? [19, 8, 7] : [23, 9, 9];
  const td = deckTiers ?? td0;
  const perBay = rows * (th + td);
  const oddBays = Math.max(3, Math.ceil((cap * 1.05) / perBay));
  return {
    name: `SYNTH ${cap}`,
    imo: imoFromStem("999900"),
    evenBays: oddBays - 1,
    rows,
    tiersHold: th,
    tiersDeck: td,
    reeferPlugs: Math.round(cap * 0.12),
  };
}

/**
 * Vessel from an OpenVesselDefinition JSON (tedivo/OpenVesselDefinition). Only the subset the
 * generator needs is read: `baysData[].isoBay` and the `perSlotInfo` keys (`RRTT`). Reefer plugs
 * are not read; they are assigned like for a parametric vessel (`reeferPlugs`).
 */
export function vesselFromOvd(
  ovd: unknown,
  name: string,
  imo: string,
  reeferPlugs: number,
): Vessel {
  const bays = (ovd as { baysData?: unknown }).baysData;
  if (!Array.isArray(bays)) throw new Error("not an OpenVesselDefinition: baysData missing");
  const v: Vessel = { name, imo, bays: new Map(), plugs: new Set(), teu: 0 };
  for (const b of bays as { isoBay?: string; perSlotInfo?: Record<string, unknown> }[]) {
    const bay = Number(b.isoBay);
    if (!Number.isInteger(bay) || bay < 1 || !b.perSlotInfo) continue;
    const rows = v.bays.get(bay) ?? new Map<number, number[]>();
    for (const key of Object.keys(b.perSlotInfo)) {
      if (!/^\d{4}$/.test(key)) continue;
      const row = Number(key.slice(0, 2));
      const tier = Number(key.slice(2));
      const tiers = rows.get(row) ?? [];
      if (!tiers.includes(tier)) tiers.push(tier);
      rows.set(row, tiers);
    }
    for (const t of rows.values()) t.sort((a, c) => a - c);
    v.bays.set(bay, rows);
  }
  if (v.bays.size === 0) throw new Error("OpenVesselDefinition has no slots");
  return finish(v, reeferPlugs);
}
