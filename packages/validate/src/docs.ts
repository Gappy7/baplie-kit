import type { AnyRule } from "./types.js";

export interface RuleFixtures {
  pass: string[];
  fail: string[];
}

/** Markdown for one rule, from its metadata and fixture names. Pure and deterministic. */
export function renderRuleDoc(rule: AnyRule, fixtures: RuleFixtures): string {
  const L: string[] = [
    "<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->",
    `# ${rule.id} — ${rule.title}`,
    "",
    "| | |",
    "|---|---|",
    `| Default severity | ${rule.severity} |`,
    `| Applies to | ${rule.appliesTo.join(", ")} |`,
    `| Requires | ${rule.requires.length ? rule.requires.map((r) => `\`${r}\``).join(", ") : "nothing"} |`,
  ];
  if (rule.migRef) L.push(`| MIG reference | ${rule.migRef} |`);
  L.push("", rule.explanation, "");
  if (rule.options) {
    L.push("## Options", "", "| Option | Default | Description |", "|---|---|---|");
    for (const k of Object.keys(rule.options.defaults).sort()) {
      L.push(
        `| \`${k}\` | \`${JSON.stringify(rule.options.defaults[k])}\` | ${rule.options.describe[k]} |`,
      );
    }
    L.push("");
  }
  L.push(
    "## Configuration",
    "",
    "```json",
    `{ "rules": { "${rule.id}": "warning" } }`,
    "```",
    "",
    "## Fixtures",
    "",
  );
  for (const f of fixtures.pass) L.push(`- pass: \`fixtures/rules/${rule.id}/${f}\``);
  for (const f of fixtures.fail) L.push(`- fail: \`fixtures/rules/${rule.id}/${f}\``);
  return `${L.join("\n")}\n`;
}

export function renderRuleIndex(rules: readonly AnyRule[]): string {
  const L = [
    "<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->",
    "# Validation rules",
    "",
    "| Rule | Title | Severity | Applies to |",
    "|---|---|---|---|",
  ];
  for (const r of [...rules].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    L.push(`| [${r.id}](${r.id}.md) | ${r.title} | ${r.severity} | ${r.appliesTo.join(", ")} |`);
  }
  L.push(
    "",
    "Engine diagnostics (not configurable): `BPL-VAL-001` (info) a rule was skipped because a requirement such as reference data was not provided; `BPL-VAL-002` (error) a rule threw while running.",
  );
  return `${L.join("\n")}\n`;
}
