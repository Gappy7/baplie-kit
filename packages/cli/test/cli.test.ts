/// <reference types="node" />
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { build, FIXTURES, PKG, run } from "./run.js";

const snap = (name: string) => `__snapshots__/${name}.txt`;
const version = (JSON.parse(readFileSync(join(PKG, "package.json"), "utf8")) as { version: string })
  .version;

// The e2e suite runs the built bundle, and tsdown/rolldown need Node >= 22 (Promise.withResolvers).
// On older Node the in-process tests (sarif.test.ts) still run.
const canBuild = Number(process.versions.node.split(".")[0]) >= 22;
const suite = describe.skipIf(!canBuild);

beforeAll(() => {
  if (canBuild) build();
}, 180_000);

suite("--version and --help", () => {
  it("prints the package version", () => {
    expect(run(["--version"])).toMatchObject({ code: 0, stdout: `${version}\n` });
  });
  it("prints usage", async () => {
    const r = run(["--help"]);
    expect(r.code).toBe(0);
    await expect(r.stdout.replace(version, "x.y.z")).toMatchFileSnapshot(snap("help"));
  });
});

suite("validate: text", () => {
  it("clean file: exit 0, infos hidden", async () => {
    const r = run(["validate", "clean.edi"]);
    expect(r.code).toBe(0);
    await expect(r.stdout).toMatchFileSnapshot(snap("validate-clean"));
  });
  it("error: exit 1", async () => {
    const r = run(["validate", "error.edi", "warning.edi"]);
    expect(r.code).toBe(1);
    await expect(r.stdout).toMatchFileSnapshot(snap("validate-error-warning"));
  });
  it("--verbose adds infos incl. BPL-VAL-001; --quiet only errors", async () => {
    await expect(run(["validate", "v2.edi", "--verbose"]).stdout).toMatchFileSnapshot(
      snap("validate-v2-verbose"),
    );
    await expect(run(["validate", "broken.edi", "--quiet"]).stdout).toMatchFileSnapshot(
      snap("validate-broken-quiet"),
    );
  });
  it("parser and rule diagnostics are sorted together", () => {
    const lines = run(["validate", "broken.edi", "--verbose"]).stdout.split("\n");
    const ids = lines.filter((l) => /^ {2}\S/.test(l)).map((l) => l.trim().split(/\s+/)[2]);
    expect(ids[0]).toBe("BPL-SYN-003");
    expect(ids).toContain("BPL-HDR-001");
  });
  it("paths are relative with forward slashes, whatever the separator given", () => {
    const r = run([
      "validate",
      join("discover", "sub", "warning.edi"),
      "--config",
      "config-off.json",
    ]);
    expect(r.stdout.split("\n")[0]).toBe(
      "No problems found in 1 file (3 infos hidden, use --verbose)",
    );
    const w = run(["validate", join("discover", "..", "warning.edi")]);
    expect(w.stdout.split("\n")[0]).toBe("warning.edi");
    expect(w.stdout).not.toContain("\\");
  });
});

suite("validate: json", () => {
  it("snapshot", async () => {
    const r = run(["validate", "error.edi", "clean.edi", "--format", "json"]);
    expect(r.code).toBe(1);
    await expect(r.stdout).toMatchFileSnapshot(snap("validate-json"));
  });
  it("lists unreadable inputs", () => {
    const r = run(["validate", "nope.edi", "clean.edi", "--format", "json"]);
    expect(r.code).toBe(3);
    const json = JSON.parse(r.stdout);
    expect(json.inputErrors).toEqual(["nope.edi: cannot read input (no such file)"]);
    expect(json.files).toHaveLength(1);
  });
});

suite("validate: sarif", () => {
  it("is valid JSON with one run, rules and results", () => {
    const r = run(["validate", "error.edi", "warning.edi", "--format", "sarif"]);
    expect(r.code).toBe(1);
    const sarif = JSON.parse(r.stdout);
    expect(sarif.version).toBe("2.1.0");
    expect(sarif.runs).toHaveLength(1);
    expect(sarif.runs[0].tool.driver.version).toBe(version);
    const res = sarif.runs[0].results.find((x: { ruleId: string }) => x.ruleId === "BPL-WGT-003");
    expect(res.locations[0].physicalLocation).toEqual({
      artifactLocation: { uri: "error.edi", uriBaseId: "%SRCROOT%" },
      region: { startLine: 1, startColumn: 333 },
    });
  });
});

