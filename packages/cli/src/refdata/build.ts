import type {
  DatasetId,
  ImdgDataset,
  LinerDataset,
  TerminalDataset,
  UnlocodeRow,
} from "@baplie-kit/core/refdata";
import { parseCsv } from "./csv.ts";
import { readFirstSheet } from "./xlsx.ts";
import { readZip } from "./zip.ts";

export interface Built {
  data: unknown;
  /** Publisher's version label, else the newest entry date; `undated` when there is neither. */
  version: string;
  count: number;
}

const utf8 = (b: Uint8Array) => Buffer.from(b).toString("utf8");
const squash = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

/** `5155N 00430E` (degrees and minutes) → decimal degrees, 4 places. */
export function parseCoordinates(s: string): [number, number] | undefined {
  const m = /^(\d{2})(\d{2})([NS]) (\d{3})(\d{2})([EW])$/.exec(s.trim());
  if (!m) return undefined;
  const deg = (d: string, min: string, hemi: string, neg: string) =>
    Math.round((Number(d) + Number(min) / 60) * (hemi === neg ? -1 : 1) * 1e4) / 1e4;
  const [, d1 = "", m1 = "", h1 = "", d2 = "", m2 = "", h2 = ""] = m;
  return [deg(d1, m1, h1, "S"), deg(d2, m2, h2, "W")];
}

/** UN/LOCODE `YYMM` → `yyyy-mm` (two-digit years from 70 on are 19xx). */
const yymm = (s: string) =>
  /^\d{4}$/.test(s)
    ? `${Number(s.slice(0, 2)) >= 70 ? "19" : "20"}${s.slice(0, 2)}-${s.slice(2)}`
    : "";

/** From the UNECE release zip (`release/csv/UNLOCODE CodeListPart*.csv`). */
export function buildUnlocode(zip: Uint8Array): Built {
  const files = readZip(zip);
  const parts = [...files.keys()].filter((n) => /\/csv\/UNLOCODE CodeListPart\d+\.csv$/.test(n));
  if (parts.length === 0)
    throw new Error("UN/LOCODE zip: no release/csv/UNLOCODE CodeListPart*.csv");
  const byCode = new Map<string, UnlocodeRow>();
  let newest = "";
  for (const name of parts.sort()) {
    // Columns: Change, Country, Location, Name, NameWoDiacritics, Subdivision, Function, Status,
    // Date (YYMM), IATA, Coordinates, Remarks. Rows without a Location are country headings.
    for (const r of parseCsv(utf8(files.get(name) as Uint8Array))) {
      const [
        change = "",
        country = "",
        loc = "",
        entryName = "",
        ,
        ,
        fn = "",
        ,
        date = "",
        ,
        coords = "",
      ] = r;
      if (loc === "" || change === "X" || !/^[A-Z]{2}$/.test(country)) continue;
      const code = country + loc;
      if (byCode.has(code) && change !== "#") continue;
      const ll = parseCoordinates(coords);
      byCode.set(code, [code, entryName, country, fn, ...(ll ?? [])] as unknown as UnlocodeRow);
      if (yymm(date) > newest) newest = yymm(date);
    }
  }
  const data = [...byCode.values()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  return { data, version: newest || "undated", count: data.length };
}

function column(header: string[], name: string): number {
  const i = header.findIndex((h) => h.trim().toLowerCase() === name.toLowerCase());
  if (i < 0) throw new Error(`missing column "${name}"`);
  return i;
}

/** From `SMDG Terminal Code List.csv` (smdg-org/Terminal-Code-List). */
export function buildTerminals(csv: string): Built {
  const [header = [], ...rows] = parseCsv(csv);
  const [unl, alt, code, name] = [
    "UNLOCODE",
    "Alternative UNLOCODE",
    "Terminal Code",
    "Terminal Facility Name",
  ].map((c) => column(header, c)) as [number, number, number, number];
  const dates = [column(header, "Last change"), column(header, "Valid from")];
  const data: Record<string, Record<string, string>> = {};
  let newest = "";
  let count = 0;
  for (const r of rows) {
    const t = squash(r[code]);
    if (t === "") continue;
    for (const key of [squash(r[unl]), squash(r[alt])]) {
      if (key === "") continue;
      const group = data[key] ?? {};
      data[key] = group;
      if (!(t in group)) {
        group[t] = squash(r[name]);
        count++;
      }
    }
    for (const d of dates)
      if (/^\d{4}-\d{2}-\d{2}$/.test(r[d] ?? "") && (r[d] as string) > newest)
        newest = r[d] as string;
  }
  const sorted: Record<string, Record<string, string>> = {};
  for (const k of Object.keys(data).sort()) sorted[k] = data[k] as Record<string, string>;
  return { data: sorted satisfies TerminalDataset, version: newest || "undated", count };
}

/** From `SMDG-Liner-codes-list-<version>.xlsx` (columns: Code, Line, ...; version in the header). */
export function buildLiners(xlsx: Uint8Array): Built {
  const rows = readFirstSheet(xlsx);
  const head = rows.findIndex((r) => squash(r[0]).toLowerCase() === "code");
  if (head < 0) throw new Error("liner list: no header row starting with Code");
  const version =
    rows
      .slice(0, head)
      .flat()
      .map(squash)
      .find((c) => /^v\d{8}$/.test(c)) ?? "undated";
  const data: Record<string, string> = {};
  for (const r of rows.slice(head + 1)) {
    const code = squash(r[0]);
    if (/^[A-Z0-9]{3}$/.test(code) && !(code in data)) data[code] = squash(r[1]);
  }
  const sorted: Record<string, string> = {};
  for (const k of Object.keys(data).sort()) sorted[k] = data[k] as string;
  return { data: sorted satisfies LinerDataset, version, count: Object.keys(sorted).length };
}

/** From datahub `core/imo-imdg-codes` `data.csv` (un class, dangerous goods, division, classification). */
export function buildImdg(csv: string): Built {
  const [header = [], ...rows] = parseCsv(csv);
  const [goods, division, desc] = ["dangerous goods", "division", "classification"].map((c) =>
    column(header, c),
  ) as [number, number, number];
  const data: ImdgDataset = rows
    .filter((r) => squash(r[division]) !== "")
    .map((r) => ({
      code: squash(r[division]),
      name: squash(r[goods]),
      description: squash(r[desc]),
    }));
  return { data, version: "undated", count: data.length };
}

export const BUILDERS: Record<DatasetId, (raw: Uint8Array) => Built> = {
  unlocode: buildUnlocode,
  terminals: (b) => buildTerminals(utf8(b)),
  liners: buildLiners,
  imdg: (b) => buildImdg(utf8(b)),
};
