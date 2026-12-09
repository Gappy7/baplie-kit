import type { Severity } from "@baplie-kit/core";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { buildPalette, type ColorMode, type Palette } from "./lib/colors.js";
import { pairOf } from "./lib/view-index.js";
import type { LoadOutcome } from "./worker/client.js";
import type { FailureKind, LoadedPayload, LoadStage } from "./worker/protocol.js";

const SEVERITIES: Severity[] = ["error", "warning", "info"];

export type Tab = "bay" | "3d" | "table";
export type ErrorKind = FailureKind | "read";

export interface Selection {
  /** Unit index in `view.units`. */
  unit?: number;
  /** Diagnostic index (set when the selection came from the diagnostics panel). */
  diag?: number;
}

export interface TableFilter {
  text: string;
  reefer: boolean;
  dg: boolean;
  oog: boolean;
  diagnostics: boolean;
}

export interface View3DToggles {
  hideDeck: boolean;
  hideHold: boolean;
  onlyDiagnostics: boolean;
  /** Draw every unit but the selected one semi-transparent. */
  ghostOthers: boolean;
  /** See through the hull and the hatch covers (automatic for hold selections). */
  xray: boolean;
}

export interface ViewerState {
  status: "idle" | "loading" | "ready" | "error";
  fileName?: string | undefined;
  stage?: LoadStage | undefined;
  error?: { kind: ErrorKind; message: string } | undefined;
  data?: (LoadedPayload & { palette: Palette }) | undefined;
  tab: Tab;
  /** Index into `data.view.bays`. */
  bay: number;
  colorMode: ColorMode;
  selection: Selection;
  severities: Record<Severity, boolean>;
  table: TableFilter;
  view3d: View3DToggles;
  /** Bumped by a diagnostic click: the 3D camera flies to the selected unit when it changes. */
  focus: number;
  /** Share of the right column given to diagnostics (the rest is the inspector); kept in memory. */
  sideSplit: number;
}

export interface ViewerActions {
  startLoad(name: string): void;
  progress(stage: LoadStage): void;
  finishLoad(outcome: LoadOutcome): void;
  fail(kind: ErrorKind, message: string): void;
  reset(): void;
  setTab(tab: Tab): void;
  setBay(index: number): void;
  moveBay(delta: number): void;
  setColorMode(mode: ColorMode): void;
  selectUnit(unit: number | undefined): void;
  selectDiagnostic(diag: number): void;
  /** Show only this severity; choosing the one already shown alone shows all again. */
  filterSeverity(s: Severity): void;
  setTable(patch: Partial<TableFilter>): void;
  setView3d(patch: Partial<View3DToggles>): void;
  setSideSplit(fraction: number): void;
}

export type Store = ViewerState & ViewerActions;

const initial = (): ViewerState => ({
  status: "idle",
  tab: "bay",
  bay: 0,
  colorMode: "pod",
  selection: {},
  severities: { error: true, warning: true, info: true },
  table: { text: "", reefer: false, dg: false, oog: false, diagnostics: false },
  view3d: {
    hideDeck: false,
    hideHold: false,
    onlyDiagnostics: false,
    ghostOthers: true,
    xray: false,
  },
  focus: 0,
  sideSplit: 0.45,
});

/** Bay index that shows a unit (its even bay), or the current one. */
function bayOfUnit(s: ViewerState, unit: number): number {
  const u = s.data?.view.units[unit];
  if (!s.data || u?.bay === undefined) return s.bay;
  const k = pairOf(u.bay);
  const i = s.data.view.bays.findIndex((b) => b.bay === k);
  return i < 0 ? s.bay : i;
}

/** First bay with an error, else the first with a warning, else the first bay. */
function firstBay(data: LoadedPayload): number {
  const { bays } = data.view;
  const e = bays.findIndex((b) => b.worst === "error");
  if (e >= 0) return e;
  const w = bays.findIndex((b) => b.worst === "warning");
  return Math.max(w, 0);
}

export function createViewerStore() {
  return createStore<Store>()((set, get) => ({
    ...initial(),
    startLoad: (name) =>
      set({
        ...initial(),
        colorMode: get().colorMode,
        sideSplit: get().sideSplit,
        status: "loading",
        fileName: name,
      }),
    progress: (stage) => set({ stage }),
    finishLoad: (o) => {
      if (o.ok) {
        const data = { ...o.payload, palette: buildPalette(o.payload.view.units) };
        set({
          status: "ready",
          data,
          bay: firstBay(o.payload),
          stage: undefined,
          error: undefined,
        });
      } else if (o.kind !== "superseded") get().fail(o.kind, o.message);
    },
    fail: (kind, message) =>
      set({ status: "error", error: { kind, message }, data: undefined, stage: undefined }),
    reset: () => set({ ...initial(), colorMode: get().colorMode, sideSplit: get().sideSplit }),
    setSideSplit: (fraction) => set({ sideSplit: Math.min(0.85, Math.max(0.15, fraction)) }),
    setTab: (tab) => set({ tab }),
    setBay: (index) => {
      const n = get().data?.view.bays.length ?? 0;
      if (n > 0) set({ bay: Math.max(0, Math.min(n - 1, index)) });
    },
    moveBay: (delta) => get().setBay(get().bay + delta),
    setColorMode: (colorMode) => set({ colorMode }),
    selectUnit: (unit) => {
      const s = get();
      if (unit === undefined) set({ selection: {} });
      else set({ selection: { unit }, bay: bayOfUnit(s, unit) });
    },
    selectDiagnostic: (diag) => {
      const s = get();
      const unit = s.data?.view.diagUnit[diag] ?? -1;
      if (unit < 0) set({ selection: { diag } });
      else set({ selection: { unit, diag }, bay: bayOfUnit(s, unit), focus: s.focus + 1 });
    },
    filterSeverity: (sev) =>
      set((s) => {
        const solo = SEVERITIES.every((k) => s.severities[k] === (k === sev));
        return {
          severities: {
            error: solo || sev === "error",
            warning: solo || sev === "warning",
            info: solo || sev === "info",
          },
        };
      }),
    setTable: (patch) => set((s) => ({ table: { ...s.table, ...patch } })),
    setView3d: (patch) => set((s) => ({ view3d: { ...s.view3d, ...patch } })),
  }));
}

export type ViewerStore = ReturnType<typeof createViewerStore>;

export const viewerStore = createViewerStore();

export function useViewer<T>(selector: (s: Store) => T): T {
  return useStore(viewerStore, selector);
}
