// Markdown summary of what changed between two generated/manifest.json files, for the body of the
// monthly refresh PR. Usage: node data/scripts/diff-manifest.ts <old.json> <new.json>
import { readFile } from "node:fs/promises";

interface Entry {
  version: string;
  count: number;
  retrievedAt: string;
  sha256: string;
  embedded: boolean;
}
type Manifest = { datasets: Record<string, Entry> };

const [oldPath, newPath] = process.argv.slice(2);
if (!oldPath || !newPath) {
  console.error("usage: diff-manifest.ts <old.json> <new.json>");
  process.exit(2);
}
const read = async (p: string): Promise<Manifest> => {
  try {
    return JSON.parse(await readFile(p, "utf8")) as Manifest;
  } catch {
    return { datasets: {} };
  }
};
const before = await read(oldPath);
const after = await read(newPath);

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const rows: string[] = [];
let changed = 0;
for (const id of [...new Set([...Object.keys(before.datasets), ...Object.keys(after.datasets)])]) {
  const a = before.datasets[id];
  const b = after.datasets[id];
  const where = (b ?? a)?.embedded ? "committed" : "not committed";
  let change = "unchanged";
  if (!a) change = "new";
  else if (!b) change = "removed";
  else if (a.sha256 !== b.sha256) {
    change = `changed: version ${a.version} → ${b.version}, entries ${a.count} → ${b.count} (${signed(b.count - a.count)})`;
  }
  if (change !== "unchanged") changed++;
  rows.push(`| \`${id}\` | ${where} | ${b?.version ?? "-"} | ${b?.count ?? "-"} | ${change} |`);
}
console.log(
  [
    `Automated refresh of the reference datasets (\`data/sources.yaml\`): ${changed === 0 ? "no dataset changed" : `${changed} dataset(s) changed`}.`,
    "",
    "| Dataset | Output | Version | Entries | Change |",
    "|---|---|---|---|---|",
    ...rows,
    "",
    "Only datasets marked *committed* have their data in this PR; the others (UN/LOCODE, SMDG lists) are",
    "not redistributable, so only their manifest entry and the sha256 in `data/sources.yaml` change.",
    "Before merging, check the `license` and `redistribute` fields in `data/sources.yaml` against the",
    "publishers' pages: a changed license changes what may be committed.",
  ].join("\n"),
);
