import { COLOR_MODES } from "../lib/colors.js";
import { useViewer } from "../store.js";
import { BayNavigator } from "./BayNavigator.js";
import { BaySection } from "./BaySection.js";
import { Legend } from "./Legend.js";

export function BayPlanView() {
  const data = useViewer((s) => s.data);
  const bayIndex = useViewer((s) => s.bay);
  const mode = useViewer((s) => s.colorMode);
  const setMode = useViewer((s) => s.setColorMode);
  const moveBay = useViewer((s) => s.moveBay);
  if (!data) return null;
  const bay = data.view.bays[bayIndex];
  const n = data.view.bays.length;
  return (
    <div className="bayplan">
      <div className="bayplan-bar">
        <div className="bay-title">
          <button
            type="button"
            className="icon-btn"
            onClick={() => moveBay(-1)}
            disabled={bayIndex === 0}
            aria-label="Previous bay"
          >
            ‹
          </button>
          <h2 aria-live="polite">{bay ? bay.label : "No bays"}</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={() => moveBay(1)}
            disabled={bayIndex >= n - 1}
            aria-label="Next bay"
          >
            ›
          </button>
          {bay && <span className="bay-count">{bay.units} units</span>}
        </div>
        <fieldset className="modes">
          <legend>Colour by</legend>
          {COLOR_MODES.map((m) => (
            <label key={m.id} className={mode === m.id ? "mode mode-on" : "mode"}>
              <input
                type="radio"
                name="color-mode"
                value={m.id}
                checked={mode === m.id}
                onChange={() => setMode(m.id)}
              />
              {m.label}
            </label>
          ))}
        </fieldset>
      </div>
      <BayNavigator />
      {bay ? (
        <>
          <BaySection bay={bay} />
          <Legend bay={bay} />
        </>
      ) : (
        <p className="empty-note">
          No unit in this plan has an ISO 9711 position (BBBRRTT), so there is no bay to draw. The
          Table tab lists every unit.
        </p>
      )}
      {data.view.counts.unplaced > 0 && bay && (
        <p className="fine">
          {data.view.counts.unplaced} units have no ISO 9711 position and appear in the Table only.
        </p>
      )}
    </div>
  );
}
