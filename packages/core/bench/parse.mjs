// Usage: pnpm --filter @baplie-kit/core bench:parse   (builds dist first)
// End-to-end parseBaplie on a synthetic 20 000-container BAPLIE 3.1 message. The message is
// generated from the cell pattern of an authored fixture; no real operational data.
import { readFileSync } from "node:fs";
import { parseBaplie } from "../dist/index.js";

const CONTAINERS = 20_000;
const fixture = new URL(
  "../../../fixtures/authored/v3/01-full-final-sizes-vgm-empty.edi",
  import.meta.url,
);
const segs = readFileSync(fixture, "latin1")
  .split("'")
  .map((s) => s.trim())
  .filter(Boolean);

const unh = segs.findIndex((s) => s.startsWith("UNH+"));
const first = segs.findIndex((s) => s.startsWith("LOC+147+"));
const cntEnd = segs.findIndex((s, i) => i > first && s.startsWith("CNT+8:"));
const head = segs.slice(unh, first); // UNH … UNS+D
const cell = segs.slice(first, cntEnd + 1); // one LOC+147 group
const unb = segs.slice(0, unh);

const pad = (n, w) => String(n).padStart(w, "0");
const cells = [];
for (let i = 0; i < CONTAINERS; i++) {
  const bay = 1 + Math.floor(i / 200);
  const pos = `${pad(bay, 3)}${pad(i % 20, 2)}${pad(82 + 2 * Math.floor((i % 200) / 20), 2)}`;
  cells.push(
    ...cell.map((s) =>
      s.startsWith("LOC+147+")
        ? `LOC+147+${pos}:9711:5`
        : s.replace(/KITU\d{7}/, `KITU${pad(i, 7)}`),
    ),
  );
}
const body = [...head, ...cells];
const lines = [...unb, ...body, `UNT+${body.length + 1}+KITM1`, "UNZ+1+KITIC1"];
const input = new TextEncoder().encode(`${lines.join("'\n")}'\n`);
const mb = input.length / 1024 / 1024;

parseBaplie(input); // warm-up
const runs = 5;
const times = [];
let out;
for (let i = 0; i < runs; i++) {
  const t = performance.now();
  out = parseBaplie(input);
  times.push(performance.now() - t);
}
const best = Math.min(...times);
const median = [...times].sort((a, b) => a - b)[runs >> 1];
const equipment = out.plan.locations.reduce((n, l) => n + l.equipment.length, 0);
console.log(
  `parseBaplie: ${mb.toFixed(1)} MB, ${lines.length} segments, ${equipment} containers, ` +
    `${out.diagnostics.length} diagnostics`,
);
console.log(
  `best ${best.toFixed(0)} ms (${(mb / (best / 1000)).toFixed(1)} MB/s), ` +
    `median ${median.toFixed(0)} ms (${(mb / (median / 1000)).toFixed(1)} MB/s), ${runs} runs`,
);
