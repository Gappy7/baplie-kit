import { CATEGORICAL } from "../lib/colors.js";
import { DEMOS } from "../lib/demos.js";
import { loadDemo } from "../lib/load.js";
import { FileButton } from "./FileButton.js";

export const REPO_URL = "https://github.com/Gappy7/baplie-kit";
export const DOCS_URL = "https://github.com/Gappy7/baplie-kit#readme";

/** A drawn bay cross-section: hull, hatch cover and stacks, coloured by port of discharge. */
function SectionDrawing() {
  const W = 26;
  const H = 18;
  const rows = 13;
  const holdTiers = [5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 6, 5];
  const deckTiers = [3, 4, 5, 6, 6, 6, 5, 6, 6, 5, 4, 4, 2];
  const x0 = 30;
  const hatch = 150;
  const pick = (r: number, t: number) => CATEGORICAL[((r * 7 + t * 3 + (t > 3 ? 2 : 0)) % 5) as 0];
  const cells: React.JSX.Element[] = [];
  for (let r = 0; r < rows; r++) {
    for (let t = 0; t < (holdTiers[r] ?? 0); t++)
      cells.push(
        <rect
          key={`h${r}-${t}`}
          x={x0 + r * W + 1}
          y={hatch + 8 + t * H + 1}
          width={W - 2}
          height={H - 2}
          fill={pick(r, t)}
        />,
      );
    for (let t = 0; t < (deckTiers[r] ?? 0); t++)
      cells.push(
        <rect
          key={`d${r}-${t}`}
          x={x0 + r * W + 1}
          y={hatch - (t + 1) * H + 1}
          width={W - 2}
          height={H - 2}
          fill={pick(r, t + 4)}
        />,
      );
  }
  const right = x0 + rows * W;
  const bottom = hatch + 8 + 7 * H;
  return (
    <svg
      className="section-drawing"
      viewBox="0 0 400 300"
      role="img"
      aria-label="Drawing of a container bay seen from aft: stacks on deck above the hatch cover and in the hold below"
    >
      <path
        className="hull"
        d={`M${x0 - 14} ${hatch - 2} L${x0 - 14} ${bottom - 40} Q${x0 - 14} ${bottom + 8} ${x0 + 40} ${bottom + 8} L${right - 40} ${bottom + 8} Q${right + 14} ${bottom + 8} ${right + 14} ${bottom - 40} L${right + 14} ${hatch - 2}`}
      />
      <rect className="hatch" x={x0 - 2} y={hatch + 1} width={rows * W + 4} height={6} />
      {cells}
      <line className="waterline" x1={x0 - 26} x2={right + 26} y1={bottom - 34} y2={bottom - 34} />
    </svg>
  );
}

export function Landing() {
  const [featured, ...others] = DEMOS;
  return (
    <main className="landing">
      <div className="landing-copy">
        <h1>See a BAPLIE stowage plan bay by bay.</h1>
        <p className="lede">
          Open a BAPLIE file (SMDG 2.2.1 or 3.1) to get the vessel’s bay plan, every container in a
          table, and what the validator found, all in this tab.
        </p>
        <p className="assurance">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M8 1 2 3.5v4C2 11 4.6 14 8 15c3.4-1 6-4 6-7.5v-4z" />
          </svg>
          Your file never leaves your browser. Nothing is uploaded or tracked.
        </p>
        <div className="landing-actions">
          {featured && (
            <button
              type="button"
              className="btn btn-primary btn-big"
              onClick={() => void loadDemo(featured)}
            >
              Try the demo with issues
            </button>
          )}
          <FileButton className="btn btn-secondary btn-big">Open a file</FileButton>
        </div>
        <p className="hint">You can also drop a file anywhere on this page.</p>
        <div className="other-demos">
          <h2>Clean demo plans</h2>
          <ul>
            {others.map((d) => (
              <li key={d.id}>
                <button type="button" className="link-button" onClick={() => void loadDemo(d)}>
                  {d.title}
                </button>
                <span>{d.detail}</span>
              </li>
            ))}
          </ul>
          <p className="fine">
            Demo plans are synthetic: invented container owners, fictional operators.
          </p>
        </div>
        <nav className="landing-links" aria-label="Project">
          <a href={REPO_URL} rel="noreferrer">
            Source on GitHub
          </a>
          <a href={DOCS_URL} rel="noreferrer">
            Documentation
          </a>
        </nav>
        <p className="disclaimer">
          A data-quality and visualization tool. Not a loading computer; do not use it for
          operational safety decisions.
        </p>
      </div>
      <SectionDrawing />
    </main>
  );
}
