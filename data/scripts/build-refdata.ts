// Builds compact JSON from data/raw/ (see fetch-refdata.ts) with the same builders as
// `baplie-kit refdata fetch`. Redistributable datasets go to packages/core/src/refdata/generated/
// (committed, embedded); the others to data/build/ (gitignored, same layout as the user cache).
// generated/manifest.json lists every dataset, so a monthly refresh shows what changed.
// Usage: node data/scripts/build-refdata.ts
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { BUILDERS } from "../../packages/cli/src/refdata/build.ts";
import { REFDATA_SOURCES } from "../../packages/cli/src/refdata/sources.ts";

type DatasetId = keyof typeof REFDATA_SOURCES;
interface Entry {
  version: string;
  count: number;
  retrievedAt: string;
  sha256: string;
  source: string;
  embedded: boolean;
  file: string;
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const generated = resolve(root, "packages/core/src/refdata/generated");
const local = resolve(root, "data/build");
const yaml = parse(await readFile(resolve(root, "data/sources.yaml"), "utf8")) as {
  sources: { id: string; redistribute?: boolean; sha256?: string; retrievedAt?: string }[];
};

const entries: Partial<Record<DatasetId, Entry>> = {};
await mkdir(generated, { recursive: true });
await mkdir(local, { recursive: true });
for (const [id, src] of Object.entries(REFDATA_SOURCES) as [
  DatasetId,
  (typeof REFDATA_SOURCES)[DatasetId],
][]) {
  const meta = yaml.sources.find((s) => s.id === src.source);
  if (!meta?.sha256 || !meta.retrievedAt) throw new Error(`${src.source}: run data:fetch first`);
  if (meta.redistribute !== src.redistribute) {
    throw new Error(`${src.source}: redistribute differs between sources.yaml and the builders`);
  }
  const built = BUILDERS[id](await readFile(resolve(root, "data/raw", src.raw)));
  const dir = src.redistribute ? generated : local;
  await writeFile(resolve(dir, src.file), `${JSON.stringify(built.data)}\n`);
  entries[id] = {
    version: built.version,
    count: built.count,
    retrievedAt: String(meta.retrievedAt),
    sha256: meta.sha256,
    source: src.source,
    embedded: src.redistribute,
    file: src.file,
  };
  console.log(
    `${id}: ${built.count} entries, version ${built.version}${src.redistribute ? "" : " (not committed)"}`,
  );
}
const write = (dir: string, datasets: Partial<Record<DatasetId, Entry>>) =>
  writeFile(resolve(dir, "manifest.json"), `${JSON.stringify({ schema: 1, datasets }, null, 2)}\n`);
await write(generated, entries);
await write(local, Object.fromEntries(Object.entries(entries).filter(([, e]) => !e.embedded)));
