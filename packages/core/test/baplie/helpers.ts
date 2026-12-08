import { parseBaplie } from "../../src/index.js";

export const HEAD = [
  "UNH+M1+BAPLIE:D:13B:UN:SMDG31",
  "BGM+658+M1+++38",
  "DTM+137:202612080930:203",
  "TDT+20+V1+1++CMA:LINES:306++++9999993:IMO:11:SHIP",
  "RFF+VON:V1E",
  "LOC+5+DEHAM",
  "DTM+136:202612081000:203",
  "LOC+61+NLRTM",
  "DTM+132:202612100600:203",
  "UNS+D",
];

/** A well-formed occupied cell; `extra` goes between MEA and the ports, `after` after the ports. */
export function cell(
  pos = "0010282:9711:5",
  extra: string[] = [],
  eqd?: string,
  after: string[] = [],
): string[] {
  return [
    `LOC+147+${pos}`,
    eqd ?? "EQD+CN+KITU0000015:6346:5+22G1:6346:5+++5",
    "NAD+CF+CMA:LINES:306",
    "MEA+AAE+AET+KGM:9800",
    ...extra,
    "LOC+9+DEHAM",
    "LOC+11+NLRTM",
    ...after,
    "CNT+8:1",
  ];
}

export const swap = (head: string[], prefix: string, line: string): string[] =>
  head.map((l) => (l.startsWith(prefix) ? line : l));

/** Wraps segments into UNB…UNZ with a correct UNT count. */
export function msg(
  body: string[],
  head: string[] = HEAD,
  unb = "UNB+UNOA:2+S+R+261208:0930+IC1",
): string {
  const lines = [...head, ...body];
  return `${[unb, ...lines, `UNT+${lines.length + 1}+M1`, "UNZ+1+IC1"].join("'")}'`;
}

export const parse = (body: string[], head?: string[], unb?: string) =>
  parseBaplie(msg(body, head, unb));

export const ids = (r: ReturnType<typeof parseBaplie>): string[] =>
  r.diagnostics.map((d) => d.ruleId);
export const variants = (r: ReturnType<typeof parseBaplie>): string[] =>
  r.diagnostics.filter((d) => d.ruleId === "BPL-SYN-009").map((d) => d.migRef ?? "");
