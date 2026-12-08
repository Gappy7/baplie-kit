/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { createRefData, embeddedDatasets, embeddedManifest } from "../src/refdata/index.js";

const generated = fileURLToPath(new URL("../src/refdata/generated/", import.meta.url));
const BUDGET = 1024 * 1024;

describe("embedded reference data", () => {
  it("fits the 1 MB gzipped budget", () => {
    // Everything under generated/ is committed and ends up in the bundle.
    const total = readdirSync(generated)
      .filter((f) => f.endsWith(".json"))
      .reduce((n, f) => n + gzipSync(readFileSync(join(generated, f))).length, 0);
    expect(total).toBeLessThanOrEqual(BUDGET);
  });

  it("embeds only datasets the manifest marks as redistributable", () => {
    const embedded = Object.entries(embeddedManifest.datasets)
      .filter(([, e]) => e?.embedded)
      .map(([id]) => id)
      .sort();
    expect(Object.keys(embeddedDatasets).sort()).toEqual(embedded);
    for (const e of Object.values(embeddedManifest.datasets)) {
      if (e && !e.embedded) expect(readdirSync(generated)).not.toContain(e.file);
    }
  });

  it("matches the manifest counts and serves IMDG classes", () => {
    expect(embeddedDatasets.imdg?.length).toBe(embeddedManifest.datasets.imdg?.count);
    const r = createRefData(embeddedDatasets);
    expect(r.lookupImdgClass?.("2.1")?.name).toBe("Gases");
    expect(r.lookupImdgClass?.("9.9")).toBeUndefined();
  });
});
