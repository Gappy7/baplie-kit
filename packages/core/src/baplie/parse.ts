import { iterSegments } from "../edifact/tokenizer.js";
import type { Segment, SyntaxDiagnostic, TokenizeOptions } from "../edifact/types.js";
import { parseInterchangeDate } from "./dates.js";
import { type Detection, detectFromSegments, detectFromUnh, forced } from "./detect.js";
import type { Diagnostic, SourceSpan, StowagePlan } from "./model.js";
import { VariantTracker } from "./tolerance.js";
import { cv, el, opt } from "./util.js";
import { V3Mapper } from "./v3/mapper.js";

export interface ParseOptions extends TokenizeOptions {
  /** Skip detection and use this family (a warning is still given if UNH disagrees). */
  version?: "v2" | "v3";
  /** Fill `SourceSpan.raw` with the segment text. */
  keepRaw?: boolean;
}

export interface ParseResult {
  plan: StowagePlan;
  /** Syntax, envelope and mapper diagnostics in segment order. */
  diagnostics: Diagnostic[];
}

/** Segments read before an uncertain version is decided from the message structure. */
const DETECT_WINDOW = 200;

export function emptyPlan(): StowagePlan {
  return {
    meta: {
      bapliVersion: "unknown",
      family: "unknown",
      scope: "unknown",
      stage: "unknown",
      interchange: {},
    },
    voyage: { vessel: {}, dates: {} },
    locations: [],
    source: { segmentIndex: 0, segmentCount: 0, line: 0, column: 0 },
    extensions: {},
  };
}

const spanOf = (s: Segment): SourceSpan => ({
  segmentIndex: s.span.segmentIndex,
  segmentCount: 1,
  line: s.span.line,
  column: s.span.column,
});

const fromSyntax = (d: SyntaxDiagnostic): Diagnostic => ({
  ruleId: d.ruleId,
  severity: d.severity,
  message: d.message,
  ...(d.span && {
    location: {
      source: {
        segmentIndex: d.span.segmentIndex,
        segmentCount: 1,
        line: d.span.line,
        column: d.span.column,
      },
    },
  }),
});

interface Interchange {
  plans: StowagePlan[];
  diagnostics: Diagnostic[];
}

/**
 * Walks one interchange. `all` false maps only the first message and warns (BPL-SYN-010) about
 * the others; true maps every message. Kept internal so a `parseBaplieInterchange()` returning
 * every plan can be added on top without changing `parseBaplie`.
 */
