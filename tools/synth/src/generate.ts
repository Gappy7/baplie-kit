import {
  checkDigit,
  type DangerousGood,
  type DateValue,
  deckOfTier,
  decodeSizeType,
  type Equipment,
  type Length,
  type PartyRef,
  type SourceSpan,
  type StowageLocation,
  type StowagePlan,
} from "@baplie-kit/core";
import { BUILTIN_LOOPS, candidatePorts, type PortsSource } from "./ports.js";
import { Rng } from "./prng.js";
import { buildVessel, imoFromStem, slotKey, type Vessel, vesselForTeu } from "./vessel.js";

export type SynthVersion = "3.1" | "2.2.1";

export interface CargoMix {
  /** Shares of units (not TEU) by length; normalised. */
  s20: number;
  s40: number;
  s45: number;
}

export interface GenerateOptions {
  version?: SynthVersion;
  seed?: number;
  /** Target load in TEU. Default 1000, or `vessel.teu * fill` when a vessel is given. */
  teu?: number;
  /** Fill of the vessel (0–1), default 0.85. Sizes the vessel when none is given. */
  fill?: number;
  vessel?: Vessel;
  /** Name of a generated vessel; default `SYNTH <capacity>`. */
  vesselName?: string;
  /** UN/LOCODEs in call order; the plan is made at `rotation[currentPort]`. */
  rotation?: string[];
  currentPort?: number;
  portsSource?: PortsSource;
  mix?: CargoMix;
  /** Fractions of units, 0–1. */
  reeferPct?: number;
  dgPct?: number;
  emptyPct?: number;
  oogPct?: number;
}

export interface Resolved {
  version: SynthVersion;
  seed: number;
  teu: number;
  fill: number;
  rotation: string[];
  currentPort: number;
  mix: CargoMix;
  reeferPct: number;
  dgPct: number;
  emptyPct: number;
  oogPct: number;
}

export interface Unit {
  id: string;
  position: string;
  sizeType: string;
  lengthFt: number;
  full: boolean;
  /** VGM for full units, tare for empties. */
  kg: number;
  pol: string;
  pod: string;
  operator: string;
  reeferTemp?: number;
  dg?: DgEntry;
  oog?: { height: number; right?: number; left?: number };
}

export interface GroundTruth {
  synthetic: true;
  generator: string;
  options: Resolved;
  vessel: { name: string; imo: string; slotsTeu: number; bays: number };
  totals: { units: number; teu: number; reefers: number; dg: number; empties: number; oog: number };
  units: Unit[];
}

export interface Generated {
  plan: StowagePlan;
  truth: GroundTruth;
  vessel: Vessel;
}

export interface DgEntry {
  imdgClass: string;
  unNumber: string;
  name: string;
  packingGroup?: string;
}

const DG_TABLE: readonly DgEntry[] = [
  { imdgClass: "3", unNumber: "1263", name: "PAINT", packingGroup: "2" },
  { imdgClass: "3", unNumber: "1203", name: "GASOLINE", packingGroup: "2" },
  { imdgClass: "8", unNumber: "1789", name: "HYDROCHLORIC ACID", packingGroup: "2" },
  { imdgClass: "8", unNumber: "1760", name: "CORROSIVE LIQUID, N.O.S.", packingGroup: "2" },
  {
    imdgClass: "9",
    unNumber: "3082",
    name: "ENVIRONMENTALLY HAZARDOUS SUBSTANCE, LIQUID, N.O.S.",
    packingGroup: "3",
  },
  {
    imdgClass: "9",
    unNumber: "3077",
    name: "ENVIRONMENTALLY HAZARDOUS SUBSTANCE, SOLID, N.O.S.",
    packingGroup: "3",
  },
  { imdgClass: "6.1", unNumber: "1593", name: "DICHLOROMETHANE", packingGroup: "3" },
  {
    imdgClass: "4.1",
    unNumber: "1325",
    name: "FLAMMABLE SOLID, ORGANIC, N.O.S.",
    packingGroup: "2",
  },
  { imdgClass: "5.1", unNumber: "1479", name: "OXIDIZING SOLID, N.O.S.", packingGroup: "2" },
  { imdgClass: "2.1", unNumber: "1950", name: "AEROSOLS" },
];

