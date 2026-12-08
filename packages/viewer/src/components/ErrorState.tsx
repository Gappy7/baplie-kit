import { DEMOS } from "../lib/demos.js";
import { loadDemo } from "../lib/load.js";
import { type ErrorKind, useViewer } from "../store.js";
import { FileButton } from "./FileButton.js";

const TITLE: Record<ErrorKind, string> = {
  empty: "This file is empty",
  "too-large": "This file is too large",
  "not-baplie": "This is not a BAPLIE file",
  worker: "The file could not be processed",
  timeout: "Processing took too long",
  read: "The file could not be read",
};

const HINT: Record<ErrorKind, string> = {
  empty: "Check that the export finished, then open the file again.",
  "too-large":
    "Full vessel plans are usually under 5 MB. Check that this is a single BAPLIE interchange.",
  "not-baplie":
    "The viewer reads UN/EDIFACT BAPLIE messages (SMDG 2.2.1 and 3.1). Other EDIFACT messages, such as MOVINS or COPRAR, are not supported.",
  worker:
    "Reload the page and try again. If it happens again with this file, please open an issue.",
  timeout: "The file may be malformed or very large. Reload the page and try again.",
  read: "The browser could not read the file. Try opening it again.",
};

export function ErrorState() {
  const error = useViewer((s) => s.error);
  const featured = DEMOS[0];
  if (!error) return null;
  return (
    <main className="state">
      <div className="state-box state-error" role="alert" data-error-kind={error.kind}>
        <h1>{TITLE[error.kind]}</h1>
        <p className="state-message">{error.message}</p>
        <p>{HINT[error.kind]}</p>
        <div className="landing-actions">
          <FileButton className="btn btn-primary">Open another file</FileButton>
          {featured && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void loadDemo(featured)}
            >
              Try the demo with issues
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
