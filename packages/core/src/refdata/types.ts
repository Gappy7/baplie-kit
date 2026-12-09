/**
 * Shapes of the generated reference datasets (design §17.2, §17.4). The build scripts write them,
 * `createRefData` reads them. Compact on purpose: they are shipped to browsers.
 */

/** One UN/LOCODE entry: `[code, name, country, functions, latitude?, longitude?]`. */
export type UnlocodeRow = readonly [
  code: string,
  name: string,
  country: string,
  /** 8-character function field, e.g. `1-3-----`; `1` in the first position = sea port. */
  functions: string,
  /** Decimal degrees; omitted when the entry has no coordinates. */
  latitude?: number,
  longitude?: number,
];
export type UnlocodeDataset = readonly UnlocodeRow[];

/** SMDG Terminal Code List: UN/LOCODE → terminal code → facility name. */
export type TerminalDataset = Readonly<Record<string, Readonly<Record<string, string>>>>;

/** SMDG Liner Code List: liner code → company name. */
export type LinerDataset = Readonly<Record<string, string>>;

/** IMDG class or division, e.g. `{ code: "2.1", name: "Gases", description: "Flammable gas" }`. */
export interface ImdgClassRow {
  code: string;
  name: string;
  description: string;
}
export type ImdgDataset = readonly ImdgClassRow[];

export interface RefDatasets {
  unlocode?: UnlocodeDataset;
  terminals?: TerminalDataset;
  liners?: LinerDataset;
  imdg?: ImdgDataset;
}

export const DATASET_IDS = ["unlocode", "terminals", "liners", "imdg"] as const;
export type DatasetId = (typeof DATASET_IDS)[number];

/** One entry of `manifest.json`. */
export interface ManifestEntry {
  /** Publisher's version label, or the newest entry date when the file carries none. */
  version: string;
  count: number;
  /** `yyyy-mm-dd`, when the data was downloaded. */
  retrievedAt: string;
  sha256: string;
  /** `id` of the entry in `data/sources.yaml`. */
  source: string;
  /** True when the dataset is committed and embedded in `@baplie-kit/core/refdata`. */
  embedded: boolean;
  /** File name next to the manifest (embedded) or in the user cache. */
  file: string;
}
export interface Manifest {
  schema: 1;
  datasets: Partial<Record<DatasetId, ManifestEntry>>;
}