/** Invented owner prefixes (category U): ids cannot belong to real equipment owners. */
const OWNER_PREFIXES = ["SYNU", "KITU", "DMYU", "TSTU", "GENU"] as const;
/**
 * Fictional operator codes and the share of units each carries. None is in the SMDG Liner Code
 * List (checked when the list changes), so no real company appears in generated plans;
 * `loadRefdata` adds them to the liner list so validation stays clean.
 */
export const SYNTH_OPERATORS = [
  ["XKA", 30],
  ["XKB", 25],
  ["XKC", 20],
  ["XKD", 8],
  ["XKE", 8],
  ["XKF", 4],
  ["XKG", 3],
  ["XKH", 1],
  ["XKJ", 1],
] as const;
const REEFER_TEMPS = [-25, -18, -18, -18, 0, 2, 4, 5.5, 12] as const;

export const DEFAULT_MIX: CargoMix = { s20: 0.35, s40: 0.6, s45: 0.05 };

const noSpan: SourceSpan = { segmentIndex: 0, segmentCount: 0, line: 0, column: 0 };
const pad = (n: number, w: number) => String(n).padStart(w, "0");
export const isoPosition = (bay: number, row: number, tier: number) =>
  `${pad(bay, 3)}${pad(row, 2)}${pad(tier, 2)}`;

function resolve(o: GenerateOptions, vessel: Vessel | undefined, rng: Rng): Resolved {
  const fill = o.fill ?? 0.85;
  const teu = o.teu ?? (vessel ? Math.round(vessel.teu * fill) : 1000);
  const ports = candidatePorts(o.portsSource ?? "builtin");
  let rotation = o.rotation;
  if (!rotation) {
    const loop = rng.pick(BUILTIN_LOOPS).filter((p) => ports.includes(p));
    rotation = loop.length >= 4 ? [...loop] : rng.shuffle([...ports]).slice(0, 8);
  }
  if (rotation.length < 2) throw new Error("rotation needs at least 2 ports");
  const currentPort =
    o.currentPort ?? Math.min(rotation.length - 2, Math.max(0, Math.floor(rotation.length / 3)));
  const mix = o.mix ?? DEFAULT_MIX;
  const total = mix.s20 + mix.s40 + mix.s45;
  return {
    version: o.version ?? "3.1",
    seed: o.seed ?? 1,
    teu,
    fill,
    rotation,
    currentPort,
    mix: { s20: mix.s20 / total, s40: mix.s40 / total, s45: mix.s45 / total },
    reeferPct: o.reeferPct ?? 0.08,
    dgPct: o.dgPct ?? 0.04,
    emptyPct: o.emptyPct ?? 0.07,
    oogPct: o.oogPct ?? 0.005,
  };
}

interface Candidate {
  unit: Omit<Unit, "position">;
  podIdx: number;
  reefer: boolean;
}

function makeId(rng: Rng, used: Set<string>): string {
  for (;;) {
    const stem = `${rng.pick(OWNER_PREFIXES)}${pad(rng.int(0, 999999), 6)}`;
    if (used.has(stem)) continue;
    used.add(stem);
    return `${stem}${checkDigit(stem) ?? 0}`;
  }
}

