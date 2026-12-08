export type Severity = "error" | "warning" | "info";

/** Position of a segment in the decoded text (UTF-16 units, BOM stripped). */
export interface Span {
  /** 0-based index among segments (UNA excluded). */
  segmentIndex: number;
  /** 1-based line of the segment tag. */
  line: number;
  /** 1-based column of the segment tag. */
  column: number;
  /** Offset of the tag in the decoded text. */
  offset: number;
  /** Length of the segment text, terminator excluded. */
  length: number;
}

/** `elements` hold unescaped component values; an empty element is `[""]`. */
export interface Segment {
  tag: string;
  elements: string[][];
  span: Span;
}

/** Syntax-layer diagnostic (BPL-SYN-*). Same shape family as the model Diagnostic. */
export interface SyntaxDiagnostic {
  ruleId: string;
  severity: Severity;
  message: string;
  span?: Span;
}

/** Empty string means "not in use" for `release` and `repetition`. */
export interface Separators {
  component: string;
  data: string;
  decimal: string;
  release: string;
  repetition: string;
  terminator: string;
}

export type Charset = "latin1" | "utf-8";

export interface TokenizeOptions {
  /** Longest accepted segment, in characters. Longer ones are skipped with a diagnostic. */
  maxSegmentLength?: number;
  /** Most segments read. Reading stops with a diagnostic beyond this. */
  maxSegments?: number;
  /** Most diagnostics kept; one final note says how many were dropped. */
  maxDiagnostics?: number;
}

export interface TokenizeResult {
  segments: Segment[];
  diagnostics: SyntaxDiagnostic[];
  separators: Separators;
  /** True when a UNA segment was present and valid. */
  una: boolean;
  charset: Charset;
  /** True when maxSegments stopped the read. */
  truncated: boolean;
}

export const DEFAULT_SEPARATORS: Separators = {
  component: ":",
  data: "+",
  decimal: ".",
  release: "?",
  repetition: "",
  terminator: "'",
};
