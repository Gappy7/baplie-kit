import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, posix, win32 } from "node:path";
import {
  type createRefData,
  DATASET_IDS,
  type DatasetId,
  type Manifest,
  type ManifestEntry,
  type RefDatasets,
} from "@baplie-kit/core/refdata";

/**
 * Where `baplie-kit refdata fetch` keeps the datasets it may not redistribute:
 * `$BAPLIE_KIT_CACHE_DIR`, else `$XDG_CACHE_HOME/baplie-kit/refdata` (Linux, default `~/.cache`),
 * `~/Library/Caches/baplie-kit/refdata` (macOS) or `%LOCALAPPDATA%\baplie-kit\refdata` (Windows).
 */
export function cacheDir(
  env: Record<string, string | undefined>,
  platform: NodeJS.Platform = process.platform,
  home: string = homedir(),
): string {
  if (env.BAPLIE_KIT_CACHE_DIR) return env.BAPLIE_KIT_CACHE_DIR;
  // Joined with the target platform's separator, so the result does not depend on the host.
  if (platform === "win32") {
    const base = env.LOCALAPPDATA || win32.join(home, "AppData", "Local");
    return win32.join(base, "baplie-kit", "refdata");
  }
  if (platform === "darwin") return posix.join(home, "Library", "Caches", "baplie-kit", "refdata");
  return posix.join(env.XDG_CACHE_HOME || posix.join(home, ".cache"), "baplie-kit", "refdata");
}

export interface CachedDatasets {
  datasets: RefDatasets;
  manifest: Manifest;
  /** Problems found reading the cache (a corrupt file is skipped, not fatal). */
  warnings: string[];
}

async function readJson(path: string): Promise<unknown | undefined> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw err;
  }
  return JSON.parse(text);
}

export async function readCache(dir: string): Promise<CachedDatasets> {
  const out: CachedDatasets = { datasets: {}, manifest: { schema: 1, datasets: {} }, warnings: [] };
  let manifest: Manifest | undefined;
  try {
    manifest = (await readJson(join(dir, "manifest.json"))) as Manifest | undefined;
  } catch (err) {
    out.warnings.push(`refdata cache ${dir}: unreadable manifest (${(err as Error).message})`);
  }
  if (manifest?.schema !== 1) return out;
  for (const id of DATASET_IDS) {
    const entry = manifest.datasets[id];
    if (!entry) continue;
    try {
      const data = await readJson(join(dir, entry.file));
      if (data === undefined) throw new Error("file is missing");
      (out.datasets as Record<string, unknown>)[id] = data;
      (out.manifest.datasets as Record<string, ManifestEntry>)[id] = entry;
    } catch (err) {
      out.warnings.push(`refdata cache: ${entry.file} skipped (${(err as Error).message})`);
    }
  }
  return out;
}

/** Writes one dataset and updates the manifest; files are renamed into place. */
export async function writeCache(
  dir: string,
  id: DatasetId,
  data: unknown,
  entry: ManifestEntry,
): Promise<void> {
  await mkdir(dir, { recursive: true });
  const put = async (name: string, text: string) => {
    const tmp = join(dir, `${name}.tmp`);
    await writeFile(tmp, text);
    await rename(tmp, join(dir, name));
  };
  await put(entry.file, `${JSON.stringify(data)}\n`);
  const { manifest } = await readCache(dir);
  manifest.datasets[id] = entry;
  await put("manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);
}

export type Origin = "embedded" | "cached";
export interface LoadedRefData {
  refdata: ReturnType<typeof createRefData>;
  /** Per dataset: where it came from; absent = not available. */
  origins: Partial<Record<DatasetId, { origin: Origin; entry: ManifestEntry; path?: string }>>;
  warnings: string[];
  dir: string;
}