function runInterchange(
  input: string | Uint8Array,
  options: ParseOptions,
  all: boolean,
): Interchange {
  const stream = iterSegments(input, options);
  const diags: Diagnostic[] = [];
  const tracker = new VariantTracker();
  const plans: StowagePlan[] = [];
  const keepRaw = options.keepRaw ?? false;
  const meta: StowagePlan["meta"]["interchange"] = {};
  const emit = (d: Diagnostic): void => {
    diags.push(d);
  };

  type Mode = "idle" | "deciding" | "mapping" | "skipping";
  let mode = "idle" as Mode;
  let buffer: Segment[] = [];
  let mapper: V3Mapper | undefined;
  let det: Detection | undefined;
  let mapped = 0;

  const start = (d: Detection): void => {
    det = options.version ? forced(options.version, d) : d;
    const unh = buffer[0];
    if (det.warning && unh) {
      emit({
        ruleId: "BPL-SYN-008",
        severity: "warning",
        message: det.warning,
        location: { source: spanOf(unh) },
        migRef: "BAPLIE MIG §4.4 pos 00010",
      });
    }
    if (det.family === "v3") {
      mapper = new V3Mapper({
        detection: det,
        interchange: { ...meta },
        separators: stream.separators,
        tracker,
        emit,
        keepRaw,
      });
      for (const b of buffer) mapper.push(b);
      mode = "mapping";
    } else {
      const plan = emptyPlan();
      plan.meta.family = det.family;
      plan.meta.bapliVersion = det.version;
      plan.meta.interchange = { ...meta };
      plans.push(plan);
      emit({
        ruleId: "BPL-SYN-001",
        severity: "warning",
        message: "BAPLIE 2.x message found: the v2 mapper is not available yet, message not mapped",
        ...(unh && { location: { source: spanOf(unh) } }),
      });
      mode = "skipping";
    }
    buffer = [];
  };

  const end = (): void => {
    if (mode === "deciding") start(detectFromSegments(buffer, det));
    // `start` moves mode on: re-read it through a widened view for the checker.
    if ((mode as Mode) === "mapping" && mapper) {
      plans.push(mapper.finish());
      mapper = undefined;
    }
    mode = "idle";
  };

  for (const s of stream) {
    if (s.tag === "UNB") {
      meta.charset = cv(s, 0, 0);
      Object.assign(
        meta,
        opt("sender", cv(s, 1, 0)),
        opt("recipient", cv(s, 2, 0)),
        opt("controlRef", cv(s, 4, 0)),
      );
      const p = parseInterchangeDate(cv(s, 3, 0), cv(s, 3, 1));
      if (p) {
        meta.preparedAt = p.date;
        if (p.eightDigit) tracker.note("unb-date-8", s);
      }
      continue;
    }
    if (s.tag === "UNH") {
      if (mode !== "idle") end();
      if (!all && mapped > 0) {
        emit({
          ruleId: "BPL-SYN-010",
          severity: "warning",
          message: `Additional message '${cv(s, 0)}' in the interchange not mapped (parseBaplie maps the first only)`,
          location: { source: spanOf(s) },
          migRef: "BAPLIE 3.1.1 MIG §4.3",
        });
        mode = "skipping";
        continue;
      }
      mapped++;
      buffer = [s];
      det = detectFromUnh(s);
      if (det.certain) start(det);
      else mode = "deciding";
      continue;
    }
    if (mode === "deciding") {
      buffer.push(s);
      if (s.tag === "UNT" || buffer.length >= DETECT_WINDOW) {
        start(detectFromSegments(buffer, det));
        if (s.tag === "UNT") end();
      }
    } else if (mode === "mapping") {
      mapper?.push(s);
      if (s.tag === "UNT") end();
    } else if (mode === "skipping" && s.tag === "UNT") {
      mode = "idle";
    }
  }
  end();
  if (mapped === 0) {
    emit({
      ruleId: "BPL-SYN-005",
      severity: "error",
      message: "No UNH message header found",
      migRef: "BAPLIE 3.1.1 MIG §4.4 pos 00010",
    });
    emit({
      ruleId: "BPL-SYN-008",
      severity: "warning",
      message: "BAPLIE version not identifiable: no message found",
    });
    const p = emptyPlan();
    p.meta.interchange = { ...meta };
    plans.push(p);
  }

  const syntax = stream.diagnostics.map(fromSyntax);
  const rank = (d: Diagnostic): number =>
    d.location?.source?.segmentIndex ?? Number.POSITIVE_INFINITY;
  const merged = [...syntax, ...diags, ...tracker.diagnostics(spanOf)];
  merged.sort((a, b) => rank(a) - rank(b));
  return { plans, diagnostics: merged };
}

/**
 * Parse a BAPLIE interchange (text or bytes) into the canonical model. Never throws: an
 * unexpected failure becomes one BPL-SYN-001 error. Only structural diagnostics are produced
 * (BPL-SYN-*); business rules belong to `@baplie-kit/validate`.
 */
export function parseBaplie(input: string | Uint8Array, options: ParseOptions = {}): ParseResult {
  try {
    const r = runInterchange(input, options, false);
    return { plan: r.plans[0] ?? emptyPlan(), diagnostics: r.diagnostics };
  } catch (e) {
    return {
      plan: emptyPlan(),
      diagnostics: [
        {
          ruleId: "BPL-SYN-001",
          severity: "error",
          message: `Parser failure: ${e instanceof Error ? e.message : String(e)}`,
        },
      ],
    };
  }
}

export { el as _el };
