import { COLOR_MODES } from "../lib/colors.js";
import { useViewer } from "../store.js";

/** The "Colour by" radio group, shared by the bay plan and the 3D view. */
export function ColorModes() {
  const mode = useViewer((s) => s.colorMode);
  const setMode = useViewer((s) => s.setColorMode);
  return (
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
  );
}
