import { DEFAULT_SEPARATORS, type Segment, type Separators } from "./types.js";

export interface SerializeOptions {
  separators?: Separators;
  /** Emit a UNA service string advice first. */
  una?: boolean;
  /** Text placed after each terminator. Default none. */
  eol?: "" | "\n" | "\r\n";
}

/** Write segments back to EDIFACT text, escaping separators with the release character. */
export function serialize(segments: readonly Segment[], options: SerializeOptions = {}): string {
  const sep = options.separators ?? DEFAULT_SEPARATORS;
  const eol = options.eol ?? "";
  const special = [sep.component, sep.data, sep.terminator, sep.release].filter((c) => c !== "");
  const esc = (v: string): string => {
    if (sep.release === "") return v;
    let out = "";
    for (const ch of v) out += special.includes(ch) ? sep.release + ch : ch;
    return out;
  };
  let out = "";
  if (options.una) {
    out += `UNA${sep.component}${sep.data}${sep.decimal}${sep.release || " "}${sep.repetition || " "}${sep.terminator}${eol}`;
  }
  for (const s of segments) {
    out += s.tag;
    for (const el of s.elements) out += sep.data + el.map(esc).join(sep.component);
    out += sep.terminator + eol;
  }
  return out;
}
