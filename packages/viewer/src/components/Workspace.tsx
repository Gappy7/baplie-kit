import { useEffect } from "react";
import { useViewer, viewerStore } from "../store.js";
import { BayPlanView } from "./BayPlanView.js";
import { Diagnostics } from "./Diagnostics.js";
import { Header } from "./Header.js";
import { Inspector } from "./Inspector.js";
import { UnitTable } from "./UnitTable.js";

const TABS = [
  { id: "bay", label: "Bay plan" },
  { id: "3d", label: "3D", note: "coming in a later release" },
  { id: "table", label: "Table" },
] as const;

const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA");

export function Workspace() {
  const tab = useViewer((s) => s.tab);
  const setTab = useViewer((s) => s.setTab);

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
                aria-disabled={t.id === "3d"}
                title={"note" in t ? `3D view: ${t.note}` : undefined}
                className={tab === t.id ? "tab tab-on" : "tab"}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                {"note" in t && <span className="tab-note">soon</span>}
              </button>
            ))}
          </div>
          <div className="tabpanel" id="tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === "bay" ? <BayPlanView /> : <UnitTable />}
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
