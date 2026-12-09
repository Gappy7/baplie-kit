import { useEffect, useRef } from "react";
import { useViewer } from "../store.js";

const pad = (n: number) => String(n).padStart(2, "0");

export function BayNavigator() {
  const bays = useViewer((s) => s.data?.view.bays ?? []);
  const current = useViewer((s) => s.bay);
  const setBay = useViewer((s) => s.setBay);
  const list = useRef<HTMLDivElement>(null);
  const max = Math.max(1, ...bays.map((b) => b.units));

  useEffect(() => {
    list.current
      ?.querySelector<HTMLElement>(`[data-bay-index="${String(current)}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [current]);

  const onKey = (e: React.KeyboardEvent) => {
    const d = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    const next = Math.max(
      0,
      Math.min(bays.length - 1, Number.isFinite(d) ? current + d : d < 0 ? 0 : bays.length - 1),
    );
    setBay(next);
    list.current?.querySelector<HTMLElement>(`[data-bay-index="${String(next)}"]`)?.focus();
  };

  return (
    <nav className="bay-nav" aria-label="Bays, from bow to stern">
      <span className="bay-nav-end">Bow</span>
      <div className="bay-nav-list" ref={list}>
        {bays.map((b, i) => (
          <button
            key={b.bay}
            type="button"
            data-bay-index={i}
            className={i === current ? "bay-tick bay-tick-on" : "bay-tick"}
            aria-current={i === current ? "true" : undefined}
            aria-label={`${b.label}, ${String(b.units)} units${b.worst ? `, has ${b.worst}s` : ""}`}
            tabIndex={i === current ? 0 : -1}
            onClick={() => setBay(i)}
            onKeyDown={onKey}
          >
            <span
              className="bay-bar"
              style={{ height: `${String(Math.max(8, (b.units / max) * 100))}%` }}
            />
            {b.worst && b.worst !== "info" && <span className={`bay-dot sev-${b.worst}`} />}
            <span className="bay-num">{pad(b.bay)}</span>
          </button>
        ))}
      </div>
      <span className="bay-nav-end">Stern</span>
    </nav>
  );
}
