import { useMemo, useRef } from "react";
import { CH, CW, layoutBay, type PlacedUnit } from "../lib/bay-layout.js";
import { cargoType, cellStyle, inkFor, SEVERITY_COLOR, TYPE_LABEL } from "../lib/colors.js";
import type { BayView, UnitRow } from "../lib/view-index.js";
import { useViewer } from "../store.js";

const pad = (n: number) => String(n).padStart(2, "0");

function unitLabel(u: UnitRow, styleLabel: string, modeLabel: string): string {
  const parts = [
    `Position ${u.position}`,
    u.id ?? "no equipment id",
    u.sizeType ? `size-type ${u.sizeType}` : "",
    u.pod ? `discharge ${u.pod}` : "",
    u.weightKg !== undefined ? `${(u.weightKg / 1000).toFixed(1)} tonnes` : "",
    TYPE_LABEL[cargoType(u)],
    `${modeLabel}: ${styleLabel}`,
    u.diags.length ? `${String(u.diags.length)} diagnostics, worst ${u.worst ?? ""}` : "",
  ];
  return parts.filter(Boolean).join(", ");
}

const MODE_LABEL = {
  pod: "Port of discharge",
  operator: "Operator",
  type: "Cargo type",
  weight: "Weight",
  severity: "Diagnostics",
};

export function BaySection({ bay }: { bay: BayView }) {
  const data = useViewer((s) => s.data);
  const mode = useViewer((s) => s.colorMode);
  const selected = useViewer((s) => s.selection.unit);
  const select = useViewer((s) => s.selectUnit);
  const svg = useRef<SVGSVGElement>(null);
  const layout = useMemo(() => layoutBay(bay), [bay]);
  if (!data) return null;
  const { units } = data.view;
  const sel = layout.units.find((p) => p.unit === selected);
  const focusable = sel?.unit ?? layout.units[0]?.unit;

  const move = (from: PlacedUnit, key: string) => {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      key
    ];
    if (!dir) return;
    const [dx, dy] = dir as [number, number];
    const cx = from.x + from.w / 2;
    const cy = from.y + from.h / 2;
    let best: PlacedUnit | undefined;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const p of layout.units) {
      const ox = p.x + p.w / 2 - cx;
      const oy = p.y + p.h / 2 - cy;
      const along = ox * dx + oy * dy;
      if (along <= 1) continue;
      const across = Math.abs(ox * dy) + Math.abs(oy * dx);
      const score = along + across * 3;
      if (score < bestScore) {
        bestScore = score;
        best = p;
      }
    }
    if (best)
      svg.current?.querySelector<SVGGElement>(`[data-unit="${String(best.unit)}"]`)?.focus();
  };

  return (
    <figure
      className="section-wrap"
      aria-label={`${bay.label}, cross-section seen from aft. Arrow keys move between containers, Enter selects.`}
    >
      <svg
        ref={svg}
        className="section"
        viewBox={`0 0 ${String(layout.width)} ${String(layout.height)}`}
        data-testid="bay-section"
        style={{ maxWidth: layout.width * 1.4, maxHeight: layout.height * 1.4 }}
      >
        <title>{`${bay.label} cross-section`}</title>
        <defs>
          <pattern
            id="hatch"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="6"
              stroke="#10202F"
              strokeWidth="1.4"
              strokeOpacity="0.45"
            />
          </pattern>
        </defs>
        {layout.hull && <path className="sec-hull" d={layout.hull} />}
        {layout.hatchY !== undefined && (
          <g className="sec-hatch">
            <rect
              x={(layout.cols[0]?.x ?? 0) - 8}
              y={layout.hatchY + 4}
              width={layout.cols.length * CW + 16}
              height={8}
            />
          </g>
        )}
        {layout.unknownY !== undefined && (
          <text className="sec-band-note" x={layout.cols[0]?.x ?? 0} y={layout.unknownY}>
            Tiers 72–80: deck or hold not known without a vessel file
          </text>
        )}
        {layout.tiers.map((t) => (
          <text
            key={t.tier}
            className="sec-axis"
            x={(layout.cols[0]?.x ?? 0) - 8}
            y={t.y + CH / 2 + 4}
            textAnchor="end"
          >
            {pad(t.tier)}
          </text>
        ))}
        {layout.cols.map((c) => (
          <text
            key={c.row}
            className="sec-axis"
            x={c.x + CW / 2}
            y={layout.rowLabelY}
            textAnchor="middle"
          >
            {pad(c.row)}
          </text>
        ))}
        {layout.ghosts.map((g) => (
          <rect
            key={`${String(g.x)}:${String(g.y)}`}
            className="sec-ghost"
            x={g.x + 1}
            y={g.y + 1}
            width={CW - 2}
            height={CH - 2}
          />
        ))}
        {layout.units.map((p) => {
          const u = units[p.unit] as UnitRow;
          const st = cellStyle(mode, u, data.palette);
          const ink = st.hatch && st.fill === "#FFFFFF" ? "#10202F" : inkFor(st.fill);
          const corner = mode !== "severity" && (u.worst === "error" || u.worst === "warning");
          return (
            // biome-ignore lint/a11y/useSemanticElements: SVG has no <button>; role + keyboard handled here.
            <g
              key={`${String(p.unit)}-${p.part}`}
              className={`unit unit-${p.part}`}
              data-unit={p.unit}
              data-position={u.position}
              role="button"
              tabIndex={p.unit === focusable ? 0 : -1}
              aria-pressed={p.unit === selected}
              aria-label={unitLabel(u, st.label, MODE_LABEL[mode])}
              onClick={() => select(p.unit)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  select(p.unit);
                } else if (e.key.startsWith("Arrow")) {
                  e.preventDefault();
                  move(p, e.key);
                }
              }}
            >
              <rect className="cell" x={p.x} y={p.y} width={p.w} height={p.h} fill={st.fill} />
              {st.hatch && (
                <rect
                  x={p.x}
                  y={p.y}
                  width={p.w}
                  height={p.h}
                  fill="url(#hatch)"
                  pointerEvents="none"
                />
              )}
              {st.text && (
                <text
                  x={p.x + p.w / 2}
                  y={p.y + p.h / 2 + (p.part === "forty" ? 4 : 3.4)}
                  textAnchor="middle"
                  fill={ink}
                  className={p.part === "forty" ? "cell-text" : "cell-text cell-text-half"}
                >
                  {st.text}
                </text>
              )}
              {corner && (
                <path
                  className="cell-flag"
                  d={`M${String(p.x + p.w - 11)} ${String(p.y)} h11 v11 z`}
                  fill={SEVERITY_COLOR[u.worst as "error"]}
                />
              )}
              {p.stacked > 1 && (
                <g className="cell-stack">
                  <circle cx={p.x + 7} cy={p.y + 7} r={6} />
                  <text x={p.x + 7} y={p.y + 10} textAnchor="middle">
                    {p.stacked}
                  </text>
                </g>
              )}
            </g>
          );
        })}
        {sel && (
          <g
            className="sel"
            pointerEvents="none"
            data-testid="selected-cell"
            data-position={units[sel.unit]?.position}
          >
            <rect
              x={sel.x - 3}
              y={sel.y - 3}
              width={sel.w + 6}
              height={sel.h + 6}
              className="sel-outer"
            />
            <rect
              x={sel.x - 1.5}
              y={sel.y - 1.5}
              width={sel.w + 3}
              height={sel.h + 3}
              className="sel-inner"
            />
          </g>
        )}
      </svg>
    </figure>
  );
}
