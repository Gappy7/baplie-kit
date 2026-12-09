import {
  checkDigit,
  type Equipment,
  type StowageLocation,
  type StowagePlan,
} from "@baplie-kit/core";
import type { Generated, SynthVersion } from "./generate.js";
import { Rng } from "./prng.js";
import { planSegments, type Seg, serializeSegments } from "./write.js";

export type Requirement = "unlocode" | "liners" | "terminals" | "imdg";

export interface MutationTarget {
  position?: string;
  equipmentId?: string;
}

export interface ExpectedFinding extends MutationTarget {
  ruleId: string;
}

export interface Mutator {
  /** Directory name under fixtures/mutations: the primary rule id. */
  id: string;
  /** Rules that must fire. */
  rules: readonly string[];
  /** Knock-on rules tolerated (not counted as unexpected). */
  allow?: readonly string[];
  versions: readonly SynthVersion[];
  /** Reference data the rules need; the case is skipped when it is not loaded. */
  requires?: readonly Requirement[];
  describe: string;
  /** Edit the (cloned) plan in place; `undefined` = no suitable place in this plan. */
  plan?(plan: StowagePlan, rng: Rng): MutationTarget | undefined;
  /** Edit the segments (after the plan was written); `undefined` = not applicable. */
  segments?(segs: Seg[], rng: Rng): MutationTarget | undefined;
}

export interface Mutation {
  mutator: Mutator;
  text: string;
  expected: ExpectedFinding[];
}

// ---------------------------------------------------------------- helpers

const key = (bay: number, row: number, tier: number) => `${bay}:${row}:${tier}`;
const pad = (n: number, w: number) => String(n).padStart(w, "0");

interface U {
  loc: StowageLocation;
  e: Equipment;
}
const units = (plan: StowagePlan): U[] =>
  plan.locations.flatMap((loc) => loc.equipment.map((e) => ({ loc, e })));
const where = (u: U): MutationTarget => ({
  position: u.loc.position.iso9711 ?? u.loc.position.raw,
  ...(u.e.id !== undefined ? { equipmentId: u.e.id } : {}),
});
const full = (u: U) => u.e.fullEmpty === "full";
const isReefer = (u: U) => u.e.reefer?.active === true;
const dry = (u: U) => full(u) && !isReefer(u) && u.e.dangerousGoods.length === 0 && !u.e.oog;

function pickOne<T>(rng: Rng, list: T[]): T | undefined {
  return list.length === 0 ? undefined : rng.pick(list);
}

function listed(plan: StowagePlan): Set<string> {
  const s = new Set<string>();
  for (const l of plan.locations) {
    const { bay, row, tier } = l.position;
    if (l.equipment.length > 0) s.add(key(bay as number, row as number, tier as number));
  }
  return s;
}

function setPos(loc: StowageLocation, bay: number, row: number, tier: number): void {
  const raw = `${pad(bay, 3)}${pad(row, 2)}${pad(tier, 2)}`;
  loc.position = {
    ...loc.position,
    raw,
    iso9711: raw,
    bay,
    row,
    tier,
    deck: tier >= 82 ? "deck" : tier < 72 ? "hold" : "unknown",
  };
}

function allIds(plan: StowagePlan): Set<string> {
  return new Set(units(plan).flatMap((u) => (u.e.id ? [u.e.id] : [])));
}
function freshId(plan: StowagePlan, rng: Rng): string {
  const used = allIds(plan);
  for (;;) {
    const stem = `SYNU${pad(rng.int(0, 999999), 6)}`;
    const id = `${stem}${checkDigit(stem) ?? 0}`;
    if (!used.has(id)) return id;
  }
}

/** Units that are the top of their stack (nothing listed above in the bay or its neighbours). */
function tops(plan: StowagePlan): U[] {
  const l = listed(plan);
  return units(plan).filter((u) => {
    const { bay, row, tier } = u.loc.position as { bay: number; row: number; tier: number };
    return ![bay - 1, bay, bay + 1].some((b) => l.has(key(b, row, tier + 2)));
  });
}

const dep = (plan: StowagePlan) => plan.voyage.portOfDeparture?.unlocode;

// ---------------------------------------------------------------- mutators

