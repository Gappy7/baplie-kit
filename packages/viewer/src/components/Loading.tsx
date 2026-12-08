import { useViewer } from "../store.js";

const STAGE = {
  parse: "Reading segments",
  validate: "Checking rules",
  index: "Laying out bays",
} as const;

export function Loading() {
  const name = useViewer((s) => s.fileName);
  const stage = useViewer((s) => s.stage);
  return (
    <main className="state" aria-busy="true">
      <div className="state-box" role="status">
        <div className="loader" aria-hidden="true">
          <span className="loader-box" />
          <span className="loader-box" />
          <span className="loader-box" />
        </div>
        <h1>Opening {name}</h1>
        <p>{stage ? `${STAGE[stage]}…` : "Reading the file…"}</p>
      </div>
    </main>
  );
}
