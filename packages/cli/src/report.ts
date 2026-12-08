import type { Diagnostic } from "@baplie-kit/core";
import { type Counts, count } from "./analyze.js";
import type { Paint } from "./io.js";

export interface FileReport {
  path: string;
  diagnostics: Diagnostic[];
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export interface TextOptions {
  verbose: boolean;
  quiet: boolean;
}

/** Grouped by file; infos only with `verbose`, warnings and infos hidden with `quiet`. */
export function formatText(files: readonly FileReport[], opts: TextOptions, c: Paint): string {
  const out: string[] = [];
  const total: Counts = { error: 0, warning: 0, info: 0 };
  for (const f of files) {
    const n = count(f.diagnostics);
    total.error += n.error;
    total.warning += n.warning;
    total.info += n.info;
    const shown = f.diagnostics.filter(
      (d) => d.severity === "error" || (!opts.quiet && (opts.verbose || d.severity === "warning")),
    );
    if (shown.length === 0) continue;
    out.push(c.bold(f.path));
    const loc = shown.map((d) =>
      d.location?.source ? `${d.location.source.line}:${d.location.source.column}` : "-",
    );
    const lw = Math.max(...loc.map((s) => s.length));
    const idw = Math.max(...shown.map((d) => d.ruleId.length));
    shown.forEach((d, i) => {
      const sev = d.severity.padEnd(7);
      const color = d.severity === "error" ? c.red : d.severity === "warning" ? c.yellow : c.cyan;
      const where = [d.location?.position, d.location?.equipmentId].filter(Boolean).join(" ");
      out.push(
        `  ${c.dim((loc[i] as string).padEnd(lw))}  ${color(sev)}  ${c.dim(d.ruleId.padEnd(idw))}  ${
          where ? `${c.cyan(where)}  ` : ""
        }${d.message}`,
      );
    });
    out.push("");
  }
  const parts: string[] = [];
  if (total.error) parts.push(plural(total.error, "error"));
  if (total.warning) parts.push(plural(total.warning, "warning"));
  if (opts.verbose && total.info) parts.push(plural(total.info, "info"));
  let line = parts.length ? parts.join(", ") : "No problems found";
  line += ` in ${plural(files.length, "file")}`;
  if (!opts.verbose && total.info) line += ` (${plural(total.info, "info")} hidden, use --verbose)`;
  out.push(total.error ? c.red(line) : total.warning ? c.yellow(line) : c.green(line));
  return `${out.join("\n")}\n`;
}
