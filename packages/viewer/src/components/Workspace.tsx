import { type ComponentType, useEffect, useRef, useState } from "react";
import { load3d } from "../lib/lazy3d.js";
import { useViewer, viewerStore } from "../store.js";
import { BayPlanView } from "./BayPlanView.js";
import { Diagnostics } from "./Diagnostics.js";
import { Header } from "./Header.js";
import { Inspector } from "./Inspector.js";
import { UnitTable } from "./UnitTable.js";

const STEP = 0.05;

/** Draggable, keyboard-operable divider between diagnostics and inspector. */
function Splitter({ column }: { column: React.RefObject<HTMLElement | null> }) {
  const split = useViewer((s) => s.sideSplit);
  const setSplit = useViewer((s) => s.setSideSplit);
  const [drag, setDrag] = useState(false);
  const at = (clientY: number) => {
    const r = column.current?.getBoundingClientRect();
    if (r && r.height > 0) setSplit((clientY - r.top) / r.height);
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: a focusable window splitter (WAI-ARIA pattern), not a rule
    <div
      className="splitter"
      role="separator"
      aria-orientation="horizontal"
      aria-label="Resize diagnostics and inspector"
      aria-valuemin={15}
      aria-valuemax={85}
      aria-valuenow={Math.round(split * 100)}
      tabIndex={0}
      data-drag={drag}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag(true);
      }}
      onPointerMove={(e) => drag && at(e.clientY)}
      onPointerUp={() => setDrag(false)}
      onPointerCancel={() => setDrag(false)}
      onDoubleClick={() => setSplit(0.45)}
      onKeyDown={(e) => {
        const d = { ArrowUp: -STEP, ArrowDown: STEP }[e.key];
        if (d !== undefined) setSplit(split + d);
        else if (e.key === "Home") setSplit(0);
        else if (e.key === "End") setSplit(1);
        else return;
        e.preventDefault();
      }}
    />
  );
}

const TABS = [
  { id: "bay", label: "Bay plan" },
  { id: "3d", label: "3D" },
  { id: "table", label: "Table" },
] as const;

const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA");

export function Workspace() {
  const tab = useViewer((s) => s.tab);
  const setTab = useViewer((s) => s.setTab);
  const [view3d, setView3d] = useState<{ C?: ComponentType; failed?: boolean }>({});

  const split = useViewer((s) => s.sideSplit);
  const side = useRef<HTMLElement>(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  // The 3D chunk loads when its tab opens; once the first plan has rendered the browser fetches
  // it in idle time, so the tab is usually instant.
  const ensure3d = () =>
    load3d().then(
      (C) => live.current && setView3d({ C }),
      () => live.current && setView3d({ failed: true }),
    );
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1500));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const h = idle(() => void load3d().catch(() => undefined));
    return () => cancel(h);
  }, []);
  // Reopening the tab on a later plan (or via a restored state) still needs the component.
  useEffect(() => {
    if (tab === "3d" && !view3d.C && !view3d.failed) void ensure3d();
  });

  // PageUp/PageDown/Home/End move between bays from anywhere outside a form field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target) || viewerStore.getState().tab !== "bay") return;
      const s = viewerStore.getState();
      const n = s.data?.view.bays.length ?? 0;
      const k = {
        PageUp: () => s.moveBay(-1),
        PageDown: () => s.moveBay(1),
        Home: () => s.setBay(0),
        End: () => s.setBay(n - 1),
      }[e.key];
      if (k && !(e.target instanceof HTMLElement && e.target.closest(".unit-table"))) {
        e.preventDefault();
        k();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="workspace">
      <Header />
      <div className="work">
        <section className="main-pane" aria-label="Plan views">
          <div className="tabs" role="tablist" aria-label="View">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="tabpanel"
                aria-disabled={t.id === "3d" && view3d.failed}
                title={
                  t.id === "3d" && view3d.failed ? "The 3D view could not be loaded" : undefined
                }
                className={tab === t.id ? "tab tab-on" : "tab"}
                onClick={() => !(t.id === "3d" && view3d.failed) && setTab(t.id)}
              >
                {t.label}
                {t.id === "3d" && view3d.failed && <span className="tab-note">unavailable</span>}
                {t.id === "3d" && tab === "3d" && !view3d.C && !view3d.failed && (
                  <span className="tab-note">loading</span>
                )}
              </button>
            ))}
          </div>
          <div className="tabpanel" id="tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === "bay" ? (
              <BayPlanView />
            ) : tab === "3d" ? (
              view3d.C ? (
                <view3d.C />
              ) : (
                <p className="empty-note" role="status">
                  {view3d.failed ? "The 3D view could not be loaded." : "Loading the 3D view…"}
                </p>
              )
            ) : (
              <UnitTable />
            )}
          </div>
        </section>
        <aside className="side" ref={side}>
          <div className="side-top" style={{ flexBasis: `${String(split * 100)}%` }}>
            <Diagnostics />
          </div>
          <Splitter column={side} />
          <Inspector />
        </aside>
      </div>
    </div>
  );
}
