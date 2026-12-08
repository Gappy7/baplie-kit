import { parseArgs } from "node:util";
import { provided, runBench } from "./bench.js";
import { loadRefdata } from "./refdata.js";

const { values: v } = parseArgs({
  options: {
    seeds: { type: "string" },
    "no-refdata": { type: "boolean" },
    verbose: { type: "boolean" },
  },
});
const n = Number(v.seeds ?? 20);
const seeds = Array.from({ length: n }, (_, i) => i + 1);
const refdata = v["no-refdata"] ? {} : loadRefdata();
const { cases, stats } = runBench(seeds, refdata);

const pct = (x: number) => (Number.isNaN(x) ? "    -" : `${(x * 100).toFixed(1).padStart(5)}%`);
console.log(
  `Mutation benchmark: ${n} seeds, reference data: ${[...provided(refdata)].join(", ") || "none"}`,
);
console.log("rule          cases skipped  recall precision");
for (const s of stats)
  console.log(
    `${s.rule.padEnd(13)} ${String(s.cases).padStart(5)} ${String(s.skipped).padStart(7)} ${pct(s.recall)} ${pct(s.precision)}`,
  );
const ran = cases.filter((c) => c.status === "ok");
const missed = ran.filter((c) => c.missed.length > 0);
const noisy = ran.filter((c) => c.unexpected.length > 0);
console.log(
  `total ${ran.length} cases run, ${cases.length - ran.length} skipped; recall ${pct(1 - missed.length / Math.max(1, ran.length))}, precision ${pct(1 - noisy.length / Math.max(1, ran.length))}`,
);
for (const c of [...missed, ...noisy].slice(0, v.verbose ? 1000 : 10))
  console.log(
    `  ${c.mutator} ${c.version} seed ${c.seed}: missed [${c.missed}] unexpected [${c.unexpected.join("; ")}]`,
  );
process.exitCode = missed.length + noisy.length > 0 ? 1 : 0;
