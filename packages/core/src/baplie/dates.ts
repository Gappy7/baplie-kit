import type { DateValue } from "./model.js";

const DATE = (y: string, mo: string, d: string): boolean =>
  Number(mo) >= 1 && Number(mo) <= 12 && Number(d) >= 1 && Number(d) <= 31 && y.length === 4;
const TIME = (h: string, mi: string): boolean => Number(h) < 24 && Number(mi) < 60;
const UTC = new Set(["UTC", "GMT", "Z"]);

export interface ParsedDate {
  date: DateValue;
  /** Format 101/201/301: two-digit year, no century rule (Q-V2-DTM-1). */
  twoDigitYear: boolean;
}

const FORMATS: Record<string, { re: RegExp; iso?: (r: string[]) => string; twoDigit?: true }> = {
  "102": { re: /^(\d{4})(\d{2})(\d{2})$/, iso: (r) => `${r[1]}-${r[2]}-${r[3]}` },
  "203": {
    re: /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/,
    iso: (r) => `${r[1]}-${r[2]}-${r[3]}T${r[4]}:${r[5]}`,
  },
  "303": {
    re: /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})([A-Z]{1,4})$/,
    iso: (r) => `${r[1]}-${r[2]}-${r[3]}T${r[4]}:${r[5]}${UTC.has(r[6] ?? "") ? "Z" : ""}`,
  },
  "205": {
    re: /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})([+-])(\d{2})(\d{2})$/,
    iso: (r) => `${r[1]}-${r[2]}-${r[3]}T${r[4]}:${r[5]}${r[6]}${r[7]}:${r[8]}`,
  },
  "101": { re: /^\d{6}$/, twoDigit: true },
  "201": { re: /^\d{10}$/, twoDigit: true },
  "301": { re: /^\d{10}[A-Z]{1,4}$/, twoDigit: true },
};

/**
 * DTM C507 (2380 value, 2379 format): 102, 203, 205, 303 give `iso`; 101, 201, 301 (2-digit year)
 * and unknown formats keep only the raw value. `iso` carries no zone unless the text says UTC/GMT
 * (303) or an offset (205).
 */
export function parseDateValue(value: string, format: string): ParsedDate {
  const date: DateValue = { raw: value };
  if (format !== "") date.format = format;
  const f = FORMATS[format];
  if (!f) return { date, twoDigitYear: false };
  const r = f.re.exec(value);
  if (f.twoDigit) return { date, twoDigitYear: true };
  if (
    r &&
    f.iso &&
    DATE(r[1] ?? "", r[2] ?? "", r[3] ?? "") &&
    (r[4] === undefined || TIME(r[4], r[5] ?? ""))
  ) {
    date.iso = f.iso(r);
  }
  return { date, twoDigitYear: false };
}

/** UNB S004: date `YYMMDD` (MIG) or `CCYYMMDD` (examples, Q-UNB-1) and time `HHMM`. */
export function parseInterchangeDate(
  d: string,
  t: string,
): { date: DateValue; eightDigit: boolean } | undefined {
  if (d === "") return undefined;
  if (/^\d{8}$/.test(d) && /^\d{4}$/.test(t)) {
    const p = parseDateValue(d + t, "203");
    p.date.format = "CCYYMMDDHHMM";
    return { date: p.date, eightDigit: true };
  }
  return { date: { raw: d + t, format: t === "" ? "YYMMDD" : "YYMMDDHHMM" }, eightDigit: false };
}
