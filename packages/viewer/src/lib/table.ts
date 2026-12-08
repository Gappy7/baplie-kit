import type { Severity } from "@baplie-kit/core";
import type { TableFilter } from "../store.js";
import type { UnitRow } from "./view-index.js";

export type SortKey =
  | "position"
  | "id"
  | "sizeType"
  | "pol"
  | "pod"
  | "operator"
  | "weightKg"
  | "worst";
export interface Sort {
  key: SortKey;
  dir: 1 | -1;
}

const SEV_RANK: Record<Severity, number> = { error: 3, warning: 2, info: 1 };

const value = (u: UnitRow, k: SortKey): string | number =>
  k === "worst"
    ? u.worst
      ? SEV_RANK[u.worst]
      : 0
    : k === "weightKg"
      ? (u.weightKg ?? -1)
      : (u[k] ?? "");

/** Filtered and sorted unit indexes for the table (pure). */
export function tableRows(units: readonly UnitRow[], f: TableFilter, sort: Sort): number[] {
  const q = f.text.trim().toUpperCase();
  const rows = units.filter(
    (u) =>
      (!f.reefer || u.reefer) &&
      (!f.dg || u.dg) &&
      (!f.oog || u.oog) &&
      (!f.diagnostics || u.diags.length > 0) &&
      (q === "" ||
        [u.position, u.id, u.pol, u.pod, u.operator, u.sizeType].some((v) =>
          v?.toUpperCase().includes(q),
        )),
  );
  rows.sort((a, b) => {
    const x = value(a, sort.key);
    const y = value(b, sort.key);
    return (x < y ? -1 : x > y ? 1 : a.i - b.i) * sort.dir;
  });
  return rows.map((u) => u.i);
}
