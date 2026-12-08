import { type CellStyle, cellStyle, WEIGHT_BINS } from "../lib/colors.js";
import type { BayView, UnitRow } from "../lib/view-index.js";
import { useViewer } from "../store.js";

const ORDER: Record<string, string[]> = {
  type: ["dg", "oog", "reefer", "empty", "dry"],
  severity: ["error", "warning", "info", "none"],
  weight: [...WEIGHT_BINS.map((b) => b.label), "?"],
};

export function Legend({ bay }: { bay: BayView }) {
  const data = useViewer((s) => s.data);
  const mode = useViewer((s) => s.colorMode);
  if (!data) return null;
  const entries = new Map<string, { style: CellStyle; count: number }>();
  for (const s of bay.slots)
    for (const i of [...s.forty, ...s.fore, ...s.aft]) {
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
      <ul aria-label="Legend for this bay">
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
      <p className="legend-key">
        <svg width="22" height="16" aria-hidden="true">
          <rect x="0.5" y="0.5" width="21" height="7" className="lk" />
          <rect x="0.5" y="8.5" width="21" height="7" className="lk" />
        </svg>
        Split cell: two 20' units, upper half in the forward odd bay, lower half in the aft one. A
        corner flag marks a unit with an error or warning.
      </p>
    </div>
  );
}
