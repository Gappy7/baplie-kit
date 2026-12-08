import type { Severity } from "@baplie-kit/core";
import type { UnitRow } from "./view-index.js";

export type ColorMode = "pod" | "operator" | "type" | "weight" | "severity";

export const COLOR_MODES: { id: ColorMode; label: string }[] = [
  { id: "pod", label: "Port of discharge" },
  { id: "operator", label: "Operator" },
  { id: "type", label: "Cargo type" },
  { id: "weight", label: "Weight" },
  { id: "severity", label: "Diagnostics" },
];

/**
 * Okabe-Ito (colour-blind safe) plus two tones of it; values past the tenth get the same hues
 * with a hatch overlay, and every cell also carries a text code.
 */
export const CATEGORICAL = [
  "#0072B2",
  "#E69F00",
  "#009E73",
  "#CC79A7",
  "#56B4E9",
  "#D55E00",
  "#F0E442",
  "#7A5195",
  "#8C6D31",
  "#9AA5B1",
] as const;

export const SEVERITY_COLOR: Record<Severity | "none", string> = {
  error: "#C0262D",
  warning: "#E69F00",
  info: "#56B4E9",
  none: "#DCE3EA",
};

/** Sequential, light to dark, readable in grey-scale. */
export const WEIGHT_BINS = [
  { max: 5000, label: "< 5 t", color: "#E3EEF8" },
  { max: 10000, label: "5–10 t", color: "#A9CBE8" },
  { max: 20000, label: "10–20 t", color: "#5E9BCF" },
  { max: 25000, label: "20–25 t", color: "#2B65A8" },
  { max: Number.POSITIVE_INFINITY, label: "≥ 25 t", color: "#0D2F66" },
] as const;

export const TYPE_COLOR = {
  dg: "#D55E00",
  oog: "#CC79A7",
  reefer: "#56B4E9",
  empty: "#F4F6F8",
  dry: "#9AA5B1",
} as const;
export type CargoType = keyof typeof TYPE_COLOR;
export const TYPE_LABEL: Record<CargoType, string> = {
  dg: "Dangerous goods",
  oog: "Out of gauge",
  reefer: "Reefer (active)",
  empty: "Empty",
  dry: "Full, dry",
};
const TYPE_CODE: Record<CargoType, string> = {
  dg: "DG",
  oog: "OOG",
  reefer: "RF",
  empty: "MT",
  dry: "",
};

/** Priority DG > OOG > reefer > empty > dry (ADR 0005 §3). */
export function cargoType(u: UnitRow): CargoType {
  if (u.dg) return "dg";
  if (u.oog) return "oog";
  if (u.reefer) return "reefer";
  if (u.empty) return "empty";
  return "dry";
}

/** Stable categorical index per value: most frequent value first, then alphabetical. */
export function categoryIndex(values: Iterable<string | undefined>): Map<string, number> {
  const freq = new Map<string, number>();
  for (const v of values) if (v) freq.set(v, (freq.get(v) ?? 0) + 1);
  const sorted = [...freq.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  return new Map(sorted.map(([v], i) => [v, i]));
}

export interface Palette {
  pod: Map<string, number>;
  operator: Map<string, number>;
}

export function buildPalette(units: readonly UnitRow[]): Palette {
  return {
    pod: categoryIndex(units.map((u) => u.pod)),
    operator: categoryIndex(units.map((u) => u.operator)),
  };
}

export interface CellStyle {
  fill: string;
  /** Hatch overlay (category past the palette length, or unknown value). */
  hatch: boolean;
  /** Up to 3 characters drawn in the cell. */
  text: string;
  /** Legend key the cell belongs to. */
  key: string;
  /** Plain-language value, for the inspector and screen readers. */
  label: string;
}

const MISSING: CellStyle = {
  fill: "#FFFFFF",
  hatch: true,
  text: "?",
  key: "?",
  label: "not given",
};

function categorical(map: Map<string, number>, v: string | undefined, text: string): CellStyle {
  if (!v) return MISSING;
  const i = map.get(v) ?? 0;
  return {
    fill: CATEGORICAL[i % CATEGORICAL.length] as string,
    hatch: i >= CATEGORICAL.length,
    text,
    key: v,
    label: v,
  };
}

export function weightBin(kg: number | undefined) {
  return kg === undefined ? undefined : WEIGHT_BINS.find((b) => kg < b.max);
}

export function cellStyle(mode: ColorMode, u: UnitRow, palette: Palette): CellStyle {
  switch (mode) {
    case "pod":
      return categorical(palette.pod, u.pod, u.pod ? u.pod.slice(2) : "");
    case "operator":
      return categorical(palette.operator, u.operator, u.operator ?? "");
    case "type": {
      const t = cargoType(u);
      return {
        fill: TYPE_COLOR[t],
        hatch: false,
        text: TYPE_CODE[t],
        key: t,
        label: TYPE_LABEL[t],
      };
    }
    case "weight": {
      const b = weightBin(u.weightKg);
      if (!b || u.weightKg === undefined) return MISSING;
      const t = Math.round(u.weightKg / 1000);
      return {
        fill: b.color,
        hatch: false,
        text: String(t),
        key: b.label,
        label: `${(u.weightKg / 1000).toFixed(1)} t`,
      };
    }
    case "severity": {
      const s = u.worst ?? "none";
      const text = { error: "ERR", warning: "WRN", info: "i", none: "" }[s];
      const label = s === "none" ? "No diagnostics" : `Worst diagnostic: ${s}`;
      return { fill: SEVERITY_COLOR[s], hatch: false, text, key: s, label };
    }
  }
}

/** Black or white text, whichever contrasts more with the fill (WCAG relative luminance). */
export function inkFor(hex: string): string {
  const c = [1, 3, 5].map((i) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * (c[0] ?? 0) + 0.7152 * (c[1] ?? 0) + 0.0722 * (c[2] ?? 0);
  return (l + 0.05) / 0.05 > 1.05 / (l + 0.05) ? "#10202F" : "#FFFFFF";
}
