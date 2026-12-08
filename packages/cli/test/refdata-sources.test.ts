/// <reference types="node" />
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { REFDATA_SOURCES } from "../src/refdata/sources.ts";

interface Source {
  id: string;
  dataset?: string;
  license?: string;
  redistribute?: boolean | string;
  reason?: string;
  sha256?: string;
  retrievedAt?: string;
  download?: { url: string; path: string }[];
}
const yaml = parse(
  readFileSync(fileURLToPath(new URL("../../../data/sources.yaml", import.meta.url)), "utf8"),
) as { sources: Source[] };

describe("data/sources.yaml and the builders' source table", () => {
  for (const [dataset, src] of Object.entries(REFDATA_SOURCES)) {
    it(`${dataset}: url, raw file and redistribute flag agree`, () => {
      const s = yaml.sources.find((x) => x.id === src.source);
      expect(s?.dataset).toBe(dataset);
      const url = s?.download?.[0]?.url as string;
      // A versioned file name is found on the publisher's page: the manifest holds the last one.
      if (src.resolve) expect(url).toMatch(new RegExp(src.resolve.pattern.slice(6, -1)));
      else expect(url).toBe(src.url);
      expect(s?.download?.[0]?.path).toBe(`data/raw/${src.raw}`);
      expect(s?.redistribute).toBe(src.redistribute);
      expect(s?.reason).toBeTruthy();
      expect(s?.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(s?.retrievedAt).toBeTruthy();
      expect(s?.license).not.toMatch(/^verify$/);
    });
  }
});
