import type { Diagnostic, StowagePlan } from "@baplie-kit/core";
import type { ValidationSummary } from "@baplie-kit/validate";
import type { ViewIndex } from "../lib/view-index.js";

/** Bumped when a message shape changes; the main thread rejects a worker of another version. */
export const PROTOCOL_VERSION = 1;

/** Largest file accepted (bytes). README §23: bounded parsing. */
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

/** The main thread gives up on a worker that has not answered after this long (ms). */
export const WORKER_TIMEOUT_MS = 30_000;

export type LoadStage = "parse" | "validate" | "index";

export type ToWorker = {
  v: typeof PROTOCOL_VERSION;
  type: "load";
  id: number;
  name: string;
  bytes: ArrayBuffer;
};

export type FailureKind = "empty" | "too-large" | "not-baplie" | "worker" | "timeout";

export interface LoadedPayload {
  name: string;
  plan: StowagePlan;
  /** Parse diagnostics followed by validation diagnostics. */
  diagnostics: Diagnostic[];
  summary: ValidationSummary;
  view: ViewIndex;
  timings: Record<LoadStage, number>;
}

export type FromWorker =
  | { v: typeof PROTOCOL_VERSION; type: "progress"; id: number; stage: LoadStage }
  | ({ v: typeof PROTOCOL_VERSION; type: "loaded"; id: number } & LoadedPayload)
  | { v: typeof PROTOCOL_VERSION; type: "failed"; id: number; kind: FailureKind; message: string };
