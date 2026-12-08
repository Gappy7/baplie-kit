import imdg from "./generated/imdg-classes.json" with { type: "json" };
import manifest from "./generated/manifest.json" with { type: "json" };
import type { Manifest, RefDatasets } from "./types.js";

/** Datasets whose license allows redistribution: committed under `generated/` and embedded. */
export const embeddedDatasets: RefDatasets = { imdg };

/** Versions and counts of every dataset, embedded or not, as of the last `pnpm data:build`. */
export const embeddedManifest = manifest as Manifest;
