import type { Charset, SyntaxDiagnostic } from "./types.js";

export interface Decoded {
  text: string;
  charset: Charset;
  diagnostics: SyntaxDiagnostic[];
}

// TextDecoder is a global in Node and browsers; the ES2022 lib does not declare it.
declare const TextDecoder: new (
  label: string,
  options?: { fatal?: boolean },
) => { decode(input: Uint8Array): string };

const diag = (severity: "error" | "warning", message: string): SyntaxDiagnostic => ({
  ruleId: "BPL-SYN-001",
  severity,
  message,
});

function latin1(bytes: Uint8Array, start: number, end: number): string {
  let out = "";
  const CHUNK = 8192;
  for (let i = start; i < end; i += CHUNK) {
    out += String.fromCharCode.apply(
      null,
      bytes.subarray(i, Math.min(end, i + CHUNK)) as unknown as number[],
    );
  }
  return out;
}

/** Syntax identifier of the first UNB in the head of the text, if any. */
export function syntaxIdentifier(head: string): string | undefined {
  let i = 0;
  if (head.charCodeAt(0) === 0xfeff) i++;
  while (i < head.length && head.charCodeAt(i) <= 32) i++;
  let data = "+";
  if (head.startsWith("UNA", i) && head.length >= i + 9) {
    data = head.charAt(i + 4);
    i += 9;
  }
  while (i < head.length && head.charCodeAt(i) <= 32) i++;
  if (!head.startsWith("UNB", i) || head.charAt(i + 3) !== data) return undefined;
  const m = /^[A-Za-z]{4}/.exec(head.slice(i + 4, i + 8));
  return m ? m[0].toUpperCase() : undefined;
}

export function charsetFor(id: string | undefined): Charset | undefined {
  switch (id) {
    case "UNOA":
    case "UNOB":
    case "UNOC":
      return "latin1";
    case "UNOY":
      return "utf-8";
    default:
      return undefined;
  }
}

/** Declared charset for a string input, plus a check that no character is outside it. */
export function checkString(text: string): { charset: Charset; diagnostics: SyntaxDiagnostic[] } {
  const id = syntaxIdentifier(text.slice(0, 1024));
  const charset = charsetFor(id) ?? "latin1";
  const diagnostics: SyntaxDiagnostic[] = [];
  if (charset === "latin1" && id !== undefined && /[Ā-￿]/.test(text)) {
    diagnostics.push(diag("error", `Characters outside ISO 8859-1 for declared charset ${id}`));
  }
  return { charset, diagnostics };
}

export function decode(bytes: Uint8Array): Decoded {
  const diagnostics: SyntaxDiagnostic[] = [];
  let start = 0;
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) start = 3;
  else if ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff)) {
    diagnostics.push(
      diag("error", "UTF-16 byte order mark: UTF-16 is not supported, read as latin1"),
    );
  }
  const head = latin1(bytes, start, Math.min(bytes.length, start + 1024));
  const id = syntaxIdentifier(head);
  let charset = charsetFor(id);
  if (charset === undefined) {
    charset = "latin1";
    diagnostics.push(
      diag(
        "warning",
        id === undefined
          ? "No UNB syntax identifier found, assuming latin1"
          : `Unsupported syntax identifier ${id}, assuming latin1`,
      ),
    );
  }
  if (charset === "utf-8") {
    const view = start === 0 ? bytes : bytes.subarray(start);
    try {
      return { text: new TextDecoder("utf-8", { fatal: true }).decode(view), charset, diagnostics };
    } catch {
      diagnostics.push(diag("error", "Invalid UTF-8 sequence for declared charset UNOY"));
      return { text: new TextDecoder("utf-8").decode(view), charset, diagnostics };
    }
  }
  return { text: latin1(bytes, start, bytes.length), charset, diagnostics };
}
