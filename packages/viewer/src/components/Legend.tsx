import { type CellStyle, cellStyle, WEIGHT_BINS } from "../lib/colors.js";
import type { BayView, UnitRow } from "../lib/view-index.js";
import { useViewer } from "../store.js";

const ORDER: Record<string, string[]> = {
  type: ["dg", "oog", "reefer", "empty", "dry"],
  severity: ["error", "warning", "info", "none"],
  weight: [...WEIGHT_BINS.map((b) => b.label), "?"],
};

/** Legend of one bay, or of the whole plan (with `units`: indexes of the units drawn). */
export function Legend({ bay, units }: { bay?: BayView; units?: Iterable<number> }) {
  const data = useViewer((s) => s.data);
  const mode = useViewer((s) => s.colorMode);
  if (!data) return null;
  const entries = new Map<string, { style: CellStyle; count: number }>();
  const ids: Iterable<number> =
    units ?? (bay ? bay.slots.flatMap((s) => [...s.forty, ...s.fore, ...s.aft]) : []);
  for (const i of ids) {
    const st = cellStyle(mode, data.view.units[i] as UnitRow, data.palette);
    const e = entries.get(st.key);
    if (e) e.count++;
    else entries.set(st.key, { style: st, count: 1 });
  }
  const order = ORDER[mode];
  const rank = (k: string) => (order ? (order.indexOf(k) + 100) % 100 : 0);
  const list = [...entries.entries()].sort(
    ([a, x], [b, y]) => rank(a) - rank(b) || y.count - x.count,
  );
  return (
    <div className="legend">
      <ul aria-label={bay ? "Legend for this bay" : "Legend for the plan"}>
        {list.map(([k, { style, count }]) => (
          <li key={k}>
            <svg width="16" height="12" aria-hidden="true">
              <rect
                width="16"
                height="12"
                fill={style.fill}
                stroke="#10202F"
                strokeOpacity="0.25"
              />
              {style.hatch && <rect width="16" height="12" fill="url(#hatch)" />}
            </svg>
            <span
              className={
                mode === "type" || mode === "severity" || mode === "weight"
                  ? "legend-label legend-text"
                  : "legend-label"
              }
            >
              {mode === "severity" || mode === "type"
                ? style.label.replace("Worst diagnostic: ", "")
                : style.key === "?"
                  ? "Not given"
                  : style.key}
            </span>
            <span className="legend-count">{count}</span>
          </li>
        ))}
      </ul>
      {bay && (
        <p className="legend-key">
          <svg width="26" height="18" aria-hidden="true">
            <polygon points="0.5,0.5 25.5,0.5 0.5,17.5" className="lk" />
            <polygon points="25.5,0.5 25.5,17.5 0.5,17.5" className="lk lk-b" />
          </svg>
          Split cell: two 20' units cut along the diagonal. The upper-left triangle (F) is the
          forward odd bay, the lower-right one (A) the aft odd bay. A corner flag marks a unit with
          an error or warning.
        </p>
      )}
    </div>
  );
}
