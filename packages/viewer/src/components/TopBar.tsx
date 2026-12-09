import { DEMOS } from "../lib/demos.js";
import { loadDemo } from "../lib/load.js";
import { useViewer } from "../store.js";
import { FileButton } from "./FileButton.js";

export function TopBar() {
  const status = useViewer((s) => s.status);
  const fileName = useViewer((s) => s.fileName);
  const reset = useViewer((s) => s.reset);
  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={reset} title="Back to the start page">
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
          <rect x="1" y="9" width="8" height="5" />
          <rect x="11" y="9" width="8" height="5" />
          <rect x="6" y="3" width="8" height="5" />
          <path d="M1 16h18l-2 3H3z" />
        </svg>
        baplie-kit
      </button>
      {status !== "idle" && fileName && (
        <span className="topbar-file" title={fileName}>
          {fileName}
        </span>
      )}
      <div className="topbar-actions">
        <label className="demo-picker">
          <span>Demo</span>
          <select
            value=""
            onChange={(e) => {
              const d = DEMOS.find((x) => x.id === e.target.value);
              if (d) void loadDemo(d);
            }}
          >
            <option value="" disabled>
              Choose a demo plan
            </option>
            {DEMOS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({d.detail})
              </option>
            ))}
          </select>
        </label>
        <FileButton className="btn btn-quiet">Open a file</FileButton>
        <span
          className="privacy"
          title="Files are read and checked in this tab. Nothing is uploaded."
        >
          Your file never leaves your browser
        </span>
      </div>
    </header>
  );
}
