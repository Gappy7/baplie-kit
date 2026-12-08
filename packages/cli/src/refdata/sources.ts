import type { DatasetId } from "@baplie-kit/core/refdata";

export interface RefdataSource {
  /** `id` in `data/sources.yaml` (a test keeps the two in step). */
  source: string;
  url: string;
  /** Raw file name under `data/raw/`. */
  raw: string;
  /** Generated file name. */
  file: string;
  /** The file name changes with each release: the link is found on the publisher's page. */
  resolve?: { page: string; pattern: string };
  /** False: the license gives no redistribution right, so the dataset is never committed. */
  redistribute: boolean;
}

export const REFDATA_SOURCES: Record<DatasetId, RefdataSource> = {
  unlocode: {
    source: "unlocode",
    url: "https://unlocode.unece.org/downloads/unlocode-latest.zip",
    raw: "unlocode-latest.zip",
    file: "unlocode.json",
    redistribute: false,
  },
  terminals: {
    source: "smdg-terminal-code-list",
    url: "https://raw.githubusercontent.com/smdg-org/Terminal-Code-List/master/SMDG%20Terminal%20Code%20List.csv",
    raw: "smdg-terminal-code-list.csv",
    file: "terminals.json",
    redistribute: false,
  },
  liners: {
    source: "smdg-liner-code-list",
    url: "https://smdg.org/wp-content/uploads/Codelists/lines/SMDG-Liner-codes-list-20261028.xlsx",
    resolve: {
      page: "https://smdg.org/documents/smdg-code-lists/smdg-liner-code-list/",
      pattern: 'href="([^"]*SMDG-Liner-codes-list-\\d+\\.xlsx)"',
    },
    raw: "smdg-liner-code-list.xlsx",
    file: "liners.json",
    redistribute: false,
  },
  imdg: {
    source: "imdg-classes",
    url: "https://datahub.io/core/imo-imdg-codes/_r/-/data/data.csv",
    raw: "imdg-classes.csv",
    file: "imdg-classes.json",
    redistribute: true,
  },
};

/** The download URL: `url`, or the link found on the publisher's page for versioned file names. */
export async function resolveDownload(src: RefdataSource, get: typeof fetch): Promise<string> {
  if (!src.resolve) return src.url;
  const res = await get(src.resolve.page);
  if (!res.ok) throw new Error(`HTTP ${res.status} ${src.resolve.page}`);
  const link = new RegExp(src.resolve.pattern).exec(await res.text())?.[1];
  if (link === undefined) throw new Error(`no download link on ${src.resolve.page}`);
  return new URL(link, src.resolve.page).href;
}
