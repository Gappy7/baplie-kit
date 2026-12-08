import { DEFAULT_SEPARATORS, type Separators, type SyntaxDiagnostic } from "./types.js";

export interface UnaResult {
  separators: Separators;
  /** Offset of the first char after the UNA segment (or after leading whitespace/BOM). */
  next: number;
  present: boolean;
  diagnostics: SyntaxDiagnostic[];
}

const BAD = /[A-Za-z0-9 ]/;

/** Parse an optional UNA at the start of `text`. Invalid advice falls back to defaults. */
export function parseUna(text: string): UnaResult {
  let i = 0;
  if (text.charCodeAt(0) === 0xfeff) i++;
  while (i < text.length && (text.charCodeAt(i) <= 32 || text.charCodeAt(i) === 0xa0)) i++;
  const none: UnaResult = {
    separators: DEFAULT_SEPARATORS,
    next: i,
    present: false,
    diagnostics: [],
  };
  if (!text.startsWith("UNA", i)) return none;
  const err = (message: string): UnaResult => ({
    ...none,
    next: Math.min(text.length, i + 9),
    diagnostics: [{ ruleId: "BPL-SYN-001", severity: "error", message }],
  });
  if (text.length < i + 9)
    return { ...err("Truncated UNA service string advice, using defaults"), next: text.length };
  const c = (k: number) => text.charAt(i + 3 + k);
  const sep: Separators = {
    component: c(0),
    data: c(1),
    decimal: c(2),
    release: c(3) === " " ? "" : c(3),
    repetition: c(4) === " " ? "" : c(4),
    terminator: c(5),
  };
  const must = [sep.component, sep.data, sep.terminator];
  if (sep.release) must.push(sep.release);
  if (must.some((x) => BAD.test(x)) || new Set(must).size !== must.length) {
    return err("Invalid UNA service string advice, using default separators");
  }
  return { separators: sep, next: i + 9, present: true, diagnostics: [] };
}
