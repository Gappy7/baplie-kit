import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type CreatedRefData,
  createRefData,
  embeddedDatasets,
  type RefDatasets,
} from "@baplie-kit/core/refdata";
import { SYNTH_OPERATORS } from "./generate.js";
import { cacheDir } from "./ports.js";

const FILES = {
  unlocode: "unlocode.json",
  terminals: "terminals.json",
  liners: "liners.json",
} as const;

/** Repo `data/build` (what `pnpm data:build` writes), found by walking up from this file. */
export function repoBuildDir(
  from: string = dirname(fileURLToPath(import.meta.url)),
): string | undefined {
  for (let dir = from, i = 0; i < 6; i++, dir = dirname(dir)) {
    if (existsSync(join(dir, "data", "build", "manifest.json"))) return join(dir, "data", "build");
  }
  return undefined;
}

/**
 * Embedded IMDG classes plus whatever real lists the user cache or `data/build` holds. The
 * fictional `SYNTH_OPERATORS` are added to a real liner list so generated plans stay clean.
 */
export function loadRefdata(
  dirs: readonly (string | undefined)[] = [cacheDir(), repoBuildDir()],
): CreatedRefData {
  const datasets: RefDatasets = { ...embeddedDatasets };
  for (const [id, file] of Object.entries(FILES)) {
    for (const dir of dirs) {
      if (dir && existsSync(join(dir, file))) {
        (datasets as Record<string, unknown>)[id] = JSON.parse(
          readFileSync(join(dir, file), "utf8"),
        );
        break;
      }
    }
  }
  if (datasets.liners) {
    const fictional = Object.fromEntries(
      SYNTH_OPERATORS.map(([code]) => [code, `Fictional operator ${code} (tools/synth)`]),
    );
    datasets.liners = { ...datasets.liners, ...fictional };
  }
  return createRefData(datasets);
}
