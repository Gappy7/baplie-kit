import type { Equipment, StowageLocation, StowagePlan } from "@baplie-kit/core";

export interface UnitRow {
  loc: StowageLocation;
  eq: Equipment;
}

export const unitRows = (plan: StowagePlan): UnitRow[] =>
  plan.locations.flatMap((loc) => loc.equipment.map((eq) => ({ loc, eq })));

export const teuOf = (eq: Equipment): number =>
  eq.lengthFt === undefined ? 0 : eq.lengthFt <= 20 ? 1 : 2;

type Cell = string | number | boolean | undefined;

export const bay3 = (loc: StowageLocation) =>
  loc.position.bay === undefined ? undefined : String(loc.position.bay).padStart(3, "0");

/** Export columns. `undefined` renders as null (json) or empty (csv). */
export const FIELDS: Record<string, (r: UnitRow) => Cell> = {
  position: (r) => r.loc.position.iso9711 ?? r.loc.position.raw,
  bay: (r) => bay3(r.loc),
  row: (r) => r.loc.position.row,
  tier: (r) => r.loc.position.tier,
  deck: (r) => r.loc.position.deck,
  id: (r) => r.eq.id,
  kind: (r) => r.eq.kind,
  sizeType: (r) => r.eq.sizeType,
  lengthFt: (r) => r.eq.lengthFt,
  fullEmpty: (r) => r.eq.fullEmpty,
  operator: (r) => r.eq.operator?.code,
  pol: (r) => r.eq.ports.loading?.unlocode,
  pod: (r) => r.eq.ports.discharge?.unlocode,
  finalDestination: (r) => r.eq.ports.finalDestination?.unlocode,
  grossKg: (r) => r.eq.weights.grossKg,
  vgmKg: (r) => r.eq.weights.vgmKg,
  tareKg: (r) => r.eq.weights.tareKg,
  reefer: (r) => r.eq.reefer?.active === true,
  setTemp: (r) =>
    r.eq.reefer?.setTemp ? `${r.eq.reefer.setTemp.value} ${r.eq.reefer.setTemp.unit}` : undefined,
  dg: (r) => r.eq.dangerousGoods.length > 0,
  imdgClass: (r) =>
    r.eq.dangerousGoods
      .map((d) => d.imdgClass)
      .filter(Boolean)
      .join(";") || undefined,
  unNumber: (r) =>
    r.eq.dangerousGoods
      .map((d) => d.unNumber)
      .filter(Boolean)
      .join(";") || undefined,
  oog: (r) => r.eq.oog !== undefined,
};

export const DEFAULT_FIELDS = [
  "position",
  "id",
  "kind",
  "sizeType",
  "fullEmpty",
  "operator",
  "pol",
  "pod",
  "grossKg",
  "vgmKg",
  "reefer",
  "dg",
];

/** Summary keys, each yielding a printable group value. */
export const BY: Record<string, (r: UnitRow) => string> = {
  pod: (r) => r.eq.ports.discharge?.unlocode ?? "-",
  pol: (r) => r.eq.ports.loading?.unlocode ?? "-",
  type: (r) => r.eq.sizeType ?? "-",
  operator: (r) => r.eq.operator?.code ?? "-",
  status: (r) => r.eq.fullEmpty ?? "-",
  bay: (r) => bay3(r.loc) ?? "-",
  deck: (r) => r.loc.position.deck,
};
