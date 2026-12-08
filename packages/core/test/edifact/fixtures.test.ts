/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { tokenize } from "../../src/index.js";

const root = fileURLToPath(new URL("../../../../fixtures/authored", import.meta.url));
const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".edi") ? [p] : [];
  });
const files = walk(root);

describe("authored fixtures", () => {
  it("finds fixtures", () => expect(files.length).toBeGreaterThan(0));
  it.each(files.map((f) => [f.slice(root.length + 1), f] as const))(
    "%s tokenizes cleanly",
    (_n, f) => {
      const bytes = readFileSync(f);
      for (const input of [new Uint8Array(bytes), bytes.toString("latin1")]) {
        const r = tokenize(input);
        expect(r.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
        expect(r.segments.length).toBeGreaterThan(3);
      }
    },
  );
});
