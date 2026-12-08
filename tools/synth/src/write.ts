import { type Equipment, type Segment, type StowagePlan, serialize } from "@baplie-kit/core";

/** A segment without source span; `serialize` only reads tag and elements. */
export type Seg = Pick<Segment, "tag" | "elements">;

/** Element arguments: a string is one component, an array is a composite. */
const seg = (tag: string, ...els: (string | readonly string[])[]): Seg => ({
  tag,
  elements: els.map((e) => (typeof e === "string" ? [e] : [...e])),
});

const num = (n: number) => String(n);

function dg(e: Equipment, v3: boolean, out: Seg[]): void {
  for (const d of e.dangerousGoods) {
    const cls = d.imdgClass ?? "";
    if (v3) {
      out.push(
        seg(
          "DGS",
          "IMD",
          [cls, "", d.amendment ?? "36-12"],
          d.unNumber ?? "",
          "",
          d.packingGroup ?? "",
        ),
      );
      if (d.properShippingName)
        out.push(seg("ATT", "26", ["PSN", "DGATT", "306"], ["", "PSN", "", d.properShippingName]));
    } else {
      out.push(seg("DGS", "IMD", cls, d.unNumber ?? "", "", d.packingGroup ?? ""));
      if (d.properShippingName)
        out.push(seg("FTX", "AAD", "", "", [d.properShippingName, num(d.netWeightKg ?? 0)]));
    }
  }
}

function oog(e: Equipment, out: Seg[], v3: boolean): void {
  const o = e.oog;
  if (!o) return;
  if (o.front) out.push(seg("DIM", "5", ["CMT", num(o.front.value)]));
  if (o.back) out.push(seg("DIM", "6", ["CMT", num(o.back.value)]));
  if (o.right) out.push(seg("DIM", "7", ["CMT", "", num(o.right.value)]));
  if (o.left) out.push(seg("DIM", "8", ["CMT", "", num(o.left.value)]));
  if (o.height) out.push(seg("DIM", v3 ? "13" : "9", ["CMT", "", "", num(o.height.value)]));
}

/** Segments of one cell (SG6 in 3.1, grp2 in 2.2.1). */
function cell(loc: StowagePlan["locations"][number], v3: boolean, out: Seg[]): void {
  const pos = loc.position.iso9711 ?? loc.position.raw;
  const e = loc.equipment[0];
  if (!e) {
    out.push(seg("LOC", "147", [pos, v3 ? "9711" : "", "5"]));
    if (v3) out.push(seg("CNT", ["8", "0"]));
    return;
  }
  const status = e.fullEmpty === "empty" ? "4" : e.fullEmpty === "full" ? "5" : "";
  const loading = e.ports.loading?.unlocode;
  const discharge = e.ports.discharge?.unlocode;
  out.push(seg("LOC", "147", [pos, v3 ? "9711" : "", "5"]));
  if (v3 && loc.status === "blocked") out.push(seg("FTX", "AGW", "", ["LOST", "BLOCKING", "306"]));
  const eqd = seg(
    "EQD",
    "CN",
    v3 ? [e.id ?? "", "6346", "5"] : (e.id ?? ""),
    v3 ? [e.sizeType ?? "", "6346", "5"] : (e.sizeType ?? ""),
    "",
    "",
    status,
  );
  const op = e.operator ?? e.extensions?.parties?.[0]?.party;
  const nad = op
    ? seg("NAD", v3 ? "CF" : "CA", [op.code, op.list ?? "", op.agency ?? ""])
    : undefined;
  const meas: Seg[] = [];
  const { grossKg, vgmKg, tareKg } = e.weights;
  if (v3 && tareKg !== undefined) meas.push(seg("MEA", "AAE", "T", ["KGM", num(tareKg)]));
  if (grossKg !== undefined)
    meas.push(
      v3
        ? seg("MEA", "AAE", "AET", ["KGM", num(grossKg)])
        : seg("MEA", "WT", "", ["KGM", num(grossKg)]),
    );
  if (vgmKg !== undefined)
    meas.push(
      v3
        ? seg("MEA", "AAE", "VGM", ["KGM", num(vgmKg)])
        : seg("MEA", "VGM", "", ["KGM", num(vgmKg)]),
    );
  const tmp = e.reefer?.active
    ? e.reefer.setTemp
      ? seg("TMP", "2", [num(e.reefer.setTemp.value), e.reefer.setTemp.unit])
      : seg("TMP", "2")
    : undefined;
  const locs = [
    ...(loading !== undefined ? [seg("LOC", "9", loading)] : []),
    ...(discharge !== undefined ? [seg("LOC", "11", discharge)] : []),
  ];
  if (v3) {
    out.push(eqd);
    if (nad) out.push(nad);
    out.push(...meas);
    oog(e, out, true);
    out.push(...locs);
    if (tmp) out.push(tmp);
    dg(e, true, out);
    out.push(seg("CNT", ["8", num(loc.declaredCount ?? loc.equipment.length)]));
  } else {
    out.push(...meas);
    oog(e, out, false);
    if (tmp) out.push(tmp);
    out.push(...locs);
    out.push(seg("RFF", ["BM", "1"]));
    out.push(eqd);
    if (nad) out.push(nad);
    dg(e, false, out);
  }
}

