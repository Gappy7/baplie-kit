import type { ValidateOptions as RuleOptions } from "@baplie-kit/validate";
import { analyze, count } from "../analyze.js";
import { InputError } from "../errors.js";
import { type Io, type Paint, readInput } from "../io.js";
import { type FileReport, formatText } from "../report.js";
import { toSarif } from "../sarif.js";

export type FailOn = "error" | "warning" | "never";

export interface ValidateOptions {
  format: "text" | "json" | "sarif";
  failOn: FailOn;
  verbose: boolean;
  quiet: boolean;
  config: unknown;
  /** Lookups from embedded and cached reference data; absent with --no-refdata. */
  refdata?: RuleOptions["refdata"];
}

/** Returns the exit code: 3 unreadable input, 1 findings at/above `failOn`, else 0. */
export async function validateCommand(
  files: readonly string[],
  opts: ValidateOptions,
  io: Io,
  c: Paint,
): Promise<number> {
  const reports: (FileReport & { family: string; version: string; skipped: unknown })[] = [];
  const unreadable: string[] = [];
  for (const file of files) {
    try {
      const input = await readInput(file, io);
      const a = analyze(input.bytes, opts.config, opts.refdata);
      reports.push({
        path: input.label,
        diagnostics: a.diagnostics,
        family: a.plan.meta.family,
        version: a.plan.meta.bapliVersion,
        skipped: a.rules.rulesSkipped,
      });
    } catch (err) {
      if (!(err instanceof InputError)) throw err;
      unreadable.push(err.message);
      io.stderr(`baplie-kit: ${err.message}\n`);
    }
  }
  const counts = (list: FileReport["diagnostics"]) => {
    const c = count(list);
    return { errors: c.error, warnings: c.warning, infos: c.info };
  };
  const total = count(reports.flatMap((r) => r.diagnostics));

  if (opts.format === "text") {
    io.stdout(formatText(reports, opts, c));
  } else if (opts.format === "sarif") {
    io.stdout(`${JSON.stringify(toSarif(reports), null, 2)}\n`);
  } else {
    const json = {
      files: reports.map((r) => ({
        path: r.path,
        family: r.family,
        bapliVersion: r.version,
        summary: counts(r.diagnostics),
        rulesSkipped: r.skipped,
        diagnostics: r.diagnostics,
      })),
      inputErrors: unreadable,
      summary: {
        files: reports.length,
        errors: total.error,
        warnings: total.warning,
        infos: total.info,
      },
    };
    io.stdout(`${JSON.stringify(json, null, 2)}\n`);
  }

  if (unreadable.length > 0) return 3;
  const failing =
    opts.failOn === "error"
      ? total.error
      : opts.failOn === "warning"
        ? total.error + total.warning
        : 0;
  return failing > 0 ? 1 : 0;
}
