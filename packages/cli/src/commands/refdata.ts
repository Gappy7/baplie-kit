import { createHash } from "node:crypto";
import { join } from "node:path";
import { DATASET_IDS, type DatasetId, type ManifestEntry } from "@baplie-kit/core/refdata";
import { RefdataError } from "../errors.js";
import type { Io, Paint } from "../io.js";
import { BUILDERS } from "../refdata/build.ts";
import { cacheDir, writeCache } from "../refdata/cache.ts";
import { loadRefData } from "../refdata/load.ts";
import { REFDATA_SOURCES, resolveDownload } from "../refdata/sources.ts";

const LABEL: Record<DatasetId, string> = {
  unlocode: "UN/LOCODE (UNECE)",
  terminals: "SMDG Terminal Code List",
  liners: "SMDG Liner Code List",
  imdg: "IMDG classes",
};

/** Downloads and builds the datasets that are not redistributable into the user cache. */
export async function refdataFetchCommand(io: Io, c: Paint): Promise<number> {
  const get = io.fetch ?? fetch;
  const dir = cacheDir(io.env);
  const failures: string[] = [];
  for (const id of DATASET_IDS) {
    const src = REFDATA_SOURCES[id];
    if (src.redistribute) continue;
    try {
      const url = await resolveDownload(src, get);
      const res = await get(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
      const bytes = new Uint8Array(await res.arrayBuffer());
      const built = BUILDERS[id](bytes);
      const entry: ManifestEntry = {
        version: built.version,
        count: built.count,
        retrievedAt: new Date().toISOString().slice(0, 10),
        sha256: createHash("sha256").update(bytes).digest("hex"),
        source: src.source,
        embedded: false,
        file: src.file,
      };
      await writeCache(dir, id, built.data, entry);
      io.stdout(
        `${c.green("ok")}   ${id.padEnd(9)} ${built.count} entries, version ${built.version}\n`,
      );
    } catch (err) {
      failures.push(id);
      io.stderr(`baplie-kit: refdata ${id}: ${(err as Error).message}\n`);
    }
  }
  if (failures.length > 0) {
    throw new RefdataError(`could not fetch: ${failures.join(", ")}`);
  }
  io.stdout(
    `${c.dim(
      `Cached in ${dir}. These lists are downloaded from their publishers and stay on this machine: their terms do not allow redistribution.`,
    )}\n`,
  );
  return 0;
}

/** What reference data is available, and from where. */
export async function refdataInfoCommand(
  opts: { format: "text" | "json" },
  io: Io,
  c: Paint,
): Promise<number> {
  const loaded = await loadRefData(io);
  for (const w of loaded.warnings) io.stderr(`baplie-kit: ${w}\n`);
  const rows = DATASET_IDS.map((id) => {
    const o = loaded.origins[id];
    const src = REFDATA_SOURCES[id];
    return {
      dataset: id,
      name: LABEL[id],
      status: o?.origin ?? "missing",
      version: o?.entry.version ?? null,
      count: o?.entry.count ?? null,
      retrievedAt: o?.entry.retrievedAt ?? null,
      sha256: o?.entry.sha256 ?? null,
      location: o
        ? o.origin === "embedded"
          ? "embedded in @baplie-kit/core"
          : join(o.path ?? "", o.entry.file)
        : null,
      redistributable: src.redistribute,
      source: src.source,
    };
  });
  if (opts.format === "json") {
    io.stdout(`${JSON.stringify({ cacheDir: loaded.dir, datasets: rows }, null, 2)}\n`);
    return 0;
  }
  io.stdout(`Reference data (user cache: ${loaded.dir})\n`);
  for (const r of rows) {
    const status = r.status === "missing" ? c.yellow("missing ") : c.green(r.status.padEnd(8));
    const detail =
      r.status === "missing"
        ? c.dim("run `baplie-kit refdata fetch`")
        : `${String(r.count).padStart(6)} entries  version ${r.version}  retrieved ${r.retrievedAt}\n${" ".repeat(20)}${c.dim(`from ${r.location}`)}`;
    io.stdout(`  ${r.dataset.padEnd(10)}${status} ${detail}\n`);
  }
  const missing = rows.filter((r) => r.status === "missing");
  if (missing.length > 0) {
    io.stdout(
      `${c.dim(`Without ${missing.map((r) => r.dataset).join(", ")}, rules that need them are skipped.`)}\n`,
    );
  }
  return 0;
}
