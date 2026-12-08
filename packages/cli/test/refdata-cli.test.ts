/// <reference types="node" />
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { main } from "../src/cli.js";
import type { Io } from "../src/io.js";
import { cacheDir } from "../src/refdata/cache.ts";
import { LINERS_ROWS, makeXlsx, makeZip, TERMINALS_CSV, UNLOCODE_CSV } from "./refdata-helpers.ts";
import { FIXTURES } from "./run.js";

const LINER_PAGE = "https://smdg.org/documents/smdg-code-lists/smdg-liner-code-list/";
const FILES: Record<string, Uint8Array | string> = {
  "https://unlocode.unece.org/downloads/unlocode-latest.zip": makeZip({
    "release/csv/UNLOCODE CodeListPart1.csv": `${UNLOCODE_CSV}\n,NL,RTM,Rotterdam,Rotterdam,ZH,12345---,AF,0501,,5155N 00430E,`,
  }),
  [LINER_PAGE]:
    '<a href="/wp-content/uploads/Codelists/lines/SMDG-Liner-codes-list-20990101.xlsx">',
  "https://smdg.org/wp-content/uploads/Codelists/lines/SMDG-Liner-codes-list-20990101.xlsx":
    makeXlsx(LINERS_ROWS),
};
const TERMINALS_URL =
  "https://raw.githubusercontent.com/smdg-org/Terminal-Code-List/master/SMDG%20Terminal%20Code%20List.csv";
FILES[TERMINALS_URL] = TERMINALS_CSV;

const fakeFetch = (async (url: string | URL | Request) => {
  const body = FILES[String(url)];
  if (body === undefined) return new Response("not found", { status: 404 });
  return new Response(typeof body === "string" ? body : Buffer.from(body));
}) as typeof fetch;

let cache: string;
beforeAll(() => {
  cache = mkdtempSync(join(tmpdir(), "baplie-kit-refdata-"));
});
afterAll(() => rmSync(cache, { recursive: true, force: true }));

async function cli(args: string[], over: Partial<Io> = {}) {
  let stdout = "";
  let stderr = "";
  const io: Io = {
    cwd: FIXTURES,
    env: { NO_COLOR: "1", BAPLIE_KIT_CACHE_DIR: join(cache, "cache") },
    stdoutIsTTY: false,
    stdout: (s) => {
      stdout += s;
    },
    stderr: (s) => {
      stderr += s;
    },
    readStdin: async () => new Uint8Array(),
    fetch: fakeFetch,
    ...over,
  };
  const code = await main(args, io);
  return { code, stdout, stderr };
}

describe("cacheDir", () => {
  it("follows each platform's convention", () => {
    expect(cacheDir({ XDG_CACHE_HOME: "/x" }, "linux", "/h")).toBe("/x/baplie-kit/refdata");
    expect(cacheDir({}, "linux", "/h")).toBe("/h/.cache/baplie-kit/refdata");
    expect(cacheDir({}, "darwin", "/h")).toBe("/h/Library/Caches/baplie-kit/refdata");
    const win = "C:\\Users\\u\\AppData\\Local\\baplie-kit\\refdata";
    expect(cacheDir({ LOCALAPPDATA: "C:\\Users\\u\\AppData\\Local" }, "win32", "C:\\h")).toBe(win);
    expect(cacheDir({}, "win32", "C:\\Users\\u")).toBe(win);
    expect(cacheDir({ BAPLIE_KIT_CACHE_DIR: "/c", XDG_CACHE_HOME: "/x" }, "linux", "/h")).toBe(
      "/c",
    );
  });
});

describe("refdata info and fetch", () => {
  it("reports what is missing before any fetch", async () => {
    const r = await cli(["refdata", "info"]);
    expect(r.code).toBe(0);
    expect(r.stdout).toMatch(/unlocode\s+missing/);
    expect(r.stdout).toMatch(/imdg\s+embedded\s+20 entries/);
    expect(r.stdout).toContain("rules that need them are skipped");
  });

  it("fetch downloads, builds and caches the non-redistributable lists", async () => {
    const r = await cli(["refdata", "fetch"]);
    expect(r).toMatchObject({ code: 0, stderr: "" });
    expect(r.stdout).toMatch(/unlocode\s+4 entries/);
    expect(r.stdout).toMatch(/liners\s+2 entries, version v20261028/);
    expect(readdirSync(join(cache, "cache")).sort()).toEqual([
      "liners.json",
      "manifest.json",
      "terminals.json",
      "unlocode.json",
    ]);
    const manifest = JSON.parse(readFileSync(join(cache, "cache", "manifest.json"), "utf8"));
    expect(manifest.datasets.unlocode).toMatchObject({ count: 4, embedded: false });
  });

  it("info then shows cached datasets with their location, as JSON too", async () => {
    const text = await cli(["refdata", "info"]);
    expect(text.stdout).toMatch(/unlocode\s+cached\s+4 entries/);
    expect(text.stdout).toContain(join(cache, "cache", "unlocode.json"));
    const json = JSON.parse((await cli(["refdata", "info", "--format", "json"])).stdout);
    expect(json.datasets.map((d: { status: string }) => d.status)).toEqual([
      "cached",
      "cached",
      "cached",
      "embedded",
    ]);
  });

  it("fails with exit 4 and keeps going when a download fails", async () => {
    const down = (async (url: string | URL | Request) =>
      String(url).includes("unece")
        ? new Response("", { status: 503 })
        : fakeFetch(url)) as typeof fetch;
    const r = await cli(["refdata", "fetch"], { fetch: down });
    expect(r.code).toBe(4);
    expect(r.stderr).toContain("refdata unlocode: HTTP 503");
    expect(r.stderr).toContain("could not fetch: unlocode");
  });

  it("rejects unknown subcommands and options", async () => {
    expect((await cli(["refdata"])).code).toBe(2);
    expect((await cli(["refdata", "nope"])).code).toBe(2);
    expect((await cli(["refdata", "fetch", "--format", "json"])).stderr).toContain(
      "--format is not valid",
    );
  });
});

describe("validate uses the cache unless --no-refdata", () => {
  it("reports a port that is not in the cached UN/LOCODE list", async () => {
    const on = await cli(["validate", "clean.edi", "--format", "json"]);
    const ids = (r: { stdout: string }) =>
      JSON.parse(r.stdout).files[0].diagnostics.map(
        (d: { ruleId?: string; id?: string }) => d.ruleId ?? d.id,
      );
    expect(ids(on)).toContain("BPL-HDR-003");
    const off = await cli(["validate", "clean.edi", "--format", "json", "--no-refdata"]);
    expect(ids(off)).not.toContain("BPL-HDR-003");
  });

  it("runs without a cache (refdata rules are skipped)", async () => {
    const r = await cli(["validate", "clean.edi", "--format", "json"], {
      env: { NO_COLOR: "1", BAPLIE_KIT_CACHE_DIR: join(cache, "empty") },
    });
    expect(r.code).toBe(0);
    expect(JSON.parse(r.stdout).files[0].rulesSkipped.map((s: { id: string }) => s.id)).toContain(
      "BPL-HDR-003",
    );
  });
});
