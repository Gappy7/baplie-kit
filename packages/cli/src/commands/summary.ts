import { parseBaplie } from "@baplie-kit/core";
import { UsageError } from "../errors.js";
import { type Io, type Paint, readInput } from "../io.js";
import { BY, teuOf, unitRows } from "./rows.js";

export function parseKeys(list: string | undefined, valid: Record<string, unknown>, flag: string) {
  const keys = (list ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (keys.length === 0)
    throw new UsageError(`${flag} needs at least one of: ${Object.keys(valid).join(", ")}`);
  for (const k of keys) {
    if (!(k in valid))
      throw new UsageError(
        `unknown ${flag} value "${k}" (expected ${Object.keys(valid).join(", ")})`,
      );
  }
  return keys;
}

export async function summaryCommand(
  file: string,
  opts: { by: string[]; format: "text" | "json" },
  io: Io,
  c: Paint,
): Promise<number> {
  const input = await readInput(file, io);
  const { plan } = parseBaplie(input.bytes);
  const groups = new Map<string, { values: string[]; units: number; teu: number }>();
  for (const r of unitRows(plan)) {
    const values = opts.by.map((k) => BY[k]?.(r) ?? "-");
    const key = JSON.stringify(values);
    const g = groups.get(key) ?? { values, units: 0, teu: 0 };
    g.units++;
    g.teu += teuOf(r.eq);
    groups.set(key, g);
  }
  const rows = [...groups.values()].sort((a, b) => {
    for (let i = 0; i < opts.by.length; i++) {
      const x = a.values[i] as string;
      const y = b.values[i] as string;
      if (x !== y) return x < y ? -1 : 1;
    }
    return 0;
  });
  const total = {
    units: rows.reduce((t, r) => t + r.units, 0),
    teu: rows.reduce((t, r) => t + r.teu, 0),
  };

  if (opts.format === "json") {
    const json = {
      path: input.label,
      by: opts.by,
      rows: rows.map((r) => ({
        ...Object.fromEntries(opts.by.map((k, i) => [k, r.values[i]])),
        units: r.units,
        teu: r.teu,
      })),
      total,
    };
    io.stdout(`${JSON.stringify(json, null, 2)}\n`);
    return 0;
  }
  const head = [...opts.by, "units", "teu"];
  const body = [
    ...rows.map((r) => [...r.values, String(r.units), String(r.teu)]),
    [...opts.by.map((_, i) => (i === 0 ? "total" : "")), String(total.units), String(total.teu)],
  ];
  const widths = head.map((h, i) =>
    Math.max(h.length, ...body.map((r) => (r[i] as string).length)),
  );
  const line = (cells: string[], f: (s: string) => string = (s) => s) =>
    cells
      .map((s, i) =>
        i < opts.by.length ? s.padEnd(widths[i] as number) : s.padStart(widths[i] as number),
      )
      .map(f)
      .join("  ")
      .trimEnd();
  const out = [
    line(head, c.bold),
    ...body.slice(0, -1).map((r) => line(r)),
    line(body[body.length - 1] as string[], c.bold),
  ];
  io.stdout(`${out.join("\n")}\n`);
  return 0;
}
