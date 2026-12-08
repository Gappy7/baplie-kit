import type { Diagnostic } from "@baplie-kit/core";
import { type ResolvedRuleConfig, resolveConfig } from "./config.js";
import { createContext } from "./context.js";
import { RULES } from "./rules/index.js";
import {
  type AnyRule,
  REFDATA_REQUIREMENTS,
  type Requirement,
  type ValidateOptions,
  type ValidationContext,
  type ValidationResult,
  type ValidationSummary,
} from "./types.js";

function provided(req: Requirement, ctx: ValidationContext): boolean {
  if (req === "vessel") return ctx.vessel !== undefined;
  if (req === "rotation") return (ctx.rotation?.length ?? 0) > 0;
  return typeof ctx.refdata[REFDATA_REQUIREMENTS[req]] === "function";
}

const cmp = (a: string | undefined, b: string | undefined) => {
  const x = a ?? "";
  const y = b ?? "";
  return x < y ? -1 : x > y ? 1 : 0;
};

/** Total, locale-independent order: segment index (plan-level first), rule, position, unit, text. */
export function sortDiagnostics(list: Diagnostic[]): Diagnostic[] {
  return list.sort(
    (a, b) =>
      (a.location?.source?.segmentIndex ?? -1) - (b.location?.source?.segmentIndex ?? -1) ||
      cmp(a.ruleId, b.ruleId) ||
      cmp(a.location?.position, b.location?.position) ||
      cmp(a.location?.equipmentId, b.location?.equipmentId) ||
      cmp(a.message, b.message),
  );
}

/** Run every enabled, applicable rule over `plan`. Never throws on plan input (config may). */
export function validate(
  plan: Parameters<typeof createContext>[0],
  options: ValidateOptions = {},
): ValidationResult {
  const registry: readonly AnyRule[] = options.rules ?? RULES;
  const config = resolveConfig(options.config, registry);
  const ctx = createContext(plan, options);
  const diagnostics: Diagnostic[] = [];
  const rulesRun: string[] = [];
  const rulesSkipped: ValidationSummary["rulesSkipped"] = [];
  const missing = new Map<Requirement, string[]>();

  const runnable: { rule: AnyRule; cfg: ResolvedRuleConfig }[] = [];
  for (const rule of registry) {
    const cfg = config.get(rule.id) as ResolvedRuleConfig;
    if (!cfg.enabled) {
      rulesSkipped.push({ id: rule.id, reason: "disabled" });
    } else if (
      ctx.family === "unknown" ? rule.appliesTo.length < 2 : !rule.appliesTo.includes(ctx.family)
    ) {
      rulesSkipped.push({ id: rule.id, reason: "version" });
    } else {
      const lacking = rule.requires.filter((r) => !provided(r, ctx));
      if (lacking.length > 0) {
        rulesSkipped.push({ id: rule.id, reason: "requirement" });
        for (const r of lacking) missing.set(r, [...(missing.get(r) ?? []), rule.id]);
      } else runnable.push({ rule, cfg });
    }
  }

  for (const [req, ids] of [...missing].sort((a, b) => cmp(a[0], b[0]))) {
    diagnostics.push({
      ruleId: "BPL-VAL-001",
      severity: "info",
      message: `Requirement not provided: ${req} (skipped: ${ids.sort().join(", ")})`,
    });
  }

  for (const { rule, cfg } of runnable) {
    rulesRun.push(rule.id);
    try {
      for (const f of rule.check(ctx, cfg.options)) {
        const d: Diagnostic = {
          ruleId: rule.id,
          severity: cfg.severity,
          message: f.message,
          explanation: rule.explanation,
        };
        if (f.location) d.location = f.location;
        if (f.fix !== undefined) d.fix = f.fix;
        if (rule.migRef !== undefined) d.migRef = rule.migRef;
        diagnostics.push(d);
      }
    } catch (err) {
      diagnostics.push({
        ruleId: "BPL-VAL-002",
        severity: "error",
        message: `Rule ${rule.id} failed: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  }

  sortDiagnostics(diagnostics);
  rulesRun.sort();
  rulesSkipped.sort((a, b) => cmp(a.id, b.id));
  const count = (s: Diagnostic["severity"]) => diagnostics.filter((d) => d.severity === s).length;
  return {
    diagnostics,
    summary: {
      errors: count("error"),
      warnings: count("warning"),
      infos: count("info"),
      rulesRun,
      rulesSkipped,
    },
  };
}
