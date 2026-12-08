import { parseBaplie } from "@baplie-kit/core";
import { type Io, readInput } from "../io.js";
import { DEFAULT_FIELDS, FIELDS, unitRows } from "./rows.js";
import { parseKeys } from "./summary.js";

const csvCell = (v: unknown) => {
  const s = v === undefined || v === null ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

export async function exportCommand(
  file: string,
  opts: { format: "json" | "csv"; fields?: string },
  io: Io,
): Promise<number> {
  const fields =
    opts.fields === undefined ? DEFAULT_FIELDS : parseKeys(opts.fields, FIELDS, "--fields");
  const input = await readInput(file, io);
  const { plan, diagnostics } = parseBaplie(input.bytes);
  const rows = unitRows(plan).map((r) => fields.map((f) => FIELDS[f]?.(r)));
  if (opts.format === "csv") {
    io.stdout(`${[fields, ...rows].map((r) => r.map(csvCell).join(",")).join("\n")}\n`);
  } else {
    const objs = rows.map((r) => Object.fromEntries(fields.map((f, i) => [f, r[i] ?? null])));
    io.stdout(`${JSON.stringify(objs, null, 2)}\n`);
  }
  const errors = diagnostics.filter((d) => d.severity === "error").length;
  if (errors > 0)
    io.stderr(
      `baplie-kit: note: ${errors} parse error(s) in ${input.label}; run "validate" for details\n`,
    );
  return 0;
}
