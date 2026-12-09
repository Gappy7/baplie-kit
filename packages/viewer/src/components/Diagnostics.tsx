import type { Diagnostic, Severity } from "@baplie-kit/core";
import { useMemo, useState } from "react";
import { useViewer } from "../store.js";

const RANK: Record<Severity, number> = { error: 0, warning: 1, info: 2 };
const SHOW = 100;

interface Group {
  ruleId: string;
  severity: Severity;
  items: number[];
}

export function groupDiagnostics(
  diags: readonly Diagnostic[],
  on: Record<Severity, boolean>,
): Group[] {
  const map = new Map<string, Group>();
  diags.forEach((d, i) => {
    if (!on[d.severity]) return;
    const k = `${d.ruleId}|${d.severity}`;
    const g = map.get(k);
    if (g) g.items.push(i);
    else map.set(k, { ruleId: d.ruleId, severity: d.severity, items: [i] });
  });
  return [...map.values()].sort(
    (a, b) => RANK[a.severity] - RANK[b.severity] || (a.ruleId < b.ruleId ? -1 : 1),
  );
}

function GroupView({
  g,
  diags,
  solo,
}: {
  g: Group;
  diags: readonly Diagnostic[];
  /** The list is filtered to this severity alone: open its groups. */
  solo: boolean;
}) {
  const selectedDiag = useViewer((s) => s.selection.diag);
  const select = useViewer((s) => s.selectDiagnostic);
  const [open, setOpen] = useState(g.severity !== "info" || solo);
  const [limit, setLimit] = useState(SHOW);
  return (
    <li className={`dgroup sev-${g.severity}`}>
      <button
        type="button"
        className="dgroup-head"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="sev-glyph" aria-hidden="true" />
        <span className="mono">{g.ruleId}</span>
        <span className="dgroup-count">{g.items.length}</span>
        <span className="sr-only">{g.severity}</span>
      </button>
      {open && (
        <ul className="ditems">
          {g.items.slice(0, limit).map((i) => {
            const d = diags[i] as Diagnostic;
            return (
              <li key={i}>
                <button
                  type="button"
                  className={i === selectedDiag ? "ditem ditem-on" : "ditem"}
                  aria-current={i === selectedDiag ? "true" : undefined}
                  data-testid="diagnostic"
                  data-rule={d.ruleId}
                  data-position={d.location?.position}
                  onClick={() => select(i)}
                >
                  {d.location?.position && (
                    <span className="ditem-pos mono">{d.location.position}</span>
                  )}
                  <span className="ditem-msg">{d.message}</span>
                </button>
              </li>
            );
          })}
          {g.items.length > limit && (
            <li>
              <button
                type="button"
                className="link-button"
                onClick={() => setLimit((l) => l + SHOW)}
              >
                Show {Math.min(SHOW, g.items.length - limit)} more
              </button>
            </li>
          )}
        </ul>
      )}
    </li>
  );
}

export function Diagnostics() {
  const diags = useViewer((s) => s.data?.diagnostics ?? []);
  const on = useViewer((s) => s.severities);
  const groups = useMemo(() => groupDiagnostics(diags, on), [diags, on]);
  const solo = (["error", "warning", "info"] as const).filter((k) => on[k]).length === 1;
  const hidden = diags.length - groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <section className="panel diagnostics" aria-labelledby="diag-title">
      <h2 id="diag-title">Diagnostics</h2>
      {diags.length === 0 ? (
        <p className="empty-note">No findings. The plan passed every rule that could run.</p>
      ) : (
        <ul className="dgroups">
          {groups.map((g) => (
            <GroupView
              key={`${g.ruleId}|${g.severity}|${String(solo)}`}
              g={g}
              diags={diags}
              solo={solo}
            />
          ))}
        </ul>
      )}
      {hidden > 0 && (
        <p className="fine">
          {hidden} hidden by the severity filter in the header (click the active chip to show all).
        </p>
      )}
    </section>
  );
}