function makeCandidates(r: Resolved, rng: Rng): Candidate[] {
  const unitTeu = r.mix.s20 + 2 * (r.mix.s40 + r.mix.s45);
  const n = Math.max(1, Math.round(r.teu / unitTeu));
  const used = new Set<string>();
  const dep = r.rotation[r.currentPort] as string;
  const earlier = r.rotation.slice(0, r.currentPort);
  const later = r.rotation.slice(r.currentPort + 1);
  const out: Candidate[] = [];
  for (let i = 0; i < n; i++) {
    const len = rng.weighted([
      [20, r.mix.s20],
      [40, r.mix.s40],
      [45, r.mix.s45],
    ] as const);
    const empty = rng.chance(r.emptyPct);
    const reefer = !empty && rng.chance(r.reeferPct);
    const oog = !empty && !reefer && len === 40 && rng.chance(r.oogPct / Math.max(0.01, r.mix.s40));
    const dg = !empty && !reefer && !oog && rng.chance(r.dgPct);
    let sizeType: string;
    if (len === 20) sizeType = reefer ? "22R1" : "22G1";
    else if (len === 45) sizeType = reefer ? "L5R1" : "L5G1";
    else sizeType = reefer ? "45R1" : oog ? "42U1" : rng.chance(0.55) ? "45G1" : "42G1";
    const tare = len === 20 ? 2200 : len === 40 ? 3800 : 4800;
    const kg = empty
      ? tare + (reefer ? 0 : rng.int(-100, 150))
      : Math.round(
          Math.max(
            len === 20 ? 4000 : 6000,
            Math.min(len === 20 ? 24000 : 28500, rng.normal(len === 20 ? 14000 : 17500, 5500)),
          ) / 10,
        ) * 10;
    const pod = rng.pick(later);
    const pol = rng.chance(0.6) || earlier.length === 0 ? dep : rng.pick(earlier);
    const unit: Omit<Unit, "position"> = {
      id: makeId(rng, used),
      sizeType,
      lengthFt: len === 45 ? 45 : len,
      full: !empty,
      kg,
      pol,
      pod,
      operator: rng.weighted(SYNTH_OPERATORS),
    };
    if (reefer) unit.reeferTemp = rng.pick(REEFER_TEMPS);
    if (dg) unit.dg = rng.pick(DG_TABLE);
    if (oog) {
      unit.oog = { height: rng.int(1, 6) * 10 };
      if (rng.chance(0.3)) unit.oog.right = rng.int(1, 4) * 5;
      if (rng.chance(0.3)) unit.oog.left = rng.int(1, 4) * 5;
    }
    out.push({ unit, podIdx: later.indexOf(pod), reefer });
  }
  return out;
}

/** Latest discharge first, heavy first: bottom layers get them. */
const byStowage = (a: Candidate, b: Candidate) =>
  b.podIdx - a.podIdx || b.unit.kg - a.unit.kg || (a.unit.id < b.unit.id ? -1 : 1);

class Pool {
  reefer: Candidate[] = [];
  other: Candidate[] = [];
  constructor(list: Candidate[]) {
    list.sort(byStowage);
    for (const c of list) (c.reefer ? this.reefer : this.other).push(c);
    this.reefer.reverse();
    this.other.reverse();
  }
  get size() {
    return this.reefer.length + this.other.length;
  }
  take(plug: boolean): Candidate | undefined {
    return (plug ? this.reefer.pop() : undefined) ?? this.other.pop();
  }
}

/** Heuristic stowage: layer by layer, POD-ordered, heavy below light, 20' odd / 40' even bays. */
interface Placed {
  pos: string;
  c: Candidate;
  bay: number;
  row: number;
  tier: number;
}
function stow(vessel: Vessel, cands: Candidate[], rng: Rng): Placed[] {
  const short = new Pool(cands.filter((c) => c.unit.lengthFt === 20));
  const long = new Pool(cands.filter((c) => c.unit.lengthFt > 20));
  const listed = new Set<string>();
  const foot = new Set<string>(); // 20' footprints (odd bays)
  const placed: Placed[] = [];
  const bayNos = [...vessel.bays.keys()].sort((a, b) => a - b);
  const rowNos = [...new Set([...vessel.bays.values()].flatMap((m) => [...m.keys()]))].sort(
    (a, b) => a - b,
  );
  const tiersOf = (bay: number, row: number) => vessel.bays.get(bay)?.get(row) ?? [];
  const bottom = (bay: number, row: number, tier: number) => {
    const sec = deckOfTier(tier);
    return !tiersOf(bay, row).some((t) => t < tier && deckOfTier(t) === sec);
  };
  const supported = (bay: number, row: number, tier: number) =>
    bottom(bay, row, tier) ||
    [bay - 1, bay, bay + 1].some((b) => listed.has(slotKey(b, row, tier - 2)));
  const allTiers = [
    ...new Set([...vessel.bays.values()].flatMap((m) => [...m.values()].flat())),
  ].sort((a, b) => a - b);
  for (const tier of allTiers) {
    for (const row of rowNos) {
      // 40' / 45' first (even bays), then 20' in what is left (odd bays)
      for (const bay of bayNos.filter((b) => b % 2 === 0)) {
        if (!tiersOf(bay, row).includes(tier) || long.size === 0) continue;
        const demandLong = 2 * long.size;
        const p = demandLong / (demandLong + short.size);
        if (!rng.chance(p)) continue;
        if (foot.has(slotKey(bay - 1, row, tier)) || foot.has(slotKey(bay + 1, row, tier)))
          continue;
        if (!supported(bay, row, tier)) continue;
        const c = long.take(vessel.plugs.has(slotKey(bay, row, tier)));
        if (!c) continue;
        foot.add(slotKey(bay - 1, row, tier));
        foot.add(slotKey(bay + 1, row, tier));
        listed.add(slotKey(bay, row, tier));
        placed.push({ pos: isoPosition(bay, row, tier), c, bay, row, tier });
      }
      for (const bay of bayNos.filter((b) => b % 2 === 1)) {
        if (!tiersOf(bay, row).includes(tier) || short.size === 0) continue;
        if (foot.has(slotKey(bay, row, tier)) || !supported(bay, row, tier)) continue;
        const c = short.take(vessel.plugs.has(slotKey(bay, row, tier)));
        if (!c) continue;
        foot.add(slotKey(bay, row, tier));
        listed.add(slotKey(bay, row, tier));
        placed.push({ pos: isoPosition(bay, row, tier), c, bay, row, tier });
      }
    }
  }
  placed.sort((a, b) => a.bay - b.bay || a.row - b.row || a.tier - b.tier);
  return placed;
}

