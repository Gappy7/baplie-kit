import type { Segment } from "../../edifact/types.js";

/** M mandatory, R required, D dependent (never checked here), C conditional, O optional. */
export type Usage = "M" | "R" | "D" | "C" | "O";

export interface SegmentRule {
  kind: "seg";
  tag: string;
  usage: Usage;
  max: number;
  /** MIG position number, for references. */
  pos: string;
  /** Extra match condition, e.g. `LOC` with 3227 = 147. */
  when?: (s: Segment) => boolean;
}

/** `children[0]` is the trigger: a segment that opens an instance of the group. */
export interface GroupRule {
  kind: "group";
  name: string;
  usage: Usage;
  max: number;
  pos: string;
  children: [SegmentRule, ...Node[]];
}

export type Node = SegmentRule | GroupRule;

export const seg = (
  tag: string,
  usage: Usage,
  max: number,
  pos: string,
  when?: (s: Segment) => boolean,
): SegmentRule => ({ kind: "seg", tag, usage, max, pos, ...(when ? { when } : {}) });

export const group = (
  name: string,
  usage: Usage,
  max: number,
  pos: string,
  ...children: [SegmentRule, ...Node[]]
): GroupRule => ({ kind: "group", name, usage, max, pos, children });

export interface GrammarEvents {
  /** The trigger segment is delivered by `segment` right after. `path` includes the new group. */
  open(group: GroupRule, trigger: Segment, path: readonly string[]): void;
  segment(rule: SegmentRule, s: Segment, path: readonly string[]): void;
  /** `path` still includes the closing group. */
  close(group: GroupRule, path: readonly string[]): void;
  unmapped(s: Segment, reason: "unknown-segment" | "out-of-order", path: readonly string[]): void;
}

export interface GrammarIssue {
  ruleId: "BPL-SYN-005" | "BPL-SYN-006";
  message: string;
  pos?: string;
  seg?: Segment;
}

interface Frame {
  rule: GroupRule;
  /** Index of the last matched child; -1 before the first. */
  idx: number;
  counts: number[];
  path: string[];
}

const trigger = (n: Node): SegmentRule => (n.kind === "seg" ? n : n.children[0]);
const matches = (n: Node, s: Segment): boolean => {
  const r = trigger(n);
  return r.tag === s.tag && (!r.when || r.when(s));
};
const nameOf = (n: Node): string => (n.kind === "seg" ? n.tag : `${n.name} (${n.children[0].tag})`);

function collectTags(g: GroupRule, into: Set<string>): Set<string> {
  for (const c of g.children) {
    if (c.kind === "seg") into.add(c.tag);
    else collectTags(c, into);
  }
  return into;
}

/**
 * Table-driven segment-group state machine (ADR 0003 §4). Segments are matched forward only:
 * the deepest open group that can take the segment wins, groups above it stay open, groups
 * below it are closed. A segment no open group can take is reported, not matched, and leaves the
 * state unchanged. Groups must start with their trigger segment (`children[0]`).
 */
export class GrammarEngine {
  private readonly stack: Frame[];
  private readonly known: Set<string>;
  private last: Segment | undefined;

  constructor(
    root: GroupRule,
    private readonly events: GrammarEvents,
    private readonly issue: (i: GrammarIssue) => void,
  ) {
    this.stack = [{ rule: root, idx: -1, counts: root.children.map(() => 0), path: [] }];
    this.known = collectTags(root, new Set());
  }

  private path(): string[] {
    return this.stack[this.stack.length - 1]?.path ?? [];
  }

  /** First child of `fr` (at or after the last match, never the trigger of a non-root) that takes `s`. */
  private find(fr: Frame, depth: number, s: Segment): number {
    for (let i = Math.max(fr.idx, depth === 0 ? 0 : 1); i < fr.rule.children.length; i++) {
      const n = fr.rule.children[i];
      if (n && matches(n, s)) return i;
    }
    return -1;
  }

  private missing(fr: Frame, from: number, to: number, at: Segment | undefined): void {
    for (let j = from; j < to; j++) {
      const n = fr.rule.children[j];
      if (n && (n.usage === "M" || n.usage === "R") && fr.counts[j] === 0) {
        this.issue({
          ruleId: "BPL-SYN-005",
          message: `${n.usage === "M" ? "Mandatory" : "Required"} ${nameOf(n)} missing in ${fr.rule.name}`,
          pos: n.pos,
          ...(at ? { seg: at } : {}),
        });
      }
    }
  }

  private closeTop(): void {
    const fr = this.stack[this.stack.length - 1];
    if (!fr) return;
    this.missing(fr, fr.idx + 1, fr.rule.children.length, this.last);
    this.events.close(fr.rule, fr.path);
    this.stack.pop();
  }

  push(s: Segment): void {
    let target = -1;
    let idx = -1;
    for (let f = this.stack.length - 1; f >= 0; f--) {
      const fr = this.stack[f];
      if (!fr) continue;
      const i = this.find(fr, f, s);
      if (i >= 0) {
        target = f;
        idx = i;
        break;
      }
    }
    if (target < 0) {
      const known = this.known.has(s.tag);
      if (known) {
        this.issue({
          ruleId: "BPL-SYN-006",
          message: `Segment ${s.tag} out of MIG order or in the wrong group (inside ${this.path().join("/") || "message"})`,
          seg: s,
        });
      }
      this.events.unmapped(s, known ? "out-of-order" : "unknown-segment", this.path());
      return;
    }
    while (this.stack.length - 1 > target) this.closeTop();
    const fr = this.stack[target];
    const node = fr?.rule.children[idx];
    if (!fr || !node) return;
    this.missing(fr, fr.idx + 1, idx, s);
    fr.idx = idx;
    const count = (fr.counts[idx] ?? 0) + 1;
    fr.counts[idx] = count;
    if (count > node.max) {
      this.issue({
        ruleId: "BPL-SYN-006",
        message: `${nameOf(node)} repeated ${count} times, maximum is ${node.max}`,
        pos: node.pos,
        seg: s,
      });
    }
    this.last = s;
    if (node.kind === "seg") {
      this.events.segment(node, s, fr.path);
      return;
    }
    const path = [...fr.path, node.name];
    this.stack.push({ rule: node, idx: 0, counts: node.children.map(() => 0), path });
    const top = this.stack[this.stack.length - 1];
    if (top) top.counts[0] = 1;
    this.events.open(node, s, path);
    this.events.segment(node.children[0], s, path);
  }

  /** End of message: closes every open group and reports missing mandatory segments. */
  finish(): void {
    while (this.stack.length > 0) this.closeTop();
  }
}
