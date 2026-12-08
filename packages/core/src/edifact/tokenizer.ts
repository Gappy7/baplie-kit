import { checkString, decode } from "./charset.js";
import { EnvelopeChecker } from "./envelope.js";
import type {
  Charset,
  Segment,
  Separators,
  SyntaxDiagnostic,
  TokenizeOptions,
  TokenizeResult,
} from "./types.js";
import { parseUna } from "./una.js";

export const DEFAULT_MAX_SEGMENT_LENGTH = 1_000_000;
export const DEFAULT_MAX_SEGMENTS = 10_000_000;
export const DEFAULT_MAX_DIAGNOSTICS = 1000;

const TAG = /^[A-Z0-9]{3}$/;

/** Slice a component, dropping wrapped CR/LF and applying the release character. */
function take(s: string, from: number, to: number, dirty: boolean, rC: number): string {
  const raw = s.slice(from, to);
  if (!dirty) return raw;
  let out = "";
  for (let k = 0; k < raw.length; k++) {
    const ch = raw.charCodeAt(k);
    if (ch === 10 || ch === 13) continue;
    if (ch === rC) {
      k++;
      while (k < raw.length && (raw.charCodeAt(k) === 10 || raw.charCodeAt(k) === 13)) k++;
      if (k >= raw.length) break;
    }
    out += raw.charAt(k);
  }
  return out;
}

/**
 * Lazy segment reader. Decoding and UNA parsing happen in the constructor, so `separators`,
 * `charset` and the first diagnostics are available before iteration. `diagnostics` keeps
 * growing while iterating; envelope checks run when the iteration ends.
 * Never throws.
 */
export class SegmentStream implements Iterable<Segment> {
  readonly diagnostics: SyntaxDiagnostic[] = [];
  readonly separators: Separators;
  readonly charset: Charset;
  readonly una: boolean;
  truncated = false;

  private readonly text: string;
  private readonly start: number;
  private readonly maxLen: number;
  private readonly maxSegs: number;
  private readonly maxDiags: number;
  private dropped = 0;
  private used = false;

  constructor(input: string | Uint8Array, options: TokenizeOptions = {}) {
    this.maxLen = options.maxSegmentLength ?? DEFAULT_MAX_SEGMENT_LENGTH;
    this.maxSegs = options.maxSegments ?? DEFAULT_MAX_SEGMENTS;
    this.maxDiags = options.maxDiagnostics ?? DEFAULT_MAX_DIAGNOSTICS;
    let pre: SyntaxDiagnostic[];
    if (typeof input === "string") {
      const c = checkString(input);
      this.text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
      this.charset = c.charset;
      pre = c.diagnostics;
    } else {
      const d = decode(input);
      this.text = d.text;
      this.charset = d.charset;
      pre = d.diagnostics;
    }
    for (const d of pre) this.emit(d);
    const una = parseUna(this.text);
    for (const d of una.diagnostics) this.emit(d);
    this.separators = una.separators;
    this.una = una.present;
    this.start = una.next;
  }

  private emit(d: SyntaxDiagnostic): void {
    if (this.diagnostics.length < this.maxDiags) this.diagnostics.push(d);
    else this.dropped++;
  }

  [Symbol.iterator](): Iterator<Segment> {
    if (this.used) throw new TypeError("SegmentStream can be iterated once");
    this.used = true;
    return this.read();
  }

