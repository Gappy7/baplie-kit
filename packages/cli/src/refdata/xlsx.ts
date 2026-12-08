import { readZip } from "./zip.ts";

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const unescapeXml = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) =>
    e[0] === "#"
      ? String.fromCodePoint(
          e[1] === "x" || e[1] === "X" ? Number.parseInt(e.slice(2), 16) : Number(e.slice(1)),
        )
      : (entities[e] ?? m),
  );

const colIndex = (letters: string) =>
  [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

/**
 * The cell texts of the first worksheet of an .xlsx, as rows of strings (column A = index 0).
 * Numbers come back as their stored text; formulas, styles and dates are not interpreted.
 */
export function readFirstSheet(bytes: Uint8Array): string[][] {
  const files = readZip(bytes);
  const text = (name: string) => {
    const f = files.get(name);
    return f === undefined ? undefined : Buffer.from(f).toString("utf8");
  };
  const sheet = text("xl/worksheets/sheet1.xml");
  if (sheet === undefined) throw new Error("not an .xlsx workbook (xl/worksheets/sheet1.xml)");
  const shared = [...(text("xl/sharedStrings.xml") ?? "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map(
    (m) =>
      unescapeXml(
        [...(m[1] as string).matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join(""),
      ),
  );
  const rows: string[][] = [];
  for (const r of sheet.matchAll(/<row [^>]*?r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
    const row: string[] = [];
    for (const c of (r[2] as string).matchAll(
      /<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,
    )) {
      const attrs = c[2] as string;
      const inner = c[3] ?? "";
      let value: string | undefined;
      if (attrs.includes('t="s"')) {
        const v = /<v>(\d+)<\/v>/.exec(inner);
        value = v ? shared[Number(v[1])] : undefined;
      } else if (attrs.includes('t="inlineStr"')) {
        value = unescapeXml([...inner.matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join(""));
      } else {
        const v = /<v>([^<]*)<\/v>/.exec(inner);
        value = v ? unescapeXml(v[1] as string) : undefined;
      }
      if (value !== undefined) row[colIndex(c[1] as string)] = value;
    }
    rows[Number(r[1]) - 1] = Array.from(row, (v) => v ?? "");
  }
  return Array.from(rows, (r) => r ?? []);
}