export const MUTATORS: readonly Mutator[] = [
  {
    id: "BPL-EQD-001",
    rules: ["BPL-EQD-001"],
    versions: ["3.1", "2.2.1"],
    describe: "ISO 6346 check digit flipped",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan));
      if (!u?.e.id) return undefined;
      u.e.id = u.e.id.slice(0, 10) + String((Number(u.e.id.charAt(10)) + rng.int(1, 9)) % 10);
      return where(u);
    },
  },
  {
    id: "BPL-EQD-002",
    rules: ["BPL-EQD-002"],
    allow: ["BPL-EQD-001"],
    versions: ["3.1"],
    describe: "ISO 6346 category letter invalid (X instead of U)",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan));
      if (!u?.e.id) return undefined;
      const stem = `${u.e.id.slice(0, 3)}X${u.e.id.slice(4, 10)}`;
      u.e.id = `${stem}${checkDigit(stem) ?? 0}`;
      return where(u);
    },
  },
  {
    id: "BPL-EQD-003",
    rules: ["BPL-EQD-003"],
    versions: ["3.1", "2.2.1"],
    describe: "equipment id missing on an occupied full container",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan).filter(full));
      if (!u) return undefined;
      const t = where(u);
      delete u.e.id;
      return { position: t.position };
    },
  },
  {
    id: "BPL-EQD-004",
    rules: ["BPL-EQD-004"],
    versions: ["3.1", "2.2.1"],
    describe: "size-type code malformed (three characters)",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan).filter(dry));
      if (!u?.e.sizeType) return undefined;
      u.e.sizeType = u.e.sizeType.slice(0, 3);
      return where(u);
    },
  },
  {
    id: "BPL-EQD-005",
    rules: ["BPL-EQD-005"],
    versions: ["3.1", "2.2.1"],
    describe: "temperature data on a dry (non-reefer) size-type",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan).filter(dry));
      if (!u) return undefined;
      const s = { setTemp: { value: -18, unit: "CEL" as const } };
      u.e.reefer = { active: true, schedule: [s], ...s };
      return where(u);
    },
  },
  {
    id: "BPL-EQD-006",
    rules: ["BPL-EQD-006"],
    versions: ["3.1", "2.2.1"],
    describe: "full/empty indicator missing",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan).filter(dry));
      if (!u) return undefined;
      delete u.e.fullEmpty;
      return where(u);
    },
  },
  {
    id: "BPL-EQD-007",
    rules: ["BPL-EQD-007"],
    versions: ["3.1"],
    requires: ["liners"],
    describe: "operator code not in the SMDG Liner Code List",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan));
      if (!u?.e.operator) return undefined;
      u.e.operator = { ...u.e.operator, code: "QZQ" };
      return where(u);
    },
  },
  {
    id: "BPL-HDR-001",
    rules: ["BPL-HDR-001"],
    versions: ["3.1", "2.2.1"],
    describe: "vessel identification missing",
    plan(plan) {
      delete plan.voyage.vessel.name;
      delete plan.voyage.vessel.imo;
      delete plan.voyage.vessel.callSign;
      return {};
    },
  },
  {
    id: "BPL-HDR-002",
    rules: ["BPL-HDR-002"],
    versions: ["3.1", "2.2.1"],
    describe: "IMO number check digit wrong",
    plan(plan, rng) {
      const imo = plan.voyage.vessel.imo;
      if (!imo) return undefined;
      plan.voyage.vessel.imo =
        imo.slice(0, 6) + String((Number(imo.charAt(6)) + rng.int(1, 9)) % 10);
      return {};
    },
  },
  {
    id: "BPL-HDR-003",
    rules: ["BPL-HDR-003"],
    versions: ["3.1", "2.2.1"],
    requires: ["unlocode"],
    describe: "next port of call is not a UN/LOCODE",
    plan(plan) {
      if (!plan.voyage.nextPortOfCall) return undefined;
      plan.voyage.nextPortOfCall = { unlocode: "QQQQQ" };
      return {};
    },
  },
  {
    id: "BPL-HDR-004",
    rules: ["BPL-HDR-004"],
    versions: ["3.1", "2.2.1"],
    requires: ["terminals"],
    describe: "departure terminal not in the SMDG Terminal Code List",
    plan(plan) {
      if (!plan.voyage.portOfDeparture) return undefined;
      plan.voyage.portOfDeparture.terminal = "ZZZZ9";
      return {};
    },
  },
  {
    id: "BPL-HDR-005",
    rules: ["BPL-HDR-005"],
    versions: ["3.1", "2.2.1"],
    describe: "impossible date (month 13)",
    plan(plan) {
      const d = plan.voyage.dates.eta;
      if (!d) return undefined;
      const at = d.raw.length === 12 ? 4 : 2;
      plan.voyage.dates.eta = {
        raw: `${d.raw.slice(0, at)}13${d.raw.slice(at + 2)}`,
        ...(d.format ? { format: d.format } : {}),
      };
      return {};
    },
  },
  {
    id: "BPL-POS-002",
    rules: ["BPL-POS-002"],
    versions: ["3.1", "2.2.1"],
    describe: "two units declared in the same cell",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan));
      if (!u) return undefined;
      const copy = structuredClone(u.loc);
      const e = copy.equipment[0] as Equipment;
      e.id = freshId(plan, rng);
      plan.locations.splice(plan.locations.indexOf(u.loc) + 1, 0, copy);
      return { position: u.loc.position.iso9711 as string };
    },
  },
  {
    id: "BPL-POS-003",
    rules: ["BPL-POS-003"],
    versions: ["3.1", "2.2.1"],
    describe: "40' unit in an odd bay",
    plan(plan, rng) {
      const l = listed(plan);
      const cands = tops(plan).filter(
        (u) => (u.e.lengthFt ?? 0) >= 40 && u.loc.equipment.length === 1,
      );
      const u = pickOne(
        rng,
        cands.filter((c) => {
          const { bay, row, tier } = c.loc.position as { bay: number; row: number; tier: number };
          return !l.has(key(bay + 1, row, tier));
        }),
      );
      if (!u) return undefined;
      const { bay, row, tier } = u.loc.position as { bay: number; row: number; tier: number };
      setPos(u.loc, bay + 1, row, tier);
      return where(u);
    },
  },
  {
    id: "BPL-POS-004",
    rules: ["BPL-POS-004"],
    versions: ["3.1", "2.2.1"],
    describe: "40' unit overlapping an occupied 20' position",
    plan(plan, rng) {
      const l = listed(plan);
      const longs = units(plan).filter((u) => (u.e.lengthFt ?? 0) >= 40 && !u.e.oog);
      const donor = pickOne(rng, longs);
      const twenties = tops(plan).filter(
        (u) => u.e.lengthFt === 20 && u.loc.position.bay !== undefined,
      );
      for (const t of rng.shuffle(twenties)) {
        const { bay, row, tier } = t.loc.position as { bay: number; row: number; tier: number };
        for (const b of [bay - 1, bay + 1]) {
          if (b < 2 || l.has(key(b, row, tier)) || !donor) continue;
          if (
            ![b - 1, b, b + 1].some((x) => x !== bay && l.has(key(x, row, tier - 2))) &&
            !l.has(key(bay, row, tier - 2)) &&
            tier !== 82 &&
            tier !== 2
          )
            continue;
          const copy = structuredClone(donor.loc);
          const e = copy.equipment[0] as Equipment;
          e.id = freshId(plan, rng);
          setPos(copy, b, row, tier);
          plan.locations.push(copy);
          plan.locations.sort((x, y) =>
            (x.position.iso9711 ?? "") < (y.position.iso9711 ?? "") ? -1 : 1,
          );
          return { position: copy.position.iso9711 as string, equipmentId: e.id };
        }
      }
      return undefined;
    },
  },
  {
    id: "BPL-POS-005",
    rules: ["BPL-POS-005"],
    allow: ["BPL-POS-006"],
    versions: ["3.1", "2.2.1"],
    describe: "odd tier number",
    plan(plan, rng) {
      const l = listed(plan);
      const u = pickOne(
        rng,
        tops(plan).filter((c) => {
          const { bay, row, tier } = c.loc.position as { bay: number; row: number; tier: number };
          return !l.has(key(bay, row, tier + 1)) && c.loc.equipment.length === 1;
        }),
      );
      if (!u) return undefined;
      const { bay, row, tier } = u.loc.position as { bay: number; row: number; tier: number };
      setPos(u.loc, bay, row, tier + 1);
      return where(u);
    },
  },
  {
    id: "BPL-POS-006",
    rules: ["BPL-POS-006"],
    versions: ["3.1", "2.2.1"],
    describe: "floating unit (gap of one tier below it)",
    plan(plan, rng) {
      const l = listed(plan);
      const u = pickOne(
        rng,
        tops(plan).filter((c) => {
          const { bay, row, tier } = c.loc.position as { bay: number; row: number; tier: number };
          const sameBay = plan.locations.some(
            (x) =>
              x.position.bay === bay &&
              x.position.row === row &&
              (x.position.tier as number) < tier &&
              x.equipment.length > 0 &&
              tier >= 82 === (x.position.tier as number) >= 82,
          );
          const target = [bay - 1, bay, bay + 1].some((b) => l.has(key(b, row, tier + 2)));
          const sup = [bay - 1, bay + 1].some((b) => l.has(key(b, row, tier)));
          return (
            sameBay &&
            !target &&
            !sup &&
            c.loc.equipment.length === 1 &&
            tier + 2 <= 98 &&
            (tier >= 82 || tier + 2 < 72)
          );
        }),
      );
      if (!u) return undefined;
      const { bay, row, tier } = u.loc.position as { bay: number; row: number; tier: number };
      setPos(u.loc, bay, row, tier + 2);
      return where(u);
    },
  },
  {
    id: "BPL-POS-007",
    rules: ["BPL-POS-007"],
    versions: ["3.1", "2.2.1"],
    describe: "same equipment id at two positions",
    plan(plan, rng) {
      const all = units(plan);
      const x = pickOne(rng, all);
      const y = pickOne(
        rng,
        all.filter((u) => u.loc !== x?.loc),
      );
      if (!x?.e.id || !y) return undefined;
      // POS-007 reports the later unit in message order
      const [first, b] =
        plan.locations.indexOf(x.loc) < plan.locations.indexOf(y.loc) ? [x, y] : [y, x];
      b.e.id = first.e.id as string;
      return where(b);
    },
  },
  {
    id: "BPL-POS-008",
    rules: ["BPL-POS-008"],
    versions: ["3.1"],
    describe: "blocked location that holds a unit",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan));
      if (!u) return undefined;
      u.loc.status = "blocked";
      return where(u);
    },
  },
  {
    id: "BPL-PRT-001",
    rules: ["BPL-PRT-001"],
    versions: ["3.1", "2.2.1"],
    describe: "port of discharge missing",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan));
      if (!u) return undefined;
      delete u.e.ports.discharge;
      return where(u);
    },
  },
  {
    id: "BPL-PRT-002",
    rules: ["BPL-PRT-002"],
    versions: ["3.1", "2.2.1"],
    requires: ["unlocode"],
    describe: "port of discharge is not a UN/LOCODE",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan));
      if (!u) return undefined;
      u.e.ports.discharge = { unlocode: "QQQQQ" };
      return where(u);
    },
  },
  {
    id: "BPL-PRT-003",
    rules: ["BPL-PRT-003"],
    versions: ["3.1", "2.2.1"],
    describe: "port of discharge equals the current port",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan));
      const d = dep(plan);
      if (!u || !d) return undefined;
      u.e.ports.discharge = { unlocode: d };
      return where(u);
    },
  },
  {
    id: "BPL-RFR-001",
    rules: ["BPL-RFR-001"],
    versions: ["3.1"],
    describe: "active reefer without set temperature",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan).filter(isReefer));
      if (!u?.e.reefer) return undefined;
      delete u.e.reefer.setTemp;
      u.e.reefer.schedule = [];
      return where(u);
    },
  },
  {
    id: "BPL-RFR-002",
    rules: ["BPL-RFR-002"],
    versions: ["3.1", "2.2.1"],
    describe: "reefer set temperature of 85 CEL",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan).filter(isReefer));
      if (!u?.e.reefer) return undefined;
      u.e.reefer.setTemp = { value: 85, unit: "CEL" };
      return where(u);
    },
  },
  {
    id: "BPL-RFR-003",
    rules: ["BPL-RFR-003"],
    versions: ["3.1", "2.2.1"],
    describe: "-25 FAH where Celsius was meant",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan).filter(isReefer));
      if (!u?.e.reefer) return undefined;
      u.e.reefer.setTemp = { value: -25, unit: "FAH" };
      return where(u);
    },
  },
  {
    id: "BPL-WGT-001",
    rules: ["BPL-WGT-001"],
    versions: ["3.1"],
    describe:
      "full container with a tare mass only (MEA is mandatory, so the gross is not omitted)",
    plan(plan, rng) {
      const d = dep(plan);
      const u = pickOne(
        rng,
        units(plan).filter((x) => dry(x) && x.e.ports.loading?.unlocode !== d),
      );
      if (!u) return undefined;
      u.e.weights = { tareKg: u.e.lengthFt === 20 ? 2200 : 3800 };
      return where(u);
    },
  },
  {
    id: "BPL-WGT-002",
    rules: ["BPL-WGT-002"],
    versions: ["3.1", "2.2.1"],
    describe: "verified mass of 45 000 kg",
    plan(plan, rng) {
      const u = pickOne(rng, units(plan).filter(full));
      if (!u) return undefined;
      u.e.weights = { vgmKg: 45000 };
      return where(u);
    },
  },
  {
    id: "BPL-WGT-003",
    rules: ["BPL-WGT-003"],
    versions: ["3.1"],
    describe: "full export container without VGM (gross weight only)",
    plan(plan, rng) {
      const d = dep(plan);
      const u = pickOne(
        rng,
        units(plan).filter((x) => full(x) && x.e.ports.loading?.unlocode === d),
      );
      if (!u?.e.weights.vgmKg) return undefined;
      u.e.weights = { grossKg: u.e.weights.vgmKg };
      return where(u);
    },
  },
  {
    id: "BPL-WGT-004",
    rules: ["BPL-WGT-004"],
    versions: ["3.1", "2.2.1"],
    describe: "gross weight 30 % above the VGM",
    plan(plan, rng) {
      const u = pickOne(
        rng,
        units(plan).filter((x) => full(x) && (x.e.weights.vgmKg ?? 99999) < 21000),
      );
      if (!u?.e.weights.vgmKg) return undefined;
      u.e.weights.grossKg = Math.round((u.e.weights.vgmKg * 1.3) / 10) * 10;
      return where(u);
    },
  },
  {
    id: "BPL-WGT-005",
    rules: ["BPL-WGT-005"],
    versions: ["3.1", "2.2.1"],
    describe: "empty container weighing 15 000 kg",
    plan(plan, rng) {
      const u = pickOne(
        rng,
        units(plan).filter((x) => x.e.fullEmpty === "empty"),
      );
      if (!u) return undefined;
      u.e.weights = { grossKg: 15000 };
      return where(u);
    },
  },
  {
    id: "BPL-WGT-006",
    rules: ["BPL-WGT-006"],
    versions: ["3.1", "2.2.1"],
    describe: "20 t unit stowed over a 5 t unit",
    plan(plan, rng) {
      const pairs: [U, U][] = [];
      const at = new Map(
        units(plan).map((u) => [
          key(
            u.loc.position.bay as number,
            u.loc.position.row as number,
            u.loc.position.tier as number,
          ),
          u,
        ]),
      );
      for (const [k, low] of at) {
        const [b, r, t] = k.split(":").map(Number) as [number, number, number];
        const up = at.get(key(b, r, t + 2));
        if (up && full(low) && full(up) && !isReefer(low) && !isReefer(up)) pairs.push([low, up]);
      }
      const p = pickOne(rng, pairs);
      if (!p) return undefined;
      p[0].e.weights = { vgmKg: 5000 };
      p[1].e.weights = { vgmKg: 20000 };
      return where(p[1]);
    },
  },
  {
    id: "BPL-DG-001",
    rules: ["BPL-DG-001"],
    versions: ["3.1", "2.2.1"],
    describe: "IMDG class 99",
    plan(plan, rng) {
      const u = pickOne(
        rng,
        units(plan).filter((x) => x.e.dangerousGoods.length > 0),
      );
      const g = u?.e.dangerousGoods[0];
      if (!u || !g) return undefined;
      g.imdgClass = "99";
      return where(u);
    },
  },
  {
    id: "BPL-DG-002",
    rules: ["BPL-DG-002"],
    versions: ["3.1", "2.2.1"],
    describe: "UN number with a letter",
    plan(plan, rng) {
      const u = pickOne(
        rng,
        units(plan).filter((x) => x.e.dangerousGoods.length > 0),
      );
      const g = u?.e.dangerousGoods[0];
      if (!u || !g) return undefined;
      g.unNumber = "12A4";
      return where(u);
    },
  },
  {
    id: "BPL-DG-005",
    rules: ["BPL-DG-005"],
    versions: ["3.1", "2.2.1"],
    describe: "radioactive material (class 7) on board",
    plan(plan, rng) {
      const u = pickOne(
        rng,
        units(plan).filter((x) => x.e.dangerousGoods.length > 0),
      );
      const g = u?.e.dangerousGoods[0];
      if (!u || !g) return undefined;
      g.imdgClass = "7";
      return where(u);
    },
  },
  {
    id: "BPL-SYN-002",
    rules: ["BPL-SYN-002"],
    versions: ["3.1", "2.2.1"],
    describe: "UNT segment count off by one",
    segments(segs) {
      const unt = segs.find((s) => s.tag === "UNT");
      if (!unt) return undefined;
      unt.elements[0] = [String(Number(unt.elements[0]?.[0]) + 1)];
      return {};
    },
  },
  {
    id: "BPL-SYN-003",
    rules: ["BPL-SYN-003"],
    versions: ["3.1", "2.2.1"],
    describe: "UNZ control reference differs from UNB",
    segments(segs) {
      const unz = segs.find((s) => s.tag === "UNZ");
      if (!unz) return undefined;
      unz.elements[1] = [`${unz.elements[1]?.[0] ?? ""}X`];
      return {};
    },
  },
  {
    id: "BPL-SYN-004",
    rules: ["BPL-SYN-004"],
    versions: ["3.1", "2.2.1"],
    describe: "UNT message reference differs from UNH",
    segments(segs) {
      const unt = segs.find((s) => s.tag === "UNT");
      if (!unt) return undefined;
      unt.elements[1] = [`${unt.elements[1]?.[0] ?? ""}X`];
      return {};
    },
  },
  {
    id: "BPL-SYN-005",
    rules: ["BPL-SYN-005"],
    versions: ["3.1", "2.2.1"],
    describe: "mandatory BGM segment missing",
    segments(segs) {
      const i = segs.findIndex((s) => s.tag === "BGM");
      if (i < 0) return undefined;
      segs.splice(i, 1);
      const unt = segs.find((s) => s.tag === "UNT");
      if (unt) unt.elements[0] = [String(Number(unt.elements[0]?.[0]) - 1)];
      return {};
    },
  },
];

