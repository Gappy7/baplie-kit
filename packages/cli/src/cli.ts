import { parseArgs } from "node:util";
import { exportCommand } from "./commands/export.js";
import { inspectCommand } from "./commands/inspect.js";
import { BY, FIELDS } from "./commands/rows.js";
import { parseKeys, summaryCommand } from "./commands/summary.js";
import { type FailOn, validateCommand } from "./commands/validate.js";
import { InputError, UsageError } from "./errors.js";
import { colorEnabled, type Io, paint } from "./io.js";
import { loadSettings } from "./settings.js";
import { VERSION } from "./version.js";

const HELP = `baplie-kit ${VERSION}: validate and inspect BAPLIE stowage plans

Usage: baplie-kit <command> [options]

Commands
  validate <file...>   Parser and rule diagnostics ("-" reads stdin)
  inspect <file>       Header, counts and anomalies
  summary <file>       Unit counts grouped by --by pod,pol,type,operator,status,bay,deck
  export <file>        One row per unit, --format json|csv [--fields id,pod,...]

Options
  --format <fmt>       validate: text|json|sarif · inspect, summary: text|json · export: json|csv
  --config <path>      Config file (default: nearest .bapliekitrc.json from the current directory)
  --preset <name>      recommended (default) | strict
  --fail-on <level>    error (default) | warning | never
  --verbose            Also show infos (text)
  --quiet              Only errors (text)
  --by <keys>          summary grouping keys, comma separated
  --fields <names>     export columns, comma separated (${Object.keys(FIELDS).join(",")})
  --color, --no-color  Force or disable ANSI colors (NO_COLOR and non-TTY are honored)
  -V, --version        Print the version
  -h, --help           Print this help

Exit codes: 0 ok · 1 findings at/above --fail-on · 2 usage or config error · 3 unreadable input
`;

const OPTIONS = {
  help: { type: "boolean", short: "h" },
  version: { type: "boolean", short: "V" },
  format: { type: "string" },
  config: { type: "string" },
  preset: { type: "string" },
  "fail-on": { type: "string" },
  verbose: { type: "boolean" },
  quiet: { type: "boolean" },
  by: { type: "string" },
  fields: { type: "string" },
  color: { type: "boolean" },
  "no-color": { type: "boolean" },
} as const;

const COMMON = ["help", "version", "color", "no-color"];
const COMMANDS: Record<string, { options: string[]; formats: string[]; many: boolean }> = {
  validate: {
    options: ["format", "config", "preset", "fail-on", "verbose", "quiet"],
    formats: ["text", "json", "sarif"],
    many: true,
  },
  inspect: { options: ["format"], formats: ["text", "json"], many: false },
  summary: { options: ["format", "by"], formats: ["text", "json"], many: false },
  export: { options: ["format", "fields"], formats: ["json", "csv"], many: false },
};

function oneOf<T extends string>(
  value: string | undefined,
  allowed: readonly T[],
  flag: string,
  dflt: T,
): T {
  if (value === undefined) return dflt;
  if (!allowed.includes(value as T)) {
    throw new UsageError(`${flag} must be ${allowed.join(", ")} (got "${value}")`);
  }
  return value as T;
}

async function run(argv: readonly string[], io: Io): Promise<number> {
  let parsed: ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: true }>>;
  try {
    parsed = parseArgs({ args: [...argv], options: OPTIONS, allowPositionals: true });
  } catch (err) {
    throw new UsageError((err as Error).message.split(". ")[0] as string);
  }
  const { values, positionals } = parsed;
  if (values.help) {
    io.stdout(HELP);
    return 0;
  }
  if (values.version) {
    io.stdout(`${VERSION}\n`);
    return 0;
  }
  const [command, ...files] = positionals;
  if (command === undefined) throw new UsageError("missing command (see --help)");
  if (command === "diff") throw new UsageError("diff is not available yet (planned for v0.2)");
  const spec = COMMANDS[command];
  if (!spec) throw new UsageError(`unknown command "${command}" (see --help)`);
  for (const key of Object.keys(values)) {
    if (!COMMON.includes(key) && !spec.options.includes(key)) {
      throw new UsageError(`--${key} is not valid for ${command}`);
    }
  }
  if (files.length === 0) throw new UsageError(`${command}: missing input file`);
  if (!spec.many && files.length > 1) throw new UsageError(`${command}: expected exactly one file`);
  if (files.filter((f) => f === "-").length > 1)
    throw new UsageError('"-" (stdin) can be given once');

  const c = paint(colorEnabled(io, { color: values.color, noColor: values["no-color"] }));
  const format = oneOf(values.format, spec.formats, "--format", spec.formats[0] as string);
  const file = files[0] as string;

  switch (command) {
    case "validate": {
      const failOn = oneOf<FailOn>(
        values["fail-on"],
        ["error", "warning", "never"],
        "--fail-on",
        "error",
      );
      const { config } = await loadSettings(io, values);
      return validateCommand(
        files,
        {
          format: format as "text",
          failOn,
          verbose: !!values.verbose,
          quiet: !!values.quiet,
          config,
        },
        io,
        c,
      );
    }
    case "inspect":
      return inspectCommand(file, { format: format as "text" }, io, c);
    case "summary":
      return summaryCommand(
        file,
        { by: parseKeys(values.by ?? "pod,type", BY, "--by"), format: format as "text" },
        io,
        c,
      );
    default:
      return exportCommand(
        file,
        {
          format: format as "json",
          ...(values.fields !== undefined ? { fields: values.fields } : {}),
        },
        io,
      );
  }
}

/** Runs the CLI and returns the exit code; never throws. */
export async function main(argv: readonly string[], io: Io): Promise<number> {
  try {
    return await run(argv, io);
  } catch (err) {
    if (err instanceof UsageError) {
      io.stderr(`baplie-kit: ${err.message}\n`);
      return 2;
    }
    if (err instanceof InputError) {
      io.stderr(`baplie-kit: ${err.message}\n`);
      return 3;
    }
    io.stderr(
      `baplie-kit: unexpected error: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`,
    );
    return 70;
  }
}
