import { deckOfTier } from "@baplie-kit/core";
import type { Unit } from "./generate.js";
import type { Rng } from "./prng.js";
import { slotKey, type Vessel } from "./vessel.js";

export interface Candidate {
  unit: Omit<Unit, "position">;
  /** Index of the discharge port among the ports after the current one (later = higher). */
  podIdx: number;
  reefer: boolean;
}

export interface Placed {
  pos: string;
  c: Candidate;
  bay: number;
  row: number;
  tier: number;
}

export interface StowOptions {
  /** Highest deck tier count used (typical stack height on deck); default: all the vessel's. */
  deckTiers?: number;
}

/** BPL-WGT-006 defaults: a unit is only noted when over `ratio` x and `minExcessKg` heavier. */
const tolerated = (kg: number) => Math.max(kg * 1.5, kg + 4990);

/** Heavier first, then by id: a total order, so the result does not depend on the sort. */
const heavyFirst = (a: Candidate, b: Candidate) =>
  b.unit.kg - a.unit.kg || (a.unit.id < b.unit.id ? -1 : 1);

interface PodStock {
  reefer: Candidate[];
  other: Candidate[];
}

/** Units of one length class, by discharge port, heavy first. */
class Stock {
  private byPod = new Map<number, PodStock>();
  size = 0;
  constructor(list: Candidate[]) {
    for (const c of [...list].sort(heavyFirst)) {
      let s = this.byPod.get(c.podIdx);
      if (!s) {
        s = { reefer: [], other: [] };
        this.byPod.set(c.podIdx, s);
      }
      (c.reefer ? s.reefer : s.other).push(c);
      this.size++;
    }
  }
  count(pod: number): number {
    const s = this.byPod.get(pod);
    return s ? s.reefer.length + s.other.length : 0;
  }
  /** Ports with stock, nearest to `pod` first (the earlier port on a tie). */
  private near(pod: number): number[] {
    return [...this.byPod.keys()].sort((a, b) => Math.abs(a - pod) - Math.abs(b - pod) || a - b);
  }
  private grab(list: Candidate[], limit: number): Candidate | undefined {
    const i = list.findIndex((c) => c.unit.kg <= limit);
    if (i < 0) return undefined;
    this.size--;
    return list.splice(i, 1)[0];
  }
  /**
   * The heaviest unit not above `limit`: of the wanted port if it has one, else of the nearest
   * port not later than `maxPod` (so later ports stay below earlier ones), else of the nearest
   * port at all. A plug takes a reefer first.
   */
  pick(
    pod: number,
    plug: boolean,
    limit: number,
    maxPod: number,
    free = false,
  ): Candidate | undefined {
    const order = this.near(pod);
    const tries = free ? [order] : [order.filter((p) => p <= maxPod)];
    // Not above the limit, or failing that within what BPL-WGT-006 tolerates; else the cell is
    // left empty (the stack ends here) rather than stowing heavy over light.
    for (const lim of free ? [Number.POSITIVE_INFINITY] : [limit, tolerated(limit)])
      for (const [kind, near] of plug
        ? ([
            ["reefer", [pod]],
            ["reefer", order.filter((p) => p > pod)],
            ["other", [pod]],
            ["reefer", null],
            ["other", null],
          ] as const)
        : ([
            ["other", [pod]],
            ["other", null],
          ] as const))
        for (const pods of near ? [near] : tries)
          for (const p of pods) {
            const s = this.byPod.get(p);
            const c = s && this.grab(s[kind], lim);
            if (c) return c;
          }
    return undefined;
  }
}

/**
 * Contiguous blocks of bays per discharge port, for the hold now and for the deck once the hold
 * is stowed (so the deck blocks match what is left). The hold takes more of the later ports, the
 * deck the rest. A block's length follows the port's quantity and the planned capacity of each
 * bay, so deck and hold block boundaries differ (tall deck stacks amidships make short blocks).
 */
