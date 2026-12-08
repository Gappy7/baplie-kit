// Usage: pnpm --filter @baplie-kit/core bench   (builds dist first)
import { iterSegments, tokenize } from "../dist/index.js";

const TARGET = 5 * 1024 * 1024;
const body = [];
let bytes = 0;
let n = 2; // UNH + UNT
for (let i = 0; bytes < TARGET; i++) {
  const bay = String(1 + (i % 99)).padStart(2, "0");
  const segs = [
    `LOC+147+${bay}${String(i % 20).padStart(2, "0")}${String(i % 14).padStart(2, "0")}::5`,
    `MEA+WT++KGM:${10000 + (i % 20000)}`,
    `LOC+9+DEHAM:139:6`,
    `LOC+11+NLRTM:139:6`,
    `EQD+CN+ABCU${String(1000000 + i).slice(-7)}+22G1:102:5++5`,
    `FTX+AAA+++Synthetic cargo ?+ item ${i}`,
  ];
  for (const s of segs) {
    body.push(`${s}'`);
    bytes += s.length + 2;
    n++;
  }
}
const text = `UNB+UNOA:2+SYNTH+SYNTH+261208:0930+1'UNH+1+BAPLIE:D:95B:UN:SMDG22'\n${body.join("\n")}\nUNT+${n}+1'UNZ+1+1'\n`;
const input = new TextEncoder().encode(text);
const mb = input.length / 1024 / 1024;

function bench(name, fn) {
  fn(); // warm-up
  const runs = 5;
  let best = Number.POSITIVE_INFINITY;
  let out;
  for (let i = 0; i < runs; i++) {
    const t = performance.now();
    out = fn();
    best = Math.min(best, performance.now() - t);
  }
  console.log(
    `${name}: best of ${runs} ${best.toFixed(0)} ms -> ${(mb / (best / 1000)).toFixed(0)} MB/s`,
  );
  return out;
}

const r = bench("tokenize (materialized)", () => tokenize(input));
bench("iterSegments (streaming)  ", () => {
  let n = 0;
  for (const _ of iterSegments(input)) n++;
  return n;
});
console.log(
  `${mb.toFixed(1)} MB, ${r.segments.length} segments, ${r.diagnostics.length} diagnostics (target >= 50 MB/s)`,
);
