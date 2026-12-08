import type { Diagnostic } from "@baplie-kit/core";
import { RULES } from "@baplie-kit/validate";
import type { FileReport } from "./report.js";
import { VERSION } from "./version.js";

const REPO = "https://github.com/Gappy7/baplie-kit";
const BLOB = `${REPO}/blob/main`;

/** Rules the parser and the engine emit; the content rules come from the registry. */
const BUILTIN: { id: string; title: string; level: Diagnostic["severity"]; help: string }[] = [
  ["BPL-SYN-001", "Unparseable segment, or illegal characters for the declared charset", "error"],
  ["BPL-SYN-002", "UNT segment count mismatch", "error"],
  ["BPL-SYN-003", "UNZ message count or control reference mismatch", "error"],
  ["BPL-SYN-004", "UNH/UNT reference mismatch", "error"],
  ["BPL-SYN-005", "Mandatory segment missing per MIG", "error"],
  ["BPL-SYN-006", "Segment out of MIG order or in the wrong group", "error"],
  ["BPL-SYN-007", "Unknown segment or qualifier, kept as unmapped", "info"],
  ["BPL-SYN-008", "Message version not identifiable", "warning"],
  ["BPL-SYN-009", "Known variant accepted (non-reference form seen in MIG examples)", "info"],
  ["BPL-SYN-010", "Additional message in the interchange not mapped", "warning"],
]
  .map(([id, title, level]) => ({
    id: id as string,
    title: title as string,
    level: level as Diagnostic["severity"],
    help: `${BLOB}/packages/core/README.md#diagnostics`,
  }))
  .concat([
    {
      id: "BPL-VAL-001",
      title: "Rule skipped: a requirement such as reference data was not provided",
      level: "info",
      help: `${BLOB}/docs/rules/README.md`,
    },
    {
      id: "BPL-VAL-002",
      title: "A rule threw while running",
      level: "error",
      help: `${BLOB}/docs/rules/README.md`,
    },
  ]);

const LEVEL = { error: "error", warning: "warning", info: "note" } as const;

function descriptors() {
  const fromRules = RULES.map((r) => ({
    id: r.id,
    name: r.id,
    shortDescription: { text: r.title },
    fullDescription: { text: r.explanation },
    helpUri: `${BLOB}/docs/rules/${r.id}.md`,
    defaultConfiguration: { level: LEVEL[r.severity] },
    ...(r.migRef ? { properties: { migRef: r.migRef } } : {}),
  }));
  const builtin = BUILTIN.map((r) => ({
    id: r.id,
    name: r.id,
    shortDescription: { text: r.title },
    fullDescription: { text: r.title },
    helpUri: r.help,
    defaultConfiguration: { level: LEVEL[r.level] },
  }));
  return [
    ...builtin.filter((r) => r.id.startsWith("BPL-SYN")),
    ...fromRules,
    ...builtin.filter((r) => r.id.startsWith("BPL-VAL")),
  ];
}

/** SARIF 2.1.0, one run. Paths are relative to the working directory (`%SRCROOT%`). */
export function toSarif(files: readonly FileReport[]) {
  const rules = descriptors();
  const index = new Map(rules.map((r, i) => [r.id, i]));
  const results = files.flatMap((f) =>
    f.diagnostics.map((d) => {
      const src = d.location?.source;
      const logicalLocations = [
        d.location?.position && {
          name: d.location.position,
          fullyQualifiedName: `position/${d.location.position}`,
          kind: "member",
        },
        d.location?.equipmentId && {
          name: d.location.equipmentId,
          fullyQualifiedName: `equipment/${d.location.equipmentId}`,
          kind: "member",
        },
      ].filter(Boolean);
      const properties = {
        ...(d.migRef ? { migRef: d.migRef } : {}),
        ...(d.fix ? { fix: d.fix } : {}),
      };
      return {
        ruleId: d.ruleId,
        ...(index.has(d.ruleId) ? { ruleIndex: index.get(d.ruleId) } : {}),
        level: LEVEL[d.severity],
        message: { text: d.message },
        locations: [
          {
            physicalLocation: {
              artifactLocation: { uri: f.path, uriBaseId: "%SRCROOT%" },
              ...(src ? { region: { startLine: src.line, startColumn: src.column } } : {}),
            },
            ...(logicalLocations.length ? { logicalLocations } : {}),
          },
        ],
        ...(Object.keys(properties).length ? { properties } : {}),
      };
    }),
  );
  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: { name: "baplie-kit", version: VERSION, informationUri: REPO, rules },
        },
        artifacts: files.map((f) => ({ location: { uri: f.path, uriBaseId: "%SRCROOT%" } })),
        results,
      },
    ],
  };
}
