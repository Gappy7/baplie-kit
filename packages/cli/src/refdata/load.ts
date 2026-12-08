import {
  createRefData,
  DATASET_IDS,
  embeddedDatasets,
  embeddedManifest,
  type RefDatasets,
} from "@baplie-kit/core/refdata";
import type { Io } from "../io.js";
import { cacheDir, type LoadedRefData, readCache } from "./cache.ts";

/** Embedded datasets plus the user cache; an embedded dataset wins over a cached one. */
export async function loadRefData(io: Pick<Io, "env">): Promise<LoadedRefData> {
  const dir = cacheDir(io.env);
  const cache = await readCache(dir);
  const datasets: RefDatasets = {};
  const origins: LoadedRefData["origins"] = {};
  for (const id of DATASET_IDS) {
    const embedded = embeddedDatasets[id];
    const entry = embeddedManifest.datasets[id];
    if (embedded !== undefined && entry) {
      (datasets as Record<string, unknown>)[id] = embedded;
      origins[id] = { origin: "embedded", entry };
    } else if (cache.datasets[id] !== undefined && cache.manifest.datasets[id]) {
      (datasets as Record<string, unknown>)[id] = cache.datasets[id];
      origins[id] = { origin: "cached", entry: cache.manifest.datasets[id], path: dir };
    }
  }
  return { refdata: createRefData(datasets), origins, warnings: cache.warnings, dir };
}