  private *read(): Generator<Segment> {
    const s = this.text;
    const n = s.length;
    const { component, data, release, terminator } = this.separators;
    const cC = component.charCodeAt(0);
    const dC = data.charCodeAt(0);
    const rC = release === "" ? -1 : release.charCodeAt(0);
    const tC = terminator.charCodeAt(0);
    const maxLen = this.maxLen;
    const env = new EnvelopeChecker((d) => this.emit(d));

    // line of the starting position (UNA/BOM/whitespace skipped before it)
    let line = 1;
    let lineStart = 0;
    for (let k = 0; k < this.start; k++) {
      if (s.charCodeAt(k) === 10) {
        line++;
        lineStart = k + 1;
      }
    }
    let i = this.start;
    let index = 0;
    let finished = true;

    while (true) {
      // skip inter-segment whitespace
      while (i < n) {
        const c = s.charCodeAt(i);
        if (c === tC || c === dC || c === cC) break;
        if (c === 10) {
          line++;
          lineStart = i + 1;
        } else if (c !== 13 && c !== 32 && c !== 9 && c !== 0xa0 && c !== 0xfeff) break;
        i++;
      }
      if (i >= n) break;
      if (index >= this.maxSegs) {
        this.truncated = true;
        finished = false;
        this.emit({
          ruleId: "BPL-SYN-001",
          severity: "error",
          message: `Segment limit of ${this.maxSegs} reached, remaining input ignored`,
        });
        break;
      }

      const start = i;
      const startLine = line;
      const startCol = i - lineStart + 1;
      let tag: string | undefined;
      const elements: string[][] = [];
      let comps: string[] | undefined;
      let compStart = i;
      let dirty = false; // release char or CR/LF seen in the current segment
      let overflow = false;
      let terminated = false;

      for (; i < n; i++) {
        const c = s.charCodeAt(i);
        if (c === rC) {
          dirty = true;
          i++;
          while (i < n && (s.charCodeAt(i) === 10 || s.charCodeAt(i) === 13)) {
            if (s.charCodeAt(i) === 10) {
              line++;
              lineStart = i + 1;
            }
            i++;
          }
          continue;
        }
        if (c === tC) {
          terminated = true;
          break;
        }
        if (c === dC) {
          if (i - start > maxLen) overflow = true;
          if (!overflow) {
            if (tag === undefined) tag = take(s, compStart, i, dirty, rC);
            else {
              const v = take(s, compStart, i, dirty, rC);
              if (comps === undefined) elements.push([v]);
              else {
                comps.push(v);
                elements.push(comps);
                comps = undefined;
              }
            }
          }
          compStart = i + 1;
        } else if (c === cC) {
          if (tag !== undefined) {
            if (i - start > maxLen) overflow = true;
            if (!overflow) {
              const v = take(s, compStart, i, dirty, rC);
              if (comps === undefined) comps = [v];
              else comps.push(v);
            }
            compStart = i + 1;
          }
        } else if (c === 10) {
          dirty = true;
          line++;
          lineStart = i + 1;
        } else if (c === 13) dirty = true;
      }

      let end = i;
      if (!terminated) {
        // trim trailing whitespace of an unterminated last segment
        while (end > start && s.charCodeAt(end - 1) <= 32) end--;
        if (end < compStart) compStart = end;
      }
      const length = end - start;
      if (length > maxLen) overflow = true;
      const span = {
        segmentIndex: index,
        line: startLine,
        column: startCol,
        offset: start,
        length,
      };
      if (terminated) i++;
      else if (i >= n) i = n;

      if (overflow) {
        this.emit({
          ruleId: "BPL-SYN-001",
          severity: "error",
          message: `Segment longer than ${maxLen} characters skipped`,
          span,
        });
        index++;
        continue;
      }
      if (tag === undefined) tag = take(s, compStart, end, dirty, rC);
      else {
        const v = take(s, compStart, end, dirty, rC);
        if (comps === undefined) elements.push([v]);
        else {
          comps.push(v);
          elements.push(comps);
        }
      }
      const seg: Segment = { tag, elements, span };
      if (!TAG.test(tag)) {
        this.emit({
          ruleId: "BPL-SYN-001",
          severity: "error",
          message: `Unparseable segment: invalid tag '${tag.slice(0, 20)}'`,
          span,
        });
      }
      if (!terminated) {
        this.emit({
          ruleId: "BPL-SYN-001",
          severity: "warning",
          message: "Missing segment terminator at end of input",
          span,
        });
      }
      index++;
      env.push(seg);
      yield seg;
    }

    if (finished) env.finish();
    if (this.dropped > 0) {
      this.diagnostics.push({
        ruleId: "BPL-SYN-001",
        severity: "info",
        message: `${this.dropped} further diagnostics dropped (limit ${this.maxDiags})`,
      });
      this.dropped = 0;
    }
  }
}

/** Streaming API: lazy iteration over segments. See `SegmentStream`. */
export function iterSegments(input: string | Uint8Array, options?: TokenizeOptions): SegmentStream {
  return new SegmentStream(input, options);
}

/** Tokenize a whole interchange. Never throws. */
export function tokenize(input: string | Uint8Array, options?: TokenizeOptions): TokenizeResult {
  try {
    const stream = new SegmentStream(input, options);
    const segments = [...stream];
    return {
      segments,
      diagnostics: stream.diagnostics,
      separators: stream.separators,
      una: stream.una,
      charset: stream.charset,
      truncated: stream.truncated,
    };
  } catch (e) {
    // Defensive: the reader is not expected to throw (e.g. RangeError on absurd input).
    return {
      segments: [],
      diagnostics: [
        {
          ruleId: "BPL-SYN-001",
          severity: "error",
          message: `Tokenizer failure: ${e instanceof Error ? e.message : String(e)}`,
        },
      ],
      separators: {
        component: ":",
        data: "+",
        decimal: ".",
        release: "?",
        repetition: "",
        terminator: "'",
      },
      una: false,
      charset: "latin1",
      truncated: true,
    };
  }
}
