import type { StowagePlan } from "@baplie-kit/core";
import { parseBaplie } from "@baplie-kit/core";
import { count } from "../analyze.js";
import { type Io, type Paint, readInput } from "../io.js";

export function inspectPlan(plan: StowagePlan) {
  const units = plan.locations.flatMap((l) => l.equipment);
  const n = (f: (e: StowagePlan["locations"][number]["equipment"][number]) => boolean) =>
    units.filter(f).length;
  const teu = units.reduce(
    (t, e) => t + (e.lengthFt === undefined ? 0 : e.lengthFt <= 20 ? 1 : 2),
    0,
  );
  const m = plan.meta;
  const v = plan.voyage;
  return {
    version: m.bapliVersion,
    family: m.family,
    directory: m.directory ?? null,
    scope: m.scope,
    stage: m.stage,
    sender: m.interchange.sender ?? null,
    recipient: m.interchange.recipient ?? null,
    prepared: m.interchange.preparedAt?.raw ?? null,
    vessel: {
      name: v.vessel.name ?? null,
      imo: v.vessel.imo ?? null,
      callSign: v.vessel.callSign ?? null,
      operator: v.vessel.operator?.code ?? null,
    },
    voyage: v.voyageNumber ?? null,
    portOfDeparture: v.portOfDeparture?.unlocode ?? null,
    nextPortOfCall: v.nextPortOfCall?.unlocode ?? null,
    locations: {
      total: plan.locations.length,
      occupied: plan.locations.filter((l) => l.status === "occupied").length,
      empty: plan.locations.filter((l) => l.status === "empty").length,
      blocked: plan.locations.filter((l) => l.status === "blocked").length,
    },
    bays: new Set(plan.locations.map((l) => l.position.bay).filter((b) => b !== undefined)).size,
    units: {
      total: units.length,
      teu,
      full: n((e) => e.fullEmpty === "full"),
      empty: n((e) => e.fullEmpty === "empty"),
      reefer: n((e) => e.reefer?.active === true),
      dangerousGoods: n((e) => e.dangerousGoods.length > 0),
      outOfGauge: n((e) => e.oog !== undefined),
      unidentified: n((e) => e.idKind === "tbn" || e.idKind === "missing"),
    },
  };
}

const dash = (v: unknown) => (v === null || v === undefined || v === "" ? "-" : String(v));

export async function inspectCommand(
  file: string,
  opts: { format: "text" | "json" },
  io: Io,
  c: Paint,
): Promise<number> {
  const input = await readInput(file, io);
  const { plan, diagnostics } = parseBaplie(input.bytes);
  const info = inspectPlan(plan);
  const anomalies: Record<string, number> = {};
  for (const d of diagnostics) anomalies[d.ruleId] = (anomalies[d.ruleId] ?? 0) + 1;
  const unmapped = plan.extensions.unmapped?.length ?? 0;
  const sev = count(diagnostics);

  if (opts.format === "json") {
    io.stdout(
      `${JSON.stringify({ path: input.label, ...info, parse: { ...sev, byRule: anomalies, unmapped } }, null, 2)}\n`,
    );
    return 0;
  }
  const rows: [string, string][] = [
    ["File", input.label],
    [
      "Version",
      `${info.version} (${info.family}${info.directory ? `, ${info.directory}` : ""}) ${info.scope} ${info.stage}`,
    ],
    [
      "Interchange",
      `${dash(info.sender)} -> ${dash(info.recipient)}, prepared ${dash(info.prepared)}`,
    ],
    [
      "Vessel",
      `${dash(info.vessel.name)}  IMO ${dash(info.vessel.imo)}  call sign ${dash(info.vessel.callSign)}  operator ${dash(info.vessel.operator)}`,
    ],
    [
      "Voyage",
      `${dash(info.voyage)}  ${dash(info.portOfDeparture)} -> ${dash(info.nextPortOfCall)}`,
    ],
    [
      "Locations",
      `${info.locations.total} (${info.locations.occupied} occupied, ${info.locations.empty} empty, ${info.locations.blocked} blocked) in ${info.bays} bays`,
    ],
    [
      "Units",
      `${info.units.total} (${info.units.teu} TEU): ${info.units.full} full, ${info.units.empty} empty`,
    ],
    [
      "Special",
      `${info.units.reefer} reefer, ${info.units.dangerousGoods} dangerous goods, ${info.units.outOfGauge} out-of-gauge, ${info.units.unidentified} without container id`,
    ],
    [
      "Anomalies",
      `${sev.error} errors, ${sev.warning} warnings, ${sev.info} infos from the parser; ${unmapped} unmapped segments`,
    ],
  ];
  const w = Math.max(...rows.map(([k]) => k.length));
  io.stdout(`${rows.map(([k, v]) => `${c.bold(k.padEnd(w))}  ${v}`).join("\n")}\n`);
  return 0;
}
