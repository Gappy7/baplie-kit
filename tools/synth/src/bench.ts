import { parseBaplie } from "@baplie-kit/core";
import { type CreatedRefData, createRefData } from "@baplie-kit/core/refdata";
import { validate, withPreset } from "@baplie-kit/validate";
import { type GenerateOptions, generate } from "./generate.js";
import {
  type ExpectedFinding,
  MUTATORS,
  type Mutator,
  mutate,
  type Requirement,
} from "./mutate.js";

/** Plan options of the benchmark: small, with every cargo feature present. */
export const BENCH_PLAN: GenerateOptions = {
  teu: 500,
  reeferPct: 0.1,
  dgPct: 0.06,
  emptyPct: 0.1,
  oogPct: 0.03,
  portsSource: "builtin",
};

export interface CaseResult {
  mutator: string;
  version: string;
  seed: number;
  status: "ok" | "skipped";
  reason?: string;
  /** Expected rules that did not fire (with the right position/unit). */
  missed: string[];
  /** Diagnostics (not info) of other rules than expected or allowed. */
  unexpected: string[];
}

export interface RuleStats {
  rule: string;
  cases: number;
  skipped: number;
  fired: number;
  clean: number;
  recall: number;
  precision: number;
}

/** Which reference datasets a `RefData` provides. */
export const provided = (refdata: CreatedRefData): Set<Requirement> =>
  new Set<Requirement>([
    ...(refdata.lookupUnlocode ? (["unlocode"] as const) : []),
    ...(refdata.lookupLiner ? (["liners"] as const) : []),
    ...(refdata.lookupTerminal ? (["terminals"] as const) : []),
    ...(refdata.lookupImdgClass ? (["imdg"] as const) : []),
  ]);

const matches = (
  d: { ruleId: string; location?: { position?: string; equipmentId?: string } },
  e: ExpectedFinding,
) =>
  d.ruleId === e.ruleId &&
  (e.equipmentId === undefined || d.location?.equipmentId === e.equipmentId) &&
  (e.position === undefined || d.location?.position === e.position);

export function runCase(
  m: Mutator,
  version: "3.1" | "2.2.1",
  seed: number,
  refdata: CreatedRefData,
): CaseResult {
  const base = { mutator: m.id, version, seed };
  const have = provided(refdata);
  const lacking = (m.requires ?? []).filter((r) => !have.has(r));
  if (lacking.length > 0)
    return {
      ...base,
      status: "skipped",
      reason: `needs ${lacking.join(", ")}`,
      missed: [],
      unexpected: [],
    };
  const g = generate({ ...BENCH_PLAN, version, seed });
  const mu = mutate(g, m, seed);
  if (!mu)
    return { ...base, status: "skipped", reason: "no suitable place", missed: [], unexpected: [] };
  const { plan, diagnostics } = parseBaplie(mu.text);
  const all = [
    ...diagnostics,
    ...validate(plan, { config: withPreset("strict"), refdata }).diagnostics,
  ].filter((d) => d.severity !== "info" || m.rules.includes(d.ruleId));
  const missed = mu.expected.filter((e) => !all.some((d) => matches(d, e))).map((e) => e.ruleId);
  const ok = new Set([...m.rules, ...(m.allow ?? [])]);
  const unexpected = all.filter((d) => !ok.has(d.ruleId)).map((d) => `${d.ruleId}: ${d.message}`);
  return { ...base, status: "ok", missed, unexpected };
}

export function runBench(
  seeds: readonly number[],
  refdata: CreatedRefData,
): { cases: CaseResult[]; stats: RuleStats[] } {
  const cases: CaseResult[] = [];
  for (const m of MUTATORS)
    for (const version of m.versions)
      for (const seed of seeds) cases.push(runCase(m, version, seed, refdata));
  const stats = MUTATORS.map((m): RuleStats => {
    const mine = cases.filter((c) => c.mutator === m.id);
    const ran = mine.filter((c) => c.status === "ok");
    const fired = ran.filter((c) => c.missed.length === 0).length;
    const clean = ran.filter((c) => c.unexpected.length === 0).length;
    return {
      rule: m.id,
      cases: ran.length,
      skipped: mine.length - ran.length,
      fired,
      clean,
      recall: ran.length ? fired / ran.length : Number.NaN,
      precision: ran.length ? clean / ran.length : Number.NaN,
    };
  });
  return { cases, stats };
}

export { createRefData };
