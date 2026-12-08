import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import {
  ConfigError,
  PRESET_NAMES,
  type PresetName,
  RULES,
  resolveConfig,
  withPreset,
} from "@baplie-kit/validate";
import { UsageError } from "./errors.js";
import { displayPath, type Io } from "./io.js";

export const CONFIG_FILE = ".bapliekitrc.json";

async function readIfExists(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw err;
  }
}

/** Nearest `.bapliekitrc.json` from `cwd` upwards. */
export async function discoverConfig(cwd: string): Promise<string | undefined> {
  let dir = resolve(cwd);
  for (;;) {
    const file = join(dir, CONFIG_FILE);
    try {
      await readFile(file);
      return file;
    } catch {
      // not here (or unreadable): keep walking up
    }
    const up = dirname(dir);
    if (up === dir) return undefined;
    dir = up;
  }
}

/**
 * The config object for `validate()`: the file (explicit `--config`, else discovered) layered over
 * the preset. Resolved once here so a bad config fails with exit 2 before any input is read.
 */
export async function loadSettings(
  io: Io,
  opts: { config?: string; preset?: string },
): Promise<{ config: unknown; source?: string }> {
  const preset = opts.preset ?? "recommended";
  if (!PRESET_NAMES.includes(preset as PresetName)) {
    throw new UsageError(`unknown preset "${preset}" (expected ${PRESET_NAMES.join(" or ")})`);
  }
  const file =
    opts.config !== undefined ? resolve(io.cwd, opts.config) : await discoverConfig(io.cwd);
  let parsed: unknown;
  if (file !== undefined) {
    const text = await readIfExists(file).catch((err: NodeJS.ErrnoException) => {
      throw new UsageError(`config ${displayPath(file, io.cwd)}: cannot read (${err.code})`);
    });
    if (text === undefined) {
      throw new UsageError(`config ${displayPath(file, io.cwd)}: no such file`);
    }
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      throw new UsageError(
        `config ${displayPath(file, io.cwd)}: invalid JSON (${(err as Error).message})`,
      );
    }
  }
  const config = withPreset(preset as PresetName, parsed);
  try {
    resolveConfig(config, RULES);
  } catch (err) {
    if (err instanceof ConfigError) {
      const where = file ? ` ${displayPath(file, io.cwd)}` : "";
      throw new UsageError(`invalid config${where}: ${err.message}`);
    }
    throw err;
  }
  return file === undefined ? { config } : { config, source: file };
}