/** Deterministic per (mutator, seed) so a case never changes when mutators are added. */
function caseRng(m: Mutator, seed: number): Rng {
  let h = seed >>> 0;
  for (const ch of m.id) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
  return new Rng(h);
}

/** Apply one mutator to a generated plan; `undefined` when the plan has no suitable place. */
export function mutate(g: Generated, m: Mutator, seed: number): Mutation | undefined {
  const rng = caseRng(m, seed);
  const plan = structuredClone(g.plan);
  let target: MutationTarget | undefined = {};
  if (m.plan) target = m.plan(plan, rng);
  if (!target) return undefined;
  const segs = planSegments(plan);
  if (m.segments) {
    target = m.segments(segs, rng);
    if (!target) return undefined;
  }
  return {
    mutator: m,
    text: serializeSegments(segs),
    expected: m.rules.map((ruleId) => ({ ruleId, ...target })),
  };
}

export interface MultiMutation {
  text: string;
  applied: { mutator: Mutator; expected: ExpectedFinding[] }[];
}

/**
 * Apply several plan-level mutators in sequence to one plan (the viewer's "issues" demo).
 * Segment-level mutators are not accepted: they would hide the cargo behind envelope errors.
 */
export function mutateMany(g: Generated, ms: readonly Mutator[], seed: number): MultiMutation {
  const plan = structuredClone(g.plan);
  const applied: MultiMutation["applied"] = [];
  for (const m of ms) {
    if (!m.plan || m.segments) throw new Error(`${m.id}: only plan-level mutators can be combined`);
    const target = m.plan(plan, caseRng(m, seed));
    if (target)
      applied.push({ mutator: m, expected: m.rules.map((ruleId) => ({ ruleId, ...target })) });
  }
  return { text: serializeSegments(planSegments(plan)), applied };
}