function zoning(
  bayNos: number[],
  cands: Candidate[],
  rng: Rng,
  capacity: { hold: (bay: number) => number; deck: (bay: number) => number },
  holdShare: number,
) {
  const teuOf = new Map<number, number>();
  for (const c of cands)
    teuOf.set(c.podIdx, (teuOf.get(c.podIdx) ?? 0) + (c.unit.lengthFt === 20 ? 1 : 2));
  const pods = [...teuOf.keys()].sort((a, b) => b - a); // latest first
  const total = [...teuOf.values()].reduce((a, b) => a + b, 0) || 1;
  const w = pods.map(
    (p, i) => (teuOf.get(p) ?? 0) * (0.4 + 0.6 * (1 - i / Math.max(1, pods.length - 1))),
  );
  const wSum = w.reduce((a, b) => a + b, 0) || 1;
  const holdQty = pods.map((p, i) =>
    Math.min(teuOf.get(p) ?? 0, ((holdShare * total) / wSum) * (w[i] ?? 0)),
  );
  const fore = rng.chance(0.5);
  const order = fore ? bayNos : [...bayNos].reverse();
  const blocks = (cap: (bay: number) => number, qty: number[]) => {
    const edges: number[] = [];
    const qSum = qty.reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    for (const x of qty) {
      acc += x / qSum;
      edges.push(acc);
    }
    const cSum = order.reduce((t, b) => t + cap(b), 0) || 1;
    const out = new Map<number, number>();
    let used = 0;
    for (const b of order) {
      const q = (used + cap(b) / 2) / cSum;
      out.set(
        b,
        pods[
          Math.max(
            0,
            edges.findIndex((e) => q < e),
          )
        ] ?? 0,
      );
      used += cap(b);
    }
    return out;
  };
  const hold = blocks(capacity.hold, holdQty);
  let deck: Map<number, number> | undefined;
  return {
    hold: (bay: number) => hold.get(bay) ?? 0,
    /** `left` is the TEU still to stow per port. */
    deck: (bay: number, left: (pod: number) => number) => {
      deck ??= blocks(capacity.deck, pods.map(left));
      return deck.get(bay) ?? 0;
    },
  };
}

/**
 * Heuristic stowage, tier by tier: a block of bays per discharge port (hold and deck blocks
 * staggered), later ports below earlier ones, heavy below light, 20' odd / 40' even bays.
 * Hold stacks fill their tiers; deck stacks are as high as the remaining cargo needs, tallest
 * amidships and tapering toward the ends and the outer rows.
 */
