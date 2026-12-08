import type { DatasetId } from "@baplie-kit/core/refdata";

export interface RefdataSource {
  /** `id` in `data/sources.yaml` (a test keeps the two in step). */
  source: string;
  url: string;
  /** Raw file name under `data/raw/`. */
  raw: string;
  /** Generated file name. */
  file: string;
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
