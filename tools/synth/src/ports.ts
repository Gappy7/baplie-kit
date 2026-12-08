import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** Well-known container ports (real UN/LOCODEs used as plain labels). */
export const BUILTIN_PORTS = [
  "CNSHA",
  "CNNGB",
  "CNSZX",
  "HKHKG",
  "KRPUS",
  "SGSIN",
  "MYPKG",
  "LKCMB",
  "AEJEA",
  "EGPSD",
  "ESALG",
  "ESVLC",
  "MAPTM",
  "ITGOA",
  "FRLEH",
  "BEANR",
  "NLRTM",
  "DEHAM",
  "GBLGP",
  "GBFXT",
  "USNYC",
  "USSAV",
  "USCHS",
  "USLAX",
  "PAMIT",
  "BRSSZ",
] as const;

/** Canned loops; the generator picks one by seed unless a rotation is given. */
export const BUILTIN_LOOPS: readonly (readonly string[])[] = [
  ["CNSHA", "CNNGB", "SGSIN", "ESALG", "NLRTM", "DEHAM", "BEANR", "GBLGP"],
  ["KRPUS", "CNSHA", "HKHKG", "SGSIN", "EGPSD", "ITGOA", "ESVLC", "FRLEH"],
  ["NLRTM", "DEHAM", "BEANR", "GBLGP", "USNYC", "USSAV", "PAMIT", "BRSSZ"],
  ["SGSIN", "MYPKG", "LKCMB", "AEJEA", "EGPSD", "MAPTM", "ESALG", "NLRTM"],
];

/** The cache directory of `baplie-kit refdata fetch` (same rules as packages/cli). */
export function cacheDir(env: Record<string, string | undefined> = process.env): string {
  if (env.BAPLIE_KIT_CACHE_DIR) return env.BAPLIE_KIT_CACHE_DIR;
  const home = homedir();
  if (process.platform === "win32")
    return join(env.LOCALAPPDATA || join(home, "AppData", "Local"), "baplie-kit", "refdata");
  if (process.platform === "darwin")
    return join(home, "Library", "Caches", "baplie-kit", "refdata");
  return join(env.XDG_CACHE_HOME || join(home, ".cache"), "baplie-kit", "refdata");
}

/**
 * Sea ports that have a container terminal in the SMDG list, sorted by code, from the refdata
 * cache. Empty when the cache has no UN/LOCODE and terminal datasets.
 */
export function cachedPorts(dir: string = cacheDir()): string[] {
  const read = (f: string): unknown => {
    const p = join(dir, f);
    return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as unknown) : undefined;
  };
  try {
    const un = read("unlocode.json") as readonly (readonly string[])[] | undefined;
    const tc = read("terminals.json") as Record<string, unknown> | undefined;
    if (!un || !tc) return [];
    return un
      .filter((r) => (r[3] ?? "").startsWith("1") && Object.hasOwn(tc, r[0] as string))
      .map((r) => r[0] as string)
      .sort();
  } catch {
    return [];
  }
}

export type PortsSource = "builtin" | "cache" | "auto";

/** Candidate ports for a rotation. `auto` uses the cache when it yields at least 8 ports. */
export function candidatePorts(source: PortsSource = "builtin"): readonly string[] {
  if (source !== "builtin") {
    const c = cachedPorts();
    if (c.length >= 8) return c;
    if (source === "cache") throw new Error("refdata cache has no UN/LOCODE + terminal datasets");
  }
  return BUILTIN_PORTS;
}
