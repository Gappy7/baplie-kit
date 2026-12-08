import { parseBaplie, type StowagePlan } from "@baplie-kit/core";
import { validate, withPreset } from "@baplie-kit/validate";
import { type GenerateOptions, generate } from "../src/generate.js";
import { writeBaplie } from "../src/write.js";

/** Plan without source spans and meta (they differ by construction). */
export function strip(plan: StowagePlan): unknown {
  return JSON.parse(
    JSON.stringify(
      { voyage: plan.voyage, locations: plan.locations, extensions: plan.extensions },
      (k, v) => (k === "source" || k === "sourceGroups" ? undefined : v),
    ),
  );
}

export function roundTrip(options: GenerateOptions) {
  const g = generate({ portsSource: "builtin", ...options });
  const text = writeBaplie(g.plan);
  const { plan, diagnostics } = parseBaplie(text);
  const findings = [
    ...diagnostics,
    ...validate(plan, { config: withPreset("strict") }).diagnostics,
  ];
  return { g, text, plan, findings: findings.filter((d) => d.severity !== "info") };
}
