import type { Severity } from "@baplie-kit/core";
import { useViewer } from "../store.js";

const fmt = (n: number) => n.toLocaleString("en-US").replace(/,/g, " ");

const SEV: { id: Severity; label: string }[] = [
  { id: "error", label: "errors" },
  { id: "warning", label: "warnings" },
  { id: "info", label: "notes" },
];

export function Header() {
  const data = useViewer((s) => s.data);
  const severities = useViewer((s) => s.severities);
  const filter = useViewer((s) => s.filterSeverity);
  if (!data) return null;
  const on = SEV.filter((s) => severities[s.id]);
  const solo = on.length === 1 ? on[0]?.id : undefined;
  const { plan, view, diagnostics, timings } = data;
  const { vessel } = plan.voyage;
  const c = view.counts;
  const bySev = { error: 0, warning: 0, info: 0 };
  for (const d of diagnostics) bySev[d.severity]++;
  const voyage = [plan.voyage.voyageNumber, plan.voyage.loadingVoyage].filter(Boolean).join(" / ");
  const meta = plan.meta;
  return (
    <section className="plan-header" aria-label="Plan summary">
      <div className="vessel">
        <h1>{vessel.name ?? "Unnamed vessel"}</h1>
        <dl className="vessel-ids">
          {vessel.imo && (
            <div>
              <dt>IMO</dt>
              <dd className="mono">{vessel.imo}</dd>
            </div>
          )}
          {vessel.callSign && (
            <div>
              <dt>Call sign</dt>
              <dd className="mono">{vessel.callSign}</dd>
            </div>
          )}
          {voyage && (
            <div>
              <dt>Voyage</dt>
              <dd className="mono">{voyage}</dd>
            </div>
          )}
          <div>
            <dt>Route</dt>
            <dd className="mono">
              {plan.voyage.portOfDeparture?.unlocode ?? "?"} to{" "}
              {plan.voyage.nextPortOfCall?.unlocode ?? "?"}
            </dd>
          </div>
          <div>
            <dt>BAPLIE</dt>
            <dd>
              {meta.bapliVersion}, {meta.scope}, {meta.stage}
            </dd>
          </div>
        </dl>
      </div>
      <dl className="counts">
        <div>
          <dt>Units</dt>
          <dd>{fmt(c.units)}</dd>
        </div>
        <div>
          <dt>TEU</dt>
          <dd>{fmt(c.teu)}</dd>
        </div>
        <div>
          <dt>Reefers</dt>
          <dd>{fmt(c.reefers)}</dd>
        </div>
        <div>
          <dt>DG</dt>
          <dd>{fmt(c.dg)}</dd>
        </div>
        <div>
          <dt>OOG</dt>
          <dd>{fmt(c.oog)}</dd>
        </div>
        <div>
          <dt>Empties</dt>
          <dd>{fmt(c.empties)}</dd>
        </div>
      </dl>
      <fieldset className="sev-counters">
        <legend>Filter diagnostics by severity</legend>
        {SEV.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`sev-counter sev-${s.id}`}
            aria-pressed={solo === s.id}
            onClick={() => filter(s.id)}
            title={
              solo === s.id
                ? `Showing only ${s.label}; click to show all`
                : `Show only ${s.label} in the diagnostics list`
            }
          >
            <span className="sev-glyph" aria-hidden="true" />
            <strong>{fmt(bySev[s.id])}</strong> {s.label}
          </button>
        ))}
        <span className="timings" title="Parse, validate and layout time in the worker">
          {timings.parse + timings.validate + timings.index} ms
        </span>
      </fieldset>
    </section>
  );
}
