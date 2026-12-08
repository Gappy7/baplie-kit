/**
 * Named config presets. A preset has the shape of `.bapliekitrc.json`; the user's own entries are
 * layered on top (`withPreset`), so an explicit rule entry always wins over the preset.
 */
export type PresetName = "recommended" | "strict";

export interface Preset {
  rules: Record<string, "error">;
}

/**
 * Policy: `strict` = industry conventions + operational requirements, shipped as warnings because
 * the MIG does not state them (ADR 0004 §9), raised to errors for pipelines that own their data.
 * - conventions: ISO 9711-1 positions (bay parity, overlap, even tiers, stacks without gaps),
 *   ISO 6346 id format and size-type code format;
 * - operational requirements: port of loading and discharge present.
 * Never included: configurable heuristics whose thresholds have no normative source (WGT-002,
 * WGT-004, WGT-006, RFR-002, RFR-003); they stay as configured by the rule or the user.
 */
export const STRICT_RULES = [
  "BPL-EQD-002",
  "BPL-EQD-004",
  "BPL-POS-003",
  "BPL-POS-004",
  "BPL-POS-005",
  "BPL-POS-006",
  "BPL-PRT-001",
] as const;

export const PRESETS: Readonly<Record<PresetName, Preset>> = {
  recommended: { rules: {} },
  strict: { rules: Object.fromEntries(STRICT_RULES.map((id) => [id, "error" as const])) },
};

export const PRESET_NAMES = Object.keys(PRESETS) as PresetName[];

/** The config to pass to `validate`: preset entries first, `config.rules` over them. */
export function withPreset(preset: PresetName, config?: unknown): unknown {
  const base = PRESETS[preset].rules;
  if (Object.keys(base).length === 0) return config;
  if (config === undefined || config === null) return { rules: { ...base } };
  if (typeof config !== "object" || Array.isArray(config)) return config; // resolveConfig reports it
  const own = (config as { rules?: unknown }).rules;
  if (own !== undefined && (typeof own !== "object" || own === null || Array.isArray(own)))
    return config;
  return { ...config, rules: { ...base, ...(own as object | undefined) } };
}
