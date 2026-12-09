import { useEffect, useMemo, useRef, useState } from "react";
import { CH, CW, layoutBay, type PlacedUnit, shapeCenter, shapePoints } from "../lib/bay-layout.js";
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

/** Largest zoom of the drawing, so a small bay does not turn into giant cells. */
const MAX_SCALE = 1.6;

export interface Hover {
  unit: number;
  x: number;
  y: number;
}

export function Tooltip({ hover }: { hover: Hover }) {
  const units = useViewer((s) => s.data?.view.units);
  const u = units?.[hover.unit];
  if (!u) return null;
  const flags = [u.reefer && "Reefer", u.dg && "DG", u.oog && "OOG", u.empty && "Empty"].filter(
    Boolean,
  );
  const x = Math.min(hover.x + 14, window.innerWidth - 250);
  const y = Math.min(hover.y + 14, window.innerHeight - 170);
  return (
    <div className="cell-tip" role="tooltip" data-testid="cell-tooltip" style={{ left: x, top: y }}>
      <strong className="mono">{u.id ?? "no equipment id"}</strong>
      <span className="mono">{u.position}</span>
      <dl>
        <dt>Size-type</dt>
        <dd className="mono">{u.sizeType ?? "not given"}</dd>
        <dt>POL → POD</dt>
        <dd className="mono">
          {u.pol ?? "?"} → {u.pod ?? "?"}
        </dd>
        <dt>{u.weightKind ?? "Weight"}</dt>
        <dd>{u.weightKg !== undefined ? `${(u.weightKg / 1000).toFixed(1)} t` : "not given"}</dd>
        <dt>Flags</dt>
        <dd>{flags.length ? flags.join(", ") : "none"}</dd>
        <dt>Diagnostics</dt>
        <dd className={u.worst ? `tip-${u.worst}` : undefined}>
          {u.diags.length ? `${String(u.diags.length)}, worst ${u.worst ?? ""}` : "none"}
        </dd>
      </dl>
    </div>
  );
}

export function BaySection({
  bay,
  maxWidth,
  maxHeight,
}: {
  bay: BayView;
  /** Room available for the drawing, in CSS pixels. */
  maxWidth: number;
  maxHeight: number;
}) {
  const data = useViewer((s) => s.data);
  const mode = useViewer((s) => s.colorMode);
  const selected = useViewer((s) => s.selection.unit);
  const select = useViewer((s) => s.selectUnit);
  const svg = useRef<SVGSVGElement>(null);
  const layout = useMemo(() => layoutBay(bay), [bay]);
  const [hover, setHover] = useState<Hover | undefined>();
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new bay unmounts the hovered cell without a pointerleave.
  useEffect(() => setHover(undefined), [bay]);
  if (!data) return null;
  const scale = Math.max(
    0.2,
    Math.min(MAX_SCALE, maxWidth / layout.width, maxHeight / layout.height),
  );
  const { units } = data.view;
  const sel = layout.units.find((p) => p.unit === selected);
  const focusable = sel?.unit ?? layout.units[0]?.unit;

  const move = (from: PlacedUnit, key: string) => {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      key
    ];
    if (!dir) return;
    const [dx, dy] = dir as [number, number];
    const [cx, cy] = shapeCenter(from);
    let best: PlacedUnit | undefined;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const p of layout.units) {
      const [px, py] = shapeCenter(p);
      const ox = px - cx;
      const oy = py - cy;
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
        width={Math.floor(layout.width * scale)}
        height={Math.floor(layout.height * scale)}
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
          const pts = shapePoints(p);
          const half = p.part !== "forty";
          const fore = p.part === "fore";
          const r = p.x + p.w;
          const bt = p.y + p.h;
          // Text sits in the wide part of the triangle; F / A mark the far vertex.
          const tx = p.part === "forty" ? p.x + p.w / 2 : fore ? p.x + 17 : r - 20;
          const ty = p.part === "forty" ? p.y + p.h / 2 + 4 : fore ? p.y + 15 : bt - 6;
          const flag = fore
            ? `M${String(p.x)} ${String(p.y)} h10 l-10 10 z`
            : p.part === "aft"
              ? `M${String(r)} ${String(bt)} h-10 l10 -10 z`
              : `M${String(r - 11)} ${String(p.y)} h11 v11 z`;
          const at = (e: { clientX: number; clientY: number }) =>
            setHover({ unit: p.unit, x: e.clientX, y: e.clientY });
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
              onPointerEnter={at}
              onPointerMove={at}
              onPointerLeave={() => setHover(undefined)}
              onFocus={(e) => {
                const b = e.currentTarget.getBoundingClientRect();
                setHover({ unit: p.unit, x: b.left + b.width / 2, y: b.top + b.height / 2 });
              }}
              onBlur={() => setHover(undefined)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  select(p.unit);
                } else if (e.key.startsWith("Arrow")) {
                  e.preventDefault();
                  move(p, e.key);
                } else if (e.key === "Escape") setHover(undefined);
              }}
            >
              <polygon className="cell" points={pts} fill={st.fill} />
              {st.hatch && <polygon points={pts} fill="url(#hatch)" pointerEvents="none" />}
              {st.text && (
                <text
                  x={tx}
                  y={ty}
                  textAnchor="middle"
                  fill={ink}
                  className={half ? "cell-text cell-text-half" : "cell-text"}
                >
                  {st.text}
                </text>
              )}
              {half && (
                <text
                  className="cell-end"
                  fill={ink}
                  textAnchor={fore ? "start" : "end"}
                  x={fore ? p.x + 3 : r - 3}
                  y={fore ? bt - 3 : p.y + 8}
                >
                  {fore ? "F" : "A"}
                </text>
              )}
              {corner && (
                <path className="cell-flag" d={flag} fill={SEVERITY_COLOR[u.worst as "error"]} />
              )}
              {p.stacked > 1 && (
                <g className="cell-stack">
                  <circle
                    cx={p.part === "forty" ? p.x + 7 : p.x + p.w * (fore ? 0.62 : 0.38)}
                    cy={p.part === "forty" ? p.y + 7 : fore ? p.y + 7 : bt - 7}
                    r={half ? 5 : 6}
                  />
                  <text
                    x={p.part === "forty" ? p.x + 7 : p.x + p.w * (fore ? 0.62 : 0.38)}
                    y={(p.part === "forty" ? p.y + 7 : fore ? p.y + 7 : bt - 7) + 3}
                    textAnchor="middle"
                  >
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
            <polygon points={shapePoints(sel)} className="sel-outer" />
            <polygon points={shapePoints(sel)} className="sel-inner" />
          </g>
        )}
      </svg>
      {hover && <Tooltip hover={hover} />}
    </figure>
  );
}
