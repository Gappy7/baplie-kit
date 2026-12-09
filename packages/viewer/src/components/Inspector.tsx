import type { Diagnostic, Equipment, StowageLocation } from "@baplie-kit/core";
import type { ReactNode } from "react";
import { COLOR_MODES, cargoType, cellStyle, TYPE_LABEL } from "../lib/colors.js";
import type { UnitRow } from "../lib/view-index.js";
import { useViewer } from "../store.js";

const pad = (n: number | undefined) => (n === undefined ? "?" : String(n).padStart(2, "0"));
const kg = (n: number | undefined) =>
  n === undefined ? undefined : `${n.toLocaleString("en-US")} kg`;

function Row({ k, v, mono }: { k: string; v: ReactNode; mono?: boolean }) {
  if (v === undefined || v === "" || v === null) return null;
  return (
    <div>
      <dt>{k}</dt>
      <dd className={mono ? "mono" : undefined}>{v}</dd>
    </div>
  );
}

function DiagCard({ d, current }: { d: Diagnostic; current?: boolean }) {
  return (
    <li className={`dcard sev-${d.severity}${current ? " dcard-on" : ""}`}>
      <p className="dcard-head">
        <span className="sev-glyph" aria-hidden="true" />
        <span className="mono">{d.ruleId}</span>
        <span className="dcard-sev">{d.severity}</span>
      </p>
      <p>{d.message}</p>
      {d.explanation && <p className="fine">{d.explanation}</p>}
      {d.fix && <p className="fine">Fix: {d.fix}</p>}
      {d.migRef && <p className="fine">MIG: {d.migRef}</p>}
    </li>
  );
}

function Source({ span }: { span: Equipment["source"] | StowageLocation["source"] | undefined }) {
  if (!span) return null;
  return (
    <div className="source">
      <h3>Source</h3>
      <p className="fine">
        Line {span.line}, column {span.column}, segment {span.segmentIndex + 1}
        {span.segmentCount > 1 ? ` (+${String(span.segmentCount - 1)})` : ""}
      </p>
      {span.raw && <pre className="raw">{span.raw.replace(/'(?=.)/g, "'\n")}</pre>}
    </div>
  );
}

export function Inspector() {
  const data = useViewer((s) => s.data);
  const sel = useViewer((s) => s.selection);
  if (!data) return null;
  const { view, plan, diagnostics, palette } = data;
  const u = sel.unit !== undefined ? (view.units[sel.unit] as UnitRow) : undefined;

  if (!u) {
    const d = sel.diag !== undefined ? diagnostics[sel.diag] : undefined;
    return (
      <section className="panel inspector" aria-labelledby="insp-title">
        <h2 id="insp-title">Selection</h2>
        {d ? (
          <>
            <p className="fine">This finding concerns the whole message, not one container.</p>
            <ul className="dcards">
              <DiagCard d={d} current />
            </ul>
            <Source span={d.location?.source} />
          </>
        ) : (
          <p className="empty-note">
            Select a container in the bay plan or the table, or a finding in the list above.
          </p>
        )}
      </section>
    );
  }

  const loc = plan.locations[u.loc] as StowageLocation;
  const e = loc.equipment[u.eq] as Equipment;
  const r = e.reefer;
  return (
    <section className="panel inspector" aria-labelledby="insp-title" data-testid="inspector">
      <h2 id="insp-title">
        <span className="mono">{u.id ?? "No equipment id"}</span>
      </h2>
      <p className="insp-pos">
        <span className="mono">{u.position}</span> · bay {pad(u.bay)}, row {pad(u.row)}, tier{" "}
        {pad(u.tier)},{" "}
        {u.deck === "unknown"
          ? "deck or hold unknown"
          : `on ${u.deck === "deck" ? "deck" : "in the hold"}`}
      </p>
      {u.diags.length > 0 && (
        <ul className="dcards">
          {u.diags.map((i) => (
            <DiagCard key={i} d={diagnostics[i] as Diagnostic} current={i === sel.diag} />
          ))}
        </ul>
      )}
      <dl className="kv">
        <Row
          k="Size-type"
          v={e.sizeType && `${e.sizeType}${e.lengthFt ? ` (${String(e.lengthFt)}')` : ""}`}
          mono
        />
        <Row k="Full or empty" v={e.fullEmpty} />
        <Row k="Loaded at" v={e.ports.loading?.unlocode} mono />
        <Row k="Discharge" v={e.ports.discharge?.unlocode} mono />
        <Row k="Destination" v={e.ports.finalDestination?.unlocode} mono />
        <Row k="Operator" v={e.operator?.code} mono />
        <Row k="VGM" v={kg(e.weights.vgmKg)} />
        <Row k="Gross" v={kg(e.weights.grossKg)} />
        <Row k="Tare" v={kg(e.weights.tareKg)} />
        <Row
          k="Reefer"
          v={
            r &&
            `${r.active ? "active" : "not active"}${r.setTemp ? `, set ${String(r.setTemp.value)} ${r.setTemp.unit}` : ""}`
          }
        />
        {e.dangerousGoods.map((g, i) => (
          <Row
            key={`dg${String(i)}`}
            k={i === 0 ? "Dangerous goods" : ""}
            v={`Class ${g.imdgClass ?? "?"}, UN ${g.unNumber ?? "?"}${g.packingGroup ? `, PG ${g.packingGroup}` : ""}`}
          />
        ))}
        <Row
          k="Out of gauge"
          v={
            e.oog &&
            Object.entries(e.oog)
              .map(([side, l]) => `${side} ${String(l?.value)} ${l?.unit ?? ""}`)
              .join(", ")
          }
        />
      </dl>
      <details className="insp-colors">
        <summary>Every colour mode as text</summary>
        <dl className="kv">
          {COLOR_MODES.map((m) => (
            <Row
              key={m.id}
              k={m.label}
              v={m.id === "type" ? TYPE_LABEL[cargoType(u)] : cellStyle(m.id, u, palette).label}
            />
          ))}
        </dl>
      </details>
      <Source span={e.source} />
    </section>
  );
}
