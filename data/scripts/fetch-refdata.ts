// Downloads the reference datasets of data/sources.yaml (entries with a `download` list) into the
// gitignored data/raw/. When a file's sha256 differs from the recorded one, sha256 and retrievedAt
// are updated in the manifest (comments are kept). Usage: node data/scripts/fetch-refdata.ts
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseDocument } from "yaml";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const file = resolve(root, "data/sources.yaml");
const doc = parseDocument(await readFile(file, "utf8"));
const today = new Date().toISOString().slice(0, 10);

let failed = 0;
for (const node of (doc.get("sources") as { items: { toJSON(): unknown }[] }).items) {
  const source = node.toJSON() as {
    id: string;
    download?: { url: string; path: string }[];
    sha256?: string;
  };
  if (!source.download) continue;
  // One file per dataset: the dataset's sha256 is that file's.
  const [item] = source.download;
  if (!item) continue;
  const res = await fetch(item.url, { headers: { "user-agent": "baplie-kit-data-fetch" } });
  if (!res.ok) {
    console.error(`FAIL ${source.id}: HTTP ${res.status} ${item.url}`);
    failed++;
    continue;
  }
  const bytes = Buffer.from(await res.arrayBuffer());
  const sha = createHash("sha256").update(bytes).digest("hex");
  const dest = resolve(root, item.path);
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, bytes);
  const changed = sha !== source.sha256;
  if (changed) {
    const entry = (
      doc.get("sources") as { items: { set(k: string, v: string): void }[] }
    ).items.find((n) => (n as unknown as { get(k: string): string }).get("id") === source.id);
    entry?.set("sha256", sha);
    entry?.set("retrievedAt", today);
  }
  console.log(`${changed ? "new " : "same"} ${item.path} ${sha.slice(0, 12)}`);
}
await writeFile(file, String(doc));
process.exit(failed ? 1 : 0);
