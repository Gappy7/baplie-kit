// Downloads non-redistributable public BAPLIE samples listed in data/sources.yaml
// (entries with a `fetch` list) into the gitignored fixtures/public/ tree.
// Usage: node data/scripts/fetch-fixtures.ts   (Node >= 22.18 runs .ts natively)
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

interface FetchItem {
  url: string;
  path: string;
  sha256: string;
}
interface Source {
  id: string;
  fetch?: FetchItem[];
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const manifest = parse(await readFile(resolve(root, "data/sources.yaml"), "utf8")) as {
  sources: Source[];
};

let failed = 0;
for (const source of manifest.sources) {
  for (const item of source.fetch ?? []) {
    const res = await fetch(item.url);
    if (!res.ok) {
      console.error(`FAIL ${source.id}: HTTP ${res.status} ${item.url}`);
      failed++;
      continue;
    }
    const bytes = Buffer.from(await res.arrayBuffer());
    const sha = createHash("sha256").update(bytes).digest("hex");
    if (sha !== item.sha256) {
      console.error(`FAIL ${source.id}: sha256 mismatch for ${item.path} (got ${sha})`);
      failed++;
      continue;
    }
    const dest = resolve(root, item.path);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, bytes);
    console.log(`ok   ${item.path}`);
  }
}
process.exit(failed ? 1 : 0);