const colon = (...c: string[]) => c;
const terminal = (t: string | undefined): string[][] => (t ? [colon(t, "TER", "306")] : []);
const vesselId = (imo: string, list: string, name: string) =>
  imo === "" && name === "" ? "" : colon(imo, list, "11", name);

/** Message segments, UNB to UNZ, with a correct UNT count. */
export function planSegments(plan: StowagePlan): Seg[] {
  const v3 = plan.meta.family === "v3";
  const v = plan.voyage;
  const ic = plan.meta.interchange;
  const msgRef = plan.meta.messageRef ?? "1";
  const ctl = ic.controlRef ?? "1";
  const dtm = (q: string, d: { raw: string; format?: string } | undefined) =>
    d ? [seg("DTM", [q, d.raw, d.format ?? (v3 ? "203" : "201")])] : [];
  const msgDate = plan.extensions.messageDate;
  // UNB date/time: YYMMDD:HHMM from the message date (201: YYMMDDHHMM, 203: CCYYMMDDHHMM)
  const raw = msgDate?.raw ?? "";
  const yymmdd = raw.length === 12 ? raw.slice(2, 8) : raw.slice(0, 6);
  const hhmm = raw.length === 12 ? raw.slice(8, 12) : raw.slice(6, 10);
  const op = v.vessel.operator;
  const out: Seg[] = [];
  out.push(
    v3
      ? seg(
          "UNB",
          colon("UNOA", "2"),
          ic.sender ?? "",
          ic.recipient ?? "",
          colon(yymmdd, hhmm),
          ctl,
        )
      : seg(
          "UNB",
          colon("UNOA", "2"),
          ic.sender ?? "",
          ic.recipient ?? "",
          colon(yymmdd, hhmm),
          ctl,
          "",
          "",
          "",
          "",
          op?.code ?? "",
        ),
  );
  const body: Seg[] = [];
  body.push(
    seg(
      "UNH",
      msgRef,
      v3
        ? colon("BAPLIE", "D", "13B", "UN", "SMDG31")
        : colon("BAPLIE", "D", "95B", "UN", "SMDG22"),
    ),
  );
  body.push(
    v3
      ? seg("BGM", "658", plan.extensions.documentNumber ?? msgRef, "", "", "38")
      : seg("BGM", "", plan.extensions.documentNumber ?? msgRef, "9"),
  );
  body.push(...dtm("137", msgDate));
  const name = v.vessel.name ?? "";
  const imo = v.vessel.imo ?? "";
  if (v3) {
    body.push(
      seg(
        "TDT",
        "20",
        v.voyageNumber ?? "",
        "1",
        "",
        op ? colon(op.code, "LINES", "306") : "",
        "",
        "",
        "",
        vesselId(imo, "IMO", name),
      ),
    );
    if (v.loadingVoyage) body.push(seg("RFF", colon("VON", v.loadingVoyage)));
    body.push(
      seg("LOC", "5", v.portOfDeparture?.unlocode ?? "", ...terminal(v.portOfDeparture?.terminal)),
      ...dtm("136", v.dates.atd),
    );
    body.push(seg("LOC", "61", v.nextPortOfCall?.unlocode ?? ""), ...dtm("132", v.dates.eta));
    body.push(seg("UNS", "D"));
  } else {
    body.push(
      seg(
        "TDT",
        "20",
        v.voyageNumber ?? "",
        "",
        "",
        op ? colon(op.code, "172", "ZZZ") : "",
        "",
        "",
        vesselId(imo, "146", name),
      ),
    );
    body.push(
      seg(
        "LOC",
        "5",
        colon(v.portOfDeparture?.unlocode ?? "", "139", "6"),
        ...terminal(v.portOfDeparture?.terminal),
      ),
    );
    body.push(seg("LOC", "61", colon(v.nextPortOfCall?.unlocode ?? "", "139", "6")));
    body.push(...dtm("136", v.dates.atd), ...dtm("132", v.dates.eta));
    if (v.loadingVoyage) body.push(seg("RFF", colon("VON", v.loadingVoyage)));
  }
  for (const loc of plan.locations) cell(loc, v3, body);
  body.push(seg("UNT", num(body.length + 1), msgRef));
  out.push(...body, seg("UNZ", "1", ctl));
  return out;
}

export interface WriteOptions {
  /** Segment terminator followed by a newline. Default none (MIG: one run). */
  eol?: "" | "\n" | "\r\n";
}

export function serializeSegments(segs: readonly Seg[], options: WriteOptions = {}): string {
  return serialize(segs as Segment[], { eol: options.eol ?? "" });
}

/** BAPLIE 3.1 or 2.2.1 text, chosen by `plan.meta.family`. */
export function writeBaplie(plan: StowagePlan, options: WriteOptions = {}): string {
  return serializeSegments(planSegments(plan), options);
}