export function stow(
  vessel: Vessel,
  cands: Candidate[],
  rng: Rng,
  opts: StowOptions = {},
): Placed[] {
  const short = new Stock(cands.filter((c) => c.unit.lengthFt === 20));
  const long = new Stock(cands.filter((c) => c.unit.lengthFt > 20));
  const at = new Map<string, Candidate>();
  const foot = new Set<string>(); // 20' footprints (odd bays)
  const placed: Placed[] = [];
  const bayNos = [...vessel.bays.keys()].sort((a, b) => a - b);
  const rowNos = [...new Set([...vessel.bays.values()].flatMap((m) => [...m.keys()]))].sort(
    (a, b) => a - b,
  );
  const tiersOf = (bay: number, row: number) => vessel.bays.get(bay)?.get(row) ?? [];
  const sectionIndex = (bay: number, row: number, tier: number) =>
    tiersOf(bay, row).filter((t) => t < tier && deckOfTier(t) === deckOfTier(tier)).length;
  const supports = (bay: number, row: number, tier: number) =>
    [bay - 1, bay, bay + 1].flatMap((b) => at.get(slotKey(b, row, tier - 2)) ?? []);
  const supported = (bay: number, row: number, tier: number) =>
    sectionIndex(bay, row, tier) === 0 || supports(bay, row, tier).length > 0;

  // Deck stack heights.
  let holdTeu = 0;
  const deckSlots: { bay: number; row: number; n: number }[] = [];
  for (const [bay, rows] of vessel.bays)
    for (const [row, tiers] of rows) {
      const h = tiers.filter((t) => deckOfTier(t) === "hold").length;
      const d = tiers.filter((t) => deckOfTier(t) === "deck").length;
      if (bay % 2 === 1) holdTeu += h;
      deckSlots.push({ bay, row, n: Math.min(d, opts.deckTiers ?? d) });
    }
  const demandTeu = cands.reduce((s, c) => s + (c.unit.lengthFt === 20 ? 1 : 2), 0);
  const deckTeu = Math.max(0, demandTeu - 0.97 * holdTeu) * 1.02;
  const maxBay = Math.max(...bayNos);
  const maxRow = Math.max(...rowNos);
  const shape = new Map<string, number>();
  for (const s of deckSlots) {
    const along = (2 * s.bay) / maxBay - 1; // -1 bow .. 1 stern
    const taper = 1.8 - 1.7 * along * along;
    const across = 1 - 0.3 * (s.row / maxRow) ** 2;
    shape.set(slotKey(s.bay, s.row, 0), Math.max(0.15, taper * across) + (rng.next() - 0.5) * 0.25);
  }
  const heightOf = (scale: number, s: { bay: number; row: number; n: number }) =>
    Math.round(
      Math.min(s.n, Math.max(0, scale * (shape.get(slotKey(s.bay, s.row, 0)) ?? 0) * s.n)),
    );
  let lo = 0;
  let hi = 4;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    const sum = deckSlots.reduce((t, s) => (s.bay % 2 === 1 ? t + heightOf(mid, s) : t), 0);
    if (sum < deckTeu) lo = mid;
    else hi = mid;
  }
  const deckHeight = new Map(deckSlots.map((s) => [slotKey(s.bay, s.row, 0), heightOf(hi, s)]));

  const sumBay = (bay: number, f: (row: number, tiers: number[]) => number) =>
    [...(vessel.bays.get(bay) ?? [])].reduce((t, [row, tiers]) => t + f(row, tiers), 0);
  const zones = zoning(
    bayNos,
    cands,
    rng,
    {
      hold: (bay) =>
        sumBay(bay, (_r, tiers) => tiers.filter((t) => deckOfTier(t) === "hold").length),
      deck: (bay) => sumBay(bay, (row) => deckHeight.get(slotKey(bay, row, 0)) ?? 0),
    },
    Math.min(1, (0.97 * holdTeu) / Math.max(1, demandTeu)),
  );
  const wanted = (bay: number, tier: number) =>
    deckOfTier(tier) === "deck"
      ? zones.deck(bay, (pod) => short.count(pod) + 2 * long.count(pod))
      : zones.hold(bay);

  /** What the cell may take: the unit's weight limit and latest port, from what carries it. */
  const above = (bay: number, row: number, tier: number, isLong: boolean) => {
    const own = at.get(slotKey(bay, row, tier - 2));
    const under = supports(bay, row, tier);
    if (sectionIndex(bay, row, tier) === 0 || under.length === 0)
      return { limit: Number.POSITIVE_INFINITY, maxPod: Number.POSITIVE_INFINITY };
    const maxPod = Math.min(...under.map((c) => c.podIdx));
    if (own) return { limit: own.reefer ? tolerated(own.unit.kg) : own.unit.kg, maxPod };
    const kgs = under.map((c) => c.unit.kg);
    return { limit: isLong ? kgs.reduce((a, b) => a + b, 0) : Math.min(...kgs), maxPod };
  };

  const allTiers = [
    ...new Set([...vessel.bays.values()].flatMap((m) => [...m.values()].flat())),
  ].sort((a, b) => a - b);
  const put = (c: Candidate, bay: number, row: number, tier: number) => {
    at.set(slotKey(bay, row, tier), c);
    placed.push({ pos: isoPosition(bay, row, tier), c, bay, row, tier });
  };
  /** Extra deck tiers allowed on top of the planned height, for the top-up passes. */
  let extra = 0;
  const tall = (bay: number, row: number, tier: number) =>
    deckOfTier(tier) !== "deck" ||
    sectionIndex(bay, row, tier) < (deckHeight.get(slotKey(bay, row, 0)) ?? 0) + extra;

  // Pass 0 stows by plan; if units are left (cell geometry, weight limits), top-up passes let the
  // deck stacks grow by a tier and place the rest wherever the same rules allow.
  for (extra = 0; extra <= 3 && (extra === 0 || long.size + short.size > 0); extra++)
    for (const tier of allTiers) {
      for (const row of rowNos) {
        // 40' / 45' first (even bays), then 20' in what is left (odd bays)
        for (const bay of bayNos.filter((b) => b % 2 === 0)) {
          if (!tiersOf(bay, row).includes(tier) || long.size === 0 || !tall(bay, row, tier))
            continue;
          const pod = wanted(bay, tier);
          const demandLong = 2 * (long.count(pod) || long.size);
          const demandShort = short.count(pod) || short.size;
          if (extra === 0 && !rng.chance(demandLong / (demandLong + demandShort))) continue;
          if (foot.has(slotKey(bay - 1, row, tier)) || foot.has(slotKey(bay + 1, row, tier)))
            continue;
          if (!supported(bay, row, tier)) continue;
          const { limit, maxPod } = above(bay, row, tier, true);
          const c = long.pick(
            pod,
            vessel.plugs.has(slotKey(bay, row, tier)),
            limit,
            maxPod,
            extra === 3,
          );
          if (!c) continue;
          foot.add(slotKey(bay - 1, row, tier));
          foot.add(slotKey(bay + 1, row, tier));
          put(c, bay, row, tier);
        }
        for (const bay of bayNos.filter((b) => b % 2 === 1)) {
          if (!tiersOf(bay, row).includes(tier) || short.size === 0 || !tall(bay, row, tier))
            continue;
          if (foot.has(slotKey(bay, row, tier)) || !supported(bay, row, tier)) continue;
          const { limit, maxPod } = above(bay, row, tier, false);
          const c = short.pick(
            wanted(bay, tier),
            vessel.plugs.has(slotKey(bay, row, tier)),
            limit,
            maxPod,
            extra === 3,
          );
          if (!c) continue;
          foot.add(slotKey(bay, row, tier));
          put(c, bay, row, tier);
        }
      }
    }
  placed.sort((a, b) => a.bay - b.bay || a.row - b.row || a.tier - b.tier);
  return placed;
}

const pad = (n: number, w: number) => String(n).padStart(w, "0");
export const isoPosition = (bay: number, row: number, tier: number) =>
  `${pad(bay, 3)}${pad(row, 2)}${pad(tier, 2)}`;
