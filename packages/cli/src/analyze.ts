import { type Diagnostic, parseBaplie, type Severity, type StowagePlan } from "@baplie-kit/core";
import {
  sortDiagnostics,
  type ValidateOptions,
  type ValidationSummary,
  validate,
} from "@baplie-kit/validate";

export interface Analysis {
  plan: StowagePlan;
  /** Parser and rule diagnostics, one sorted list. */
  diagnostics: Diagnostic[];
  parseDiagnostics: Diagnostic[];
  rules: Pick<ValidationSummary, "rulesRun" | "rulesSkipped">;
}

export function analyze(
  bytes: Uint8Array,
  config: unknown,
  refdata?: ValidateOptions["refdata"],
): Analysis {
  const { plan, diagnostics: parseDiagnostics } = parseBaplie(bytes);
  const result = validate(plan, { config, ...(refdata ? { refdata } : {}) });
  return {
    plan,
    parseDiagnostics,
    diagnostics: sortDiagnostics([...parseDiagnostics, ...result.diagnostics]),
    rules: { rulesRun: result.summary.rulesRun, rulesSkipped: result.summary.rulesSkipped },
  };
}

export type Counts = Record<Severity, number>;

export function count(list: readonly Diagnostic[]): Counts {
  const c: Counts = { error: 0, warning: 0, info: 0 };
  for (const d of list) c[d.severity]++;
  return c;
}
