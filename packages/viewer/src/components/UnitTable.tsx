import { useVirtualizer } from "@tanstack/react-virtual";
import { useEffect, useMemo, useRef, useState } from "react";
import { type Sort, type SortKey, tableRows } from "../lib/table.js";
import type { UnitRow } from "../lib/view-index.js";
import { type TableFilter, useViewer } from "../store.js";

const COLS: { key: SortKey; label: string; width: number; cls?: string }[] = [
  { key: "position", label: "Position", width: 104 },
  { key: "id", label: "Equipment", width: 130 },
  { key: "sizeType", label: "Size-type", width: 84 },
  { key: "pol", label: "Loaded at", width: 92 },
  { key: "pod", label: "Discharge", width: 92 },
  { key: "operator", label: "Operator", width: 84 },
  { key: "weightKg", label: "Weight (t)", width: 92, cls: "num" },
  { key: "worst", label: "Diagnostics", width: 0 },
];

const CHIPS: { key: keyof Omit<TableFilter, "text">; label: string }[] = [
  { key: "reefer", label: "Reefers" },
  { key: "dg", label: "Dangerous goods" },
  { key: "oog", label: "Out of gauge" },
  { key: "diagnostics", label: "With diagnostics" },
];

const ROW = 30;

function flags(u: UnitRow): string {
  return [u.dg && "DG", u.oog && "OOG", u.reefer && "RF", u.empty && "MT"]
    .filter(Boolean)
    .join(" ");
}

export function UnitTable() {
  const data = useViewer((s) => s.data);
  const filter = useViewer((s) => s.table);
  const setFilter = useViewer((s) => s.setTable);
  const selected = useViewer((s) => s.selection.unit);
  const select = useViewer((s) => s.selectUnit);
  const [sort, setSort] = useState<Sort>({ key: "position", dir: 1 });
  const scroller = useRef<HTMLDivElement>(null);
  const units = data?.view.units ?? [];
  const rows = useMemo(() => tableRows(units, filter, sort), [units, filter, sort]);
  const v = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => ROW,
    overscan: 12,
    scrollPaddingStart: ROW,
  });

  useEffect(() => {
    if (selected === undefined) return;
    const at = rows.indexOf(selected);
    if (at >= 0) v.scrollToIndex(at, { align: "auto" });
  }, [selected, rows, v]);

  // Arrow keys on a row move the selection and the focus with it.
  const onRowKey = (e: React.KeyboardEvent, at: number) => {
    const d = { ArrowDown: 1, ArrowUp: -1, PageDown: 15, PageUp: -15 }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    const nextAt = Math.max(0, Math.min(rows.length - 1, at + d));
    const next = rows[nextAt];
    if (next === undefined) return;
    select(next);
    v.scrollToIndex(nextAt, { align: "auto" });
    requestAnimationFrame(() =>
      scroller.current
        ?.querySelector<HTMLButtonElement>(`[data-row-unit="${String(next)}"]`)
        ?.focus(),
    );
  };

  const items = v.getVirtualItems();
  const top = items[0]?.start ?? 0;
  const bottom = v.getTotalSize() - (items.at(-1)?.end ?? 0);

  return (
    <div className="unit-table">
      <div className="table-tools">
        <input
          type="search"
          placeholder="Filter by id, position, port, operator"
          aria-label="Filter units"
          value={filter.text}
          onChange={(e) => setFilter({ text: e.target.value })}
        />
        <fieldset className="chips">
          <legend>Show only</legend>
          {CHIPS.map((c) => (
            <button
              key={c.key}
              type="button"
              className="chip"
              aria-pressed={filter[c.key]}
              onClick={() => setFilter({ [c.key]: !filter[c.key] })}
            >
              {c.label}
            </button>
          ))}
        </fieldset>
        <span className="table-count">
          {rows.length} of {units.length} units
        </span>
      </div>
      <div className="table-scroll" ref={scroller}>
        <table className="units" aria-rowcount={rows.length + 1}>
          <colgroup>
            {COLS.map((c) => (
              <col key={c.key} style={c.width ? { width: c.width } : undefined} />
            ))}
          </colgroup>
          <thead>
            <tr aria-rowindex={1}>
              {COLS.map((c) => (
                <th
                  key={c.key}
                  className={c.cls}
                  aria-sort={
                    sort.key === c.key ? (sort.dir === 1 ? "ascending" : "descending") : "none"
                  }
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSort((s) => ({
                        key: c.key,
                        dir: s.key === c.key ? (s.dir === 1 ? -1 : 1) : 1,
                      }))
                    }
                  >
                    {c.label}
                    <span aria-hidden="true">
                      {sort.key === c.key ? (sort.dir === 1 ? " ▲" : " ▼") : ""}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {top > 0 && (
              <tr>
                <td colSpan={COLS.length} style={{ height: top, padding: 0 }} />
              </tr>
            )}
            {items.map((it) => {
              const u = units[rows[it.index] as number] as UnitRow;
              const on = u.i === selected;
              return (
                <tr
                  key={u.i}
                  aria-rowindex={it.index + 2}
                  aria-selected={on}
                  className={on ? "trow trow-on" : "trow"}
                >
                  <td className="mono">
                    <button
                      type="button"
                      className="row-select"
                      data-row-unit={u.i}
                      tabIndex={on || (selected === undefined && it.index === 0) ? 0 : -1}
                      aria-label={`Select ${u.id ?? "unit"} at ${u.position}`}
                      onClick={() => select(u.i)}
                      onKeyDown={(e) => onRowKey(e, it.index)}
                    >
                      {u.position}
                    </button>
                  </td>
                  <td className="mono">{u.id ?? "–"}</td>
                  <td className="mono">{u.sizeType ?? "–"}</td>
                  <td className="mono">{u.pol ?? "–"}</td>
                  <td className="mono">{u.pod ?? "–"}</td>
                  <td className="mono">{u.operator ?? "–"}</td>
                  <td className="num">
                    {u.weightKg !== undefined ? (u.weightKg / 1000).toFixed(1) : "–"}
                  </td>
                  <td>
                    {u.worst && (
                      <span className={`sev-pill sev-${u.worst}`}>
                        {u.diags.length} {u.worst}
                      </span>
                    )}{" "}
                    <span className="flags">{flags(u)}</span>
                  </td>
                </tr>
              );
            })}
            {bottom > 0 && (
              <tr>
                <td colSpan={COLS.length} style={{ height: bottom, padding: 0 }} />
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