/** Calendar helpers on UTC; no clock is read. */
function startDate(seed: number): number {
  return Date.UTC(2026, 0, 5, 6, 0) + (seed % 300) * 86400000;
}
const d2 = (n: number) => pad(n, 2);
export function dateValue(ms: number, version: SynthVersion): DateValue {
  const d = new Date(ms);
  const yy = d2(d.getUTCFullYear() % 100);
  const rest = `${d2(d.getUTCMonth() + 1)}${d2(d.getUTCDate())}${d2(d.getUTCHours())}${d2(d.getUTCMinutes())}`;
  if (version === "2.2.1") return { raw: `${yy}${rest}`, format: "201" };
  return {
    raw: `${d.getUTCFullYear()}${rest}`,
    format: "203",
    iso: `${d.getUTCFullYear()}-${d2(d.getUTCMonth() + 1)}-${d2(d.getUTCDate())}T${d2(d.getUTCHours())}:${d2(d.getUTCMinutes())}`,
  };
}

const partyOf = (code: string, v3: boolean): PartyRef =>
  v3 ? { code, list: "LINES", agency: "306" } : { code, list: "172", agency: "ZZZ" };

function toEquipment(u: Unit, v3: boolean): Equipment {
  const info = decodeSizeType(u.sizeType);
  const e: Equipment = {
    idKind: "iso6346",
    kind: "CN",
    sizeTypePartial: false,
    weights: u.full ? { vgmKg: u.kg } : { grossKg: u.kg },
    ports: { other: [], loading: { unlocode: u.pol }, discharge: { unlocode: u.pod } },
    dangerousGoods: [],
    handling: [],
    attributes: [],
    bookingRefs: [],
    freeTexts: [],
    attached: [],
    id: u.id,
    sizeType: u.sizeType,
    fullEmpty: u.full ? "full" : "empty",
    source: noSpan,
  };
  if (v3) e.idList = "6346";
  if (info?.lengthFt !== undefined) e.lengthFt = info.lengthFt;
  e.heightCode = info?.heightCode ?? u.sizeType.charAt(1);
  if (info?.typeGroup !== undefined) e.typeGroup = info.typeGroup;
  const op = partyOf(u.operator, v3);
  if (v3) e.operator = op;
  else e.extensions = { parties: [{ qualifier: "CA", party: op, contacts: [] }] };
  if (u.reeferTemp !== undefined) {
    const s = { setTemp: { value: u.reeferTemp, unit: "CEL" as const } };
    e.reefer = { active: true, schedule: [s], ...s };
  }
  if (u.dg) e.dangerousGoods = [dgOf(u.dg, v3, u.kg)];
  if (u.oog) {
    const L = (value: number): Length => ({ value, unit: "CMT" });
    e.oog = { height: L(u.oog.height) };
    if (u.oog.right) e.oog.right = L(u.oog.right);
    if (u.oog.left) e.oog.left = L(u.oog.left);
  }
  return e;
}