suite("exit codes", () => {
  it("--fail-on", () => {
    expect(run(["validate", "warning.edi"]).code).toBe(0);
    expect(run(["validate", "warning.edi", "--fail-on", "warning"]).code).toBe(1);
    expect(run(["validate", "error.edi", "--fail-on", "never"]).code).toBe(0);
    expect(run(["validate", "error.edi", "--fail-on", "warning"]).code).toBe(1);
  });
  it("3 for unreadable input, other files still reported", () => {
    const r = run(["validate", "nope.edi", "error.edi"]);
    expect(r.code).toBe(3);
    expect(r.stderr).toBe("baplie-kit: nope.edi: cannot read input (no such file)\n");
    expect(r.stdout).toContain("BPL-WGT-003");
    expect(run(["validate", "."]).stderr).toContain("is a directory");
  });
  it.each([
    [["frobnicate", "a.edi"], 'unknown command "frobnicate"'],
    [[], "missing command"],
    [["validate"], "validate: missing input file"],
    [["validate", "clean.edi", "--bogus"], "Unknown option '--bogus'"],
    [["validate", "clean.edi", "--format", "xml"], "--format must be text, json, sarif"],
    [["validate", "clean.edi", "--fail-on", "x"], "--fail-on must be error, warning, never"],
    [["validate", "clean.edi", "--preset", "lax"], 'unknown preset "lax"'],
    [["inspect", "clean.edi", "--preset", "strict"], "--preset is not valid for inspect"],
    [["inspect", "clean.edi", "error.edi"], "expected exactly one file"],
    [["summary", "clean.edi", "--by", "colour"], 'unknown --by value "colour"'],
    [["export", "clean.edi", "--fields", "nope"], 'unknown --fields value "nope"'],
    [["export", "clean.edi", "--format", "text"], "--format must be json, csv"],
    [["diff", "a.edi", "b.edi"], "diff is not available yet"],
  ])("2 for usage error: %j", (args, message) => {
    const r = run(args as string[]);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain(message);
    expect(r.stdout).toBe("");
  });
});

suite("stdin", () => {
  it("validate - reads stdin", () => {
    const r = run(["validate", "-"], { stdin: readFileSync(join(FIXTURES, "error.edi"), "utf8") });
    expect(r.code).toBe(1);
    expect(r.stdout.split("\n")[0]).toBe("<stdin>");
  });
  it("inspect - reads stdin; stdin only once", () => {
    const text = readFileSync(join(FIXTURES, "clean.edi"), "utf8");
    expect(run(["inspect", "-"], { stdin: text }).stdout).toContain("File         <stdin>");
    expect(run(["validate", "-", "-"], { stdin: text }).code).toBe(2);
  });
});

suite("config and presets", () => {
  it("--config", () => {
    expect(
      run(["validate", "warning.edi", "--config", "config-off.json", "--fail-on", "warning"]).code,
    ).toBe(0);
  });
  it("discovers .bapliekitrc.json from cwd upwards", () => {
    const cwd = join(FIXTURES, "discover", "sub");
    const r = run(["validate", "warning.edi", "--fail-on", "warning"], { cwd });
    expect(r.code).toBe(0);
    expect(r.stdout).toContain("No problems found");
    // no config above the fixtures dir: the rule fires
    expect(run(["validate", "discover/sub/warning.edi", "--fail-on", "warning"]).code).toBe(1);
  });
  it.each([
    [
      "config-unknown-rule.json",
      'invalid config config-unknown-rule.json: Unknown rule "BPL-NOPE-001"',
    ],
    ["config-invalid.rc", "config config-invalid.rc: invalid JSON"],
    ["missing.json", "config missing.json: no such file"],
  ])("2 for a bad config: %s", (file, message) => {
    const r = run(["validate", "clean.edi", "--config", file]);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain(message);
  });
  it("strict raises convention warnings to errors; config still wins", () => {
    const strict = run(["validate", "warning.edi", "--preset", "strict"]);
    expect(strict.code).toBe(1);
    expect(strict.stdout).toMatch(/error {4}BPL-POS-003/);
    expect(run(["validate", "warning.edi", "--preset", "recommended"]).code).toBe(0);
    expect(
      run(["validate", "warning.edi", "--preset", "strict", "--config", "config-off.json"]).code,
    ).toBe(0);
  });
});

suite("colors", () => {
  it("none by default off a TTY or with NO_COLOR; FORCE_COLOR enables", () => {
    expect(run(["validate", "error.edi"]).stdout).not.toContain("\u001b[");
    expect(
      run(["validate", "error.edi"], { env: { FORCE_COLOR: "1", NO_COLOR: "1" } }).stdout,
    ).toContain("\u001b[");
    expect(
      run(["validate", "error.edi", "--no-color"], { env: { FORCE_COLOR: "1" } }).stdout,
    ).not.toContain("\u001b[");
    expect(run(["validate", "error.edi", "--color"]).stdout).not.toContain("\u001b[");
  });
});

suite("inspect, summary, export", () => {
  it("inspect", async () => {
    await expect(run(["inspect", "clean.edi"]).stdout).toMatchFileSnapshot(snap("inspect-clean"));
    await expect(run(["inspect", "broken.edi", "--format", "json"]).stdout).toMatchFileSnapshot(
      snap("inspect-broken-json"),
    );
  });
  it("summary", async () => {
    await expect(run(["summary", "clean.edi", "--by", "pod,type,deck"]).stdout).toMatchFileSnapshot(
      snap("summary-text"),
    );
    await expect(
      run(["summary", "clean.edi", "--by", "operator,status,bay", "--format", "json"]).stdout,
    ).toMatchFileSnapshot(snap("summary-json"));
    expect(run(["summary", "clean.edi"]).stdout.split("\n")[0]).toMatch(
      /^pod\s+type\s+units\s+teu$/,
    );
  });
  it("export", async () => {
    await expect(run(["export", "clean.edi", "--format", "csv"]).stdout).toMatchFileSnapshot(
      snap("export-csv"),
    );
    await expect(
      run(["export", "clean.edi", "--fields", "id,pod,vgmKg,reefer"]).stdout,
    ).toMatchFileSnapshot(snap("export-json"));
  });
});
