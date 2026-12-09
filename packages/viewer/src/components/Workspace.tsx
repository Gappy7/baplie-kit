import { type ComponentType, useEffect, useState } from "react";
import { load3d } from "../lib/lazy3d.js";
import { useViewer, viewerStore } from "../store.js";
import { BayPlanView } from "./BayPlanView.js";
import { Diagnostics } from "./Diagnostics.js";
import { Header } from "./Header.js";
import { Inspector } from "./Inspector.js";
import { UnitTable } from "./UnitTable.js";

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

  // Fetch the 3D chunk as soon as a plan is shown; the tab enables once it has loaded.
  useEffect(() => {
    let live = true;
    load3d().then(
      (C) => live && setView3d({ C }),
      () => live && setView3d({ failed: true }),
    );
    return () => {
      live = false;
    };
  }, []);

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
                aria-disabled={t.id === "3d" && !view3d.C}
                title={
                  t.id !== "3d"
                    ? undefined
                    : view3d.failed
                      ? "The 3D view could not be loaded"
                      : view3d.C
                        ? undefined
                        : "Loading the 3D view…"
                }
                className={tab === t.id ? "tab tab-on" : "tab"}
                onClick={() => (t.id !== "3d" || view3d.C) && setTab(t.id)}
              >
                {t.label}
                {t.id === "3d" && !view3d.C && (
                  <span className="tab-note">{view3d.failed ? "unavailable" : "loading"}</span>
                )}
              </button>
            ))}
          </div>
          <div className="tabpanel" id="tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === "bay" ? (
              <BayPlanView />
            ) : tab === "3d" && view3d.C ? (
              <view3d.C />
            ) : (
              <UnitTable />
            )}
          </div>
        </section>
        <aside className="side">
          <Diagnostics />
          <Inspector />
        </aside>
      </div>
    </div>
  );
}