function dgOf(d: DgEntry, v3: boolean, _kg: number): DangerousGood {
  const g: DangerousGood = {
    regulation: "IMD",
    imdgClass: d.imdgClass,
    unNumber: d.unNumber,
    subsidiaryRisks: [],
    segregationGroups: [],
    specialHazards: [],
    measurements: [],
    contacts: [],
    properShippingName: d.name,
  };
  if (d.packingGroup) g.packingGroup = d.packingGroup;
  if (v3) g.amendment = "36-12";
  else g.netWeightKg = DG_NET_KG;
  return g;
}
/** v2 FTX+AAD carries a net weight; the generator states a fixed nominal one. */
export const DG_NET_KG = 1000;

export function generate(options: GenerateOptions = {}): Generated {
  const rng = new Rng(options.seed ?? 1);
  const r = resolve(options, options.vessel, rng);
  const v3 = r.version === "3.1";
  const vessel =
    options.vessel ??
    buildVessel({
      ...vesselForTeu(r.teu, r.fill),
      imo: imoFromStem(`9999${pad(r.seed % 100, 2)}`),
      ...(options.vesselName ? { name: options.vesselName } : {}),
    });
  const cands = makeCandidates(r, rng);
  const placed = stow(vessel, cands, rng);
  const dep = r.rotation[r.currentPort] as string;
  const next = r.rotation[r.currentPort + 1] as string;
  const units: Unit[] = placed.map(({ pos, c }) => ({ ...c.unit, position: pos }));

  const t0 = startDate(r.seed);
  const etd = t0 + 3600000;
  const eta = etd + (1 + (r.seed % 3)) * 86400000 + 5 * 3600000;
  const locations: StowageLocation[] = placed.map(({ pos, bay, row, tier }, i) => {
    const loc: StowageLocation = {
      position: {
        raw: pos,
        scheme: "iso9711",
        bay,
        row,
        tier,
        iso9711: pos,
        deck: deckOfTier(tier),
      },
      status: "occupied",
      equipment: [toEquipment(units[i] as Unit, v3)],
      source: noSpan,
      sourceGroups: [],
    };
    if (v3) loc.declaredCount = 1;
    return loc;
  });
  const pref = `SYN${pad(r.seed % 100000, 5)}`;
  const operator = partyOf("XKA", v3);
  const plan: StowagePlan = {
    meta: {
      bapliVersion: v3 ? "3.1" : "2.2.1",
      family: v3 ? "v3" : "v2",
      directory: v3 ? "D13B" : "D95B",
      associationCode: v3 ? "SMDG31" : "SMDG22",
      scope: v3 ? "full" : "unknown",
      stage: v3 ? "final" : "unknown",
      interchange: {
        sender: "SYNTHSENDER",
        recipient: "SYNTHRECIPIENT",
        controlRef: `${pref}IC`,
        charset: "UNOA",
      },
      messageRef: `${pref}M`,
    },
    voyage: {
      vessel: { name: vessel.name, imo: vessel.imo, operator },
      voyageNumber: `S${pad(r.seed % 1000, 3)}W`,
      loadingVoyage: `S${pad(r.seed % 1000, 3)}E`,
      portOfDeparture: { unlocode: dep },
      nextPortOfCall: { unlocode: next },
      dates: { atd: dateValue(etd, r.version), eta: dateValue(eta, r.version) },
    },
    locations,
    source: noSpan,
    extensions: {
      documentNumber: `${pref}M`,
      messageDate: dateValue(t0, r.version),
      ...(v3 ? {} : { messageFunction: "9" }),
    },
  };
  let teu = 0;
  for (const u of units) teu += u.lengthFt === 20 ? 1 : 2;
  const truth: GroundTruth = {
    synthetic: true,
    generator: "baplie-kit/synth",
    options: r,
    vessel: { name: vessel.name, imo: vessel.imo, slotsTeu: vessel.teu, bays: vessel.bays.size },
    totals: {
      units: units.length,
      teu,
      reefers: units.filter((u) => u.reeferTemp !== undefined).length,
      dg: units.filter((u) => u.dg).length,
      empties: units.filter((u) => !u.full).length,
      oog: units.filter((u) => u.oog).length,
    },
    units,
  };
  return { plan, truth, vessel };
}
