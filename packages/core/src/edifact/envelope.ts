import type { Segment, Severity, SyntaxDiagnostic } from "./types.js";

type Emit = (d: SyntaxDiagnostic) => void;

const val = (s: Segment, e: number, c = 0): string | undefined => s.elements[e]?.[c];

/**
 * Incremental UNB/UNZ, UNG/UNE and UNH/UNT checks. Feed every segment to `push`, then call
 * `finish` once at end of input (skip it when input was truncated).
 */
export class EnvelopeChecker {
  private unb: { ref: string | undefined; messages: number; groups: number } | undefined;
  private ung: { ref: string | undefined; messages: number } | undefined;
  private unh: { ref: string | undefined; count: number; seg: Segment } | undefined;

  constructor(private readonly emit: Emit) {}

  private report(id: string, severity: Severity, message: string, s: Segment): void {
    this.emit({ ruleId: id, severity, message, span: s.span });
  }

  push(s: Segment): void {
    if (this.unh) this.unh.count++;
    switch (s.tag) {
      case "UNB":
        this.closeOpen(s, "UNB");
        this.unb = { ref: val(s, 4), messages: 0, groups: 0 };
        break;
      case "UNG":
        if (!this.unb)
          this.report("BPL-SYN-003", "warning", "UNG outside a UNB/UNZ interchange", s);
        this.closeGroup(s, "UNG");
        this.ung = { ref: val(s, 4), messages: 0 };
        if (this.unb) this.unb.groups++;
        break;
      case "UNH":
        if (!this.unb)
          this.report("BPL-SYN-003", "warning", "UNH outside a UNB/UNZ interchange", s);
        if (this.unh)
          this.report(
            "BPL-SYN-004",
            "error",
            "UNH without UNT for the previous message",
            this.unh.seg,
          );
        this.unh = { ref: val(s, 0), count: 1, seg: s };
        if (this.unb) this.unb.messages++;
        if (this.ung) this.ung.messages++;
        break;
      case "UNT":
        this.onUnt(s);
        break;
      case "UNE":
        this.onUne(s);
        break;
      case "UNZ":
        this.onUnz(s);
        break;
    }
  }

  private onUnt(s: Segment): void {
    const m = this.unh;
    if (!m) {
      this.report("BPL-SYN-004", "error", "UNT without a matching UNH", s);
      return;
    }
    this.unh = undefined;
    const declared = val(s, 0);
    if (declared === undefined || !/^\d+$/.test(declared) || Number(declared) !== m.count) {
      this.report(
        "BPL-SYN-002",
        "error",
        `UNT declares ${declared ?? "no"} segments, message has ${m.count}`,
        s,
      );
    }
    const ref = val(s, 1);
    if (ref !== m.ref) {
      this.report(
        "BPL-SYN-004",
        "error",
        `UNT reference '${ref ?? ""}' does not match UNH reference '${m.ref ?? ""}'`,
        s,
      );
    }
  }

  private onUne(s: Segment): void {
    const g = this.ung;
    if (!g) {
      this.report("BPL-SYN-003", "error", "UNE without a matching UNG", s);
      return;
    }
    this.closeMessage(s);
    this.ung = undefined;
    this.compare(s, "UNE", "messages", g.messages, g.ref, "UNG");
  }

  private onUnz(s: Segment): void {
    const i = this.unb;
    if (!i) {
      this.report("BPL-SYN-003", "error", "UNZ without a matching UNB", s);
      return;
    }
    this.closeMessage(s);
    this.closeGroup(s, "UNZ");
    this.unb = undefined;
    this.compare(
      s,
      "UNZ",
      i.groups > 0 ? "groups" : "messages",
      i.groups || i.messages,
      i.ref,
      "UNB",
    );
  }

  private compare(
    s: Segment,
    tag: string,
    what: string,
    actual: number,
    openRef: string | undefined,
    openTag: string,
  ): void {
    const declared = val(s, 0);
    if (declared === undefined || !/^\d+$/.test(declared) || Number(declared) !== actual) {
      this.report(
        "BPL-SYN-003",
        "error",
        `${tag} declares ${declared ?? "no"} ${what}, found ${actual}`,
        s,
      );
    }
    const ref = val(s, 1);
    if (ref !== openRef) {
      this.report(
        "BPL-SYN-003",
        "error",
        `${tag} control reference '${ref ?? ""}' does not match ${openTag} '${openRef ?? ""}'`,
        s,
      );
    }
  }

  private closeMessage(at: Segment): void {
    if (this.unh) {
      this.report(
        "BPL-SYN-004",
        "error",
        "UNH without UNT before end of group or interchange",
        this.unh.seg,
      );
      this.unh = undefined;
    }
    void at;
  }

  private closeGroup(at: Segment, by: string): void {
    if (this.ung) {
      this.report("BPL-SYN-003", "error", `UNG without UNE before ${by}`, at);
      this.ung = undefined;
    }
  }

  private closeOpen(at: Segment, by: string): void {
    if (this.unb) {
      this.report("BPL-SYN-003", "error", `UNB without UNZ before ${by}`, at);
      this.unb = undefined;
    }
    this.closeMessage(at);
    this.closeGroup(at, by);
  }

  /** Report anything still open at end of input. */
  finish(): void {
    if (this.unh)
      this.report("BPL-SYN-004", "error", "UNH without UNT at end of input", this.unh.seg);
    if (this.ung) {
      this.emit({
        ruleId: "BPL-SYN-003",
        severity: "error",
        message: "UNG without UNE at end of input",
      });
    }
    if (this.unb) {
      this.emit({
        ruleId: "BPL-SYN-003",
        severity: "error",
        message: "UNB without UNZ at end of input",
      });
    }
  }
}
