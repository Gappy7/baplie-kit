import { serialize } from "../edifact/serialize.js";
import type { Segment, Separators } from "../edifact/types.js";
import { parseDateValue } from "./dates.js";
import type { Detection } from "./detect.js";
import {
  GrammarEngine,
  type GrammarEvents,
  type GrammarIssue,
  type GroupRule,
  type SegmentRule,
} from "./grammar/engine.js";
import type {
  DateValue,
  Diagnostic,
  Equipment,
  EquipmentExtensions,
  FreeText,
  PortRef,
  SourceSpan,
  StowageLocation,
  StowagePlan,
  UnmappedReason,
  UnmappedSegment,
} from "./model.js";
import type { VariantId, VariantTracker } from "./tolerance.js";
import { cv, el, ensure, opt } from "./util.js";

export interface MapperOptions {
  detection: Detection;
  interchange: StowagePlan["meta"]["interchange"];
  separators: Separators;
  tracker: VariantTracker;
  emit: (d: Diagnostic) => void;
  keepRaw: boolean;
}

/** What `parse.ts` needs from a version mapper. */
export interface MessageMapper {
  push(s: Segment): void;
  finish(): StowagePlan;
}

export const nonEmpty = (v: string): boolean => v !== "";

/**
 * Plumbing shared by the version mappers: grammar engine wiring, source spans, diagnostics,
 * `unmapped` bookkeeping and the segment readers that mean the same in every version.
 * Subclasses are visitors over their own grammar table (ADR 0003 §4).
 */
export abstract class MapperBase implements GrammarEvents, MessageMapper {
  readonly plan: StowagePlan;
  protected readonly engine: GrammarEngine;
  protected readonly rejected: UnmappedSegment[] = [];
  protected readonly byPosition = new Map<string, StowageLocation>();
  protected lastIdx = 0;
  protected curPath: readonly string[] = [];

  protected loc: StowageLocation | undefined;
  protected eq: Equipment | undefined;

  /** Citation prefix for diagnostics, e.g. `BAPLIE 3.1.1 MIG §4.4`. */
  protected abstract readonly mig: string;
  /** Used in "not in the … structure" messages. */
  protected abstract readonly label: string;

  /** Citation of a MIG position/page, e.g. `… pos 00270` (v3) or `… p. 13` (v2). */
  protected posRef(pos: string): string {
    return `${this.mig} pos ${pos}`;
  }

  constructor(
    protected readonly o: MapperOptions,
    grammar: GroupRule,
  ) {
    this.plan = {
      meta: {
        bapliVersion: o.detection.version,
        family: o.detection.family,
        scope: "unknown",
        stage: "unknown",
        interchange: o.interchange,
      },
      voyage: { vessel: {}, dates: {} },
      locations: [],
      source: { segmentIndex: 0, segmentCount: 0, line: 0, column: 0 },
      extensions: {},
    };
    this.engine = new GrammarEngine(grammar, this, (i) => this.onIssue(i));
  }

  abstract open(g: GroupRule, trigger: Segment, path: readonly string[]): void;
  abstract close(g: GroupRule, path: readonly string[]): void;
  abstract segment(rule: SegmentRule, s: Segment, path: readonly string[]): void;

  push(s: Segment): void {
    this.engine.push(s);
  }

  finish(): StowagePlan {
    this.engine.finish();
    if (this.plan.source.segmentCount > 0) {
      this.plan.source.segmentCount = this.lastIdx - this.plan.source.segmentIndex + 1;
    }
    if (this.rejected.length > 0) this.plan.extensions.unmapped = this.rejected;
    return this.plan;
  }

  // ---- helpers ---------------------------------------------------------------------------

  protected span(s: Segment, count = 1): SourceSpan {
    const r: SourceSpan = {
      segmentIndex: s.span.segmentIndex,
      segmentCount: count,
      line: s.span.line,
      column: s.span.column,
    };
    if (this.o.keepRaw) r.raw = serialize([s], { separators: this.o.separators });
    return r;
  }

  protected where(s: Segment): NonNullable<Diagnostic["location"]> {
    return {
      source: this.span(s),
      ...opt("position", this.loc?.position.raw),
      ...opt("equipmentId", this.eq?.id),
    };
  }

  private onIssue(i: GrammarIssue): void {
    const d: Diagnostic = {
      ruleId: i.ruleId,
      severity: "error",
      message: i.message,
      migRef: i.pos ? this.posRef(i.pos) : this.mig,
    };
    if (i.seg) d.location = this.where(i.seg);
    this.o.emit(d);
  }

  protected variant(id: VariantId, s: Segment): void {
    this.o.tracker.note(id, s);
  }

  protected reject(s: Segment, reason: UnmappedReason, why: string): void {
    this.lastIdx = s.span.segmentIndex;
    const u: UnmappedSegment = {
      tag: s.tag,
      raw: serialize([s], { separators: this.o.separators }),
      source: this.span(s),
      path: this.curPath.join("/"),
      reason,
      ...opt("position", this.loc?.position.raw),
      ...opt("equipmentId", this.eq?.id),
    };
    this.rejected.push(u);
    // Out-of-order was already reported by the grammar engine (BPL-SYN-006).
    if (reason === "out-of-order") return;
    this.o.emit({
      ruleId: "BPL-SYN-007",
      severity: "info",
      message: `${s.tag} kept in extensions.unmapped (${reason}): ${why}`,
      location: this.where(s),
      migRef: this.mig,
    });
  }

  unmapped(s: Segment, reason: "unknown-segment" | "out-of-order", path: readonly string[]): void {
    this.curPath = path;
    this.reject(
      s,
      reason,
      reason === "unknown-segment" ? `segment not in the ${this.label} structure` : "wrong place",
    );
  }

  protected dtm(s: Segment): DateValue | undefined {
    const c = el(s, 0);
    const value = c[1] ?? "";
    if (value === "") {
      this.reject(s, "malformed", "DTM without a value");
      return undefined;
    }
    const p = parseDateValue(value, c[2] ?? "");
    if (p.twoDigitYear) this.variant("dtm-2digit-year", s);
    return p.date;
  }

  protected port(s: Segment, locEl = 1, termEl = 2): PortRef | undefined {
    const unlocode = cv(s, locEl);
    if (unlocode === "") {
      this.reject(s, "malformed", "LOC without a place id");
      return undefined;
    }
    return { unlocode, ...opt("terminal", cv(s, termEl)) };
  }

  protected text(s: Segment): FreeText {
    return {
      qualifier: cv(s, 0),
      text: el(s, 3).filter(nonEmpty).join(" "),
      ...opt("code", cv(s, 2, 0)),
      ...opt("list", cv(s, 2, 1)),
    };
  }

  protected ext(): EquipmentExtensions {
    const e = this.eq;
    if (!e) return {};
    return ensure(e, "extensions", {});
  }

  /** UNH: message ref and the S009 directory / association code. */
  protected unh(s: Segment): void {
    const m = this.plan.meta;
    this.plan.source = this.span(s, 0);
    this.plan.source.segmentCount = 1;
    m.messageRef = cv(s, 0);
    if (m.messageRef === "") delete m.messageRef;
    if (cv(s, 1, 1) !== "") m.directory = `${cv(s, 1, 1)}${cv(s, 1, 2)}`;
    if (cv(s, 1, 4) !== "") m.associationCode = cv(s, 1, 4);
  }
}
