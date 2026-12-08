import { readFile } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import { InputError } from "./errors.js";

/** Everything the commands touch outside the process, so tests can run them in-process. */
export interface Io {
  cwd: string;
  env: Record<string, string | undefined>;
  stdoutIsTTY: boolean;
  stdout(text: string): void;
  stderr(text: string): void;
  readStdin(): Promise<Uint8Array>;
  /** Network access for `refdata fetch`; tests inject a fake. Defaults to the global `fetch`. */
  fetch?: typeof fetch;
}

export const STDIN = "-";

export interface Input {
  /** Display path: relative to cwd, forward slashes, or `<stdin>`. */
  label: string;
  bytes: Uint8Array;
}

/** Relative to `cwd` with `/` separators on every platform (stable snapshots and SARIF uris). */
export function displayPath(path: string, cwd: string): string {
  const rel = relative(cwd, resolve(cwd, path));
  return (rel === "" ? path : isAbsolute(rel) ? rel : rel).replaceAll("\\", "/");
}

export async function readInput(path: string, io: Io): Promise<Input> {
  if (path === STDIN) return { label: "<stdin>", bytes: await io.readStdin() };
  try {
    return { label: displayPath(path, io.cwd), bytes: await readFile(resolve(io.cwd, path)) };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    const why =
      code === "ENOENT"
        ? "no such file"
        : code === "EISDIR"
          ? "is a directory"
          : (code ?? "unreadable");
    throw new InputError(`${displayPath(path, io.cwd)}: cannot read input (${why})`);
  }
}

export function colorEnabled(
  io: Io,
  flags: { color?: boolean | undefined; noColor?: boolean | undefined },
): boolean {
  if (flags.noColor) return false;
  if (io.env.NO_COLOR) return false;
  if (flags.color) return true;
  const force = io.env.FORCE_COLOR;
  if (force !== undefined && force !== "" && force !== "0") return true;
  return io.stdoutIsTTY && io.env.TERM !== "dumb";
}

export function paint(enabled: boolean) {
  const wrap = (open: number, close: number) => (s: string) =>
    enabled ? `\u001b[${open}m${s}\u001b[${close}m` : s;
  return {
    bold: wrap(1, 22),
    dim: wrap(2, 22),
    red: wrap(31, 39),
    yellow: wrap(33, 39),
    cyan: wrap(36, 39),
    green: wrap(32, 39),
  };
}
export type Paint = ReturnType<typeof paint>;
