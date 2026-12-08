/**
 * Named config presets. A preset has the shape of `.bapliekitrc.json`; the user's own entries are
 * layered on top (`withPreset`), so an explicit rule entry always wins over the preset.
 */
export type PresetName = "recommended" | "strict";

export interface Preset {
  rules: Record<string, "error">;
}

/**
 * Rules whose basis is a convention rather than the MIG, shipped as warnings (ADR 0004 §9): the
 * ISO 9711-1 position conventions (bay parity, overlap, even tiers, stacks without gaps) and the
 * ISO 6346 id format. `strict` raises them to errors for pipelines that own their data.
 */
export const STRICT_RULES = [
  "BPL-EQD-002",
  "BPL-POS-003",
  "BPL-POS-004",
  "BPL-POS-005",
  "BPL-POS-006",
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
