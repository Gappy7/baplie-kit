import { useEffect, useState } from "react";
import { ErrorBoundary } from "./components/ErrorBoundary.js";
import { ErrorState } from "./components/ErrorState.js";
import { Landing } from "./components/Landing.js";
import { Loading } from "./components/Loading.js";
import { NarrowNotice } from "./components/NarrowNotice.js";
import { TopBar } from "./components/TopBar.js";
import { Workspace } from "./components/Workspace.js";
import { loadFile } from "./lib/load.js";
import { useViewer } from "./store.js";

export const TITLE = "baplie-kit viewer";

export function App() {
  const status = useViewer((s) => s.status);
  const [dragging, setDragging] = useState(false);

  // Drop a file anywhere on the page.
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes("Files") ?? false;
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth++;
      setDragging(true);
    };
    const leave = () => {
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    };
    const over = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault();
    };
    const drop = (e: DragEvent) => {
      e.preventDefault();
      depth = 0;
      setDragging(false);
      const f = e.dataTransfer?.files[0];
      if (f) void loadFile(f);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
  }, []);

  return (
    <>
      <NarrowNotice />
      <div className="app">
        <TopBar />
        <ErrorBoundary>
          {status === "idle" && <Landing />}
          {status === "loading" && <Loading />}
          {status === "error" && <ErrorState />}
          {status === "ready" && <Workspace />}
        </ErrorBoundary>
        {dragging && (
          <div className="drop-overlay" aria-hidden="true">
            <p>Drop the BAPLIE file to open it</p>
          </div>
        )}
      </div>
    </>
  );
}
