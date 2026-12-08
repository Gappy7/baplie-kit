// Downloads the reference datasets of data/sources.yaml (entries with a `download` list) into the
// gitignored data/raw/. When a file's sha256 differs from the recorded one, sha256 and retrievedAt
// are updated in the manifest (comments are kept). Usage: node data/scripts/fetch-refdata.ts
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseDocument } from "yaml";
import { REFDATA_SOURCES, resolveDownload } from "../../packages/cli/src/refdata/sources.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const file = resolve(root, "data/sources.yaml");
const doc = parseDocument(await readFile(file, "utf8"));
const today = new Date().toISOString().slice(0, 10);

let failed = 0;
const sources = (doc.get("sources") as { toJSON(): unknown }).toJSON() as {
  id: string;
  download?: { url: string; path: string }[];
  sha256?: string;
}[];
for (const [i, source] of sources.entries()) {
  // One file per dataset: the dataset's sha256 is that file's.
  const item = source.download?.[0];
  if (!item) continue;
  // Versioned file names (SMDG Liner Code List) are resolved from the publisher's page.
  const known = Object.values(REFDATA_SOURCES).find((s) => s.source === source.id);
  let url = item.url;
  try {
    if (known) url = await resolveDownload(known, fetch);
  } catch (err) {
    console.error(`FAIL ${source.id}: ${(err as Error).message}`);
    failed++;
    continue;
  }
  const res = await fetch(url, { headers: { "user-agent": "baplie-kit-data-fetch" } });
  if (!res.ok) {
    console.error(`FAIL ${source.id}: HTTP ${res.status} ${url}`);
    failed++;
    continue;
  }
  const bytes = Buffer.from(await res.arrayBuffer());
  const sha = createHash("sha256").update(bytes).digest("hex");
  const dest = resolve(root, item.path);
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, bytes);
  if (url !== item.url) doc.setIn(["sources", i, "download", 0, "url"], url);
  const changed = sha !== source.sha256;
  if (changed) {
    doc.setIn(["sources", i, "sha256"], sha);
    doc.setIn(["sources", i, "retrievedAt"], today);
  }
  console.log(`${changed ? "new " : "same"} ${item.path} ${sha.slice(0, 12)}`);
}
await writeFile(file, String(doc));
process.exit(failed ? 1 : 0);
