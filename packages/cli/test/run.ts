/// <reference types="node" />
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const PKG = fileURLToPath(new URL("..", import.meta.url));
export const FIXTURES = fileURLToPath(new URL("./fixtures/", import.meta.url));
const BIN = fileURLToPath(new URL("../dist/bin.js", import.meta.url));

/** The CLI bundle imports the built core and validate packages, so build the chain once. */
export function build(): void {
  const r = spawnSync("pnpm", ["--filter", "baplie-kit...", "build"], {
    cwd: PKG,
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  if (r.status !== 0) {
    // Printed directly: the vitest reporter itself cannot format errors on Node 20.
    const out = `build failed (status ${r.status}, ${r.error?.message ?? "no spawn error"}):\n${r.stdout}\n${r.stderr}`;
    console.error(out);
    throw new Error(out);
  }
}

export interface Run {
  code: number | null;
  stdout: string;
  stderr: string;
}

/** Runs the built CLI as a child process; no color unless `env` asks for it. */
export function run(
  args: string[],
  opts: { cwd?: string; stdin?: string; env?: Record<string, string> } = {},
): Run {
  const env: Record<string, string | undefined> = { ...process.env, NO_COLOR: "1", ...opts.env };
  delete env.FORCE_COLOR;
  if (opts.env?.FORCE_COLOR) {
    env.FORCE_COLOR = opts.env.FORCE_COLOR;
    delete env.NO_COLOR;
  }
  const r = spawnSync(process.execPath, [BIN, ...args], {
    cwd: opts.cwd ?? FIXTURES,
    encoding: "utf8",
    input: opts.stdin ?? "",
    env,
  });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}
