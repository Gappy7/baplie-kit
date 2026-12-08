import type { Severity } from "@baplie-kit/core";
import type { AnyRule, RuleOptions } from "./types.js";

export class ConfigError extends Error {
  override readonly name = "ConfigError";
}

export interface ResolvedRuleConfig {
  enabled: boolean;
  severity: Severity;
  options: RuleOptions;
}

export type ResolvedConfig = ReadonlyMap<string, ResolvedRuleConfig>;

const SEVERITIES = ["error", "warning", "info"];

/**
 * Turn the parsed `.bapliekitrc.json` (or the programmatic options, same shape) into one entry per
 * rule. Pure; throws `ConfigError` on unknown rules, option keys or value types.
 * Entry forms: "off" | "on" | Severity | [Severity | "on", options].
 */
export function resolveConfig(input: unknown, registry: readonly AnyRule[]): ResolvedConfig {
  const out = new Map<string, ResolvedRuleConfig>();
  for (const r of registry) {
    out.set(r.id, {
      enabled: true,
      severity: r.severity,
      options: { ...(r.options?.defaults ?? {}) },
    });
  }
  if (input === undefined || input === null) return out;
  if (typeof input !== "object" || Array.isArray(input))
    throw new ConfigError("Config must be an object");
  const { rules, $schema: _schema, ...rest } = input as Record<string, unknown>;
  const unknownTop = Object.keys(rest)[0];
  if (unknownTop !== undefined) throw new ConfigError(`Unknown config key "${unknownTop}"`);
  if (rules === undefined) return out;
  if (typeof rules !== "object" || rules === null || Array.isArray(rules)) {
    throw new ConfigError('"rules" must be an object');
  }
  for (const [id, entry] of Object.entries(rules)) {
    const rule = registry.find((r) => r.id === id);
    const cur = out.get(id);
    if (!rule || !cur) throw new ConfigError(`Unknown rule "${id}"`);
    const [level, opts] = Array.isArray(entry) ? entry : [entry, undefined];
    if (Array.isArray(entry) && entry.length > 2)
      throw new ConfigError(`${id}: too many array items`);
    if (level === "off") cur.enabled = false;
    else if (level === "on") cur.enabled = true;
    else if (typeof level === "string" && SEVERITIES.includes(level)) {
      cur.enabled = true;
      cur.severity = level as Severity;
    } else {
      throw new ConfigError(`${id}: expected "off", "on", "error", "warning" or "info"`);
    }
    if (opts === undefined) continue;
    if (typeof opts !== "object" || opts === null || Array.isArray(opts)) {
      throw new ConfigError(`${id}: options must be an object`);
    }
    const spec = rule.options;
    for (const [k, v] of Object.entries(opts)) {
      const def = spec?.defaults[k];
      if (def === undefined) throw new ConfigError(`${id}: unknown option "${k}"`);
      if (typeof v !== typeof def)
        throw new ConfigError(`${id}: option "${k}" must be a ${typeof def}`);
      const allowed = spec?.allowed?.[k];
      if (allowed && !allowed.includes(v as never)) {
        throw new ConfigError(`${id}: option "${k}" must be one of ${allowed.join(", ")}`);
      }
      cur.options[k] = v as string | number | boolean;
    }
  }
  return out;
}
