import type { Reefer, ReeferSetting } from "@baplie-kit/core";

/** `TMP` value meaning "plugged in, setting unknown" (3.1.1 pos 00380). */
export const UNKNOWN_SETTING = -999;

export interface Reading {
  /** Where in the segment: set temperature, range minimum or range maximum. */
  what: "set temperature" | "range minimum" | "range maximum";
  value: number;
  unit: "CEL" | "FAH";
}

/** Settings to check: every scheduled instance, or the reefer itself when there is no schedule. */
export const settingsOf = (r: Reefer): readonly ReeferSetting[] =>
  r.schedule.length > 0 ? r.schedule : [r];

/** Every temperature value of one setting, as sent (no unit conversion). */
export function readings(s: ReeferSetting): Reading[] {
  const out: Reading[] = [];
  if (s.setTemp && s.setTemp.value !== UNKNOWN_SETTING) {
    out.push({ what: "set temperature", ...s.setTemp });
  }
  if (s.range) {
    const { min, max, unit } = s.range;
    if (min !== undefined) out.push({ what: "range minimum", value: min, unit });
    if (max !== undefined) out.push({ what: "range maximum", value: max, unit });
  }
  return out;
}

export const toCelsius = (r: Reading): number =>
  r.unit === "FAH" ? ((r.value - 32) * 5) / 9 : r.value;
