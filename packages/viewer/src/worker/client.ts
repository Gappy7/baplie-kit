import {
  type FailureKind,
  type FromWorker,
  type LoadedPayload,
  type LoadStage,
  PROTOCOL_VERSION,
  type ToWorker,
  WORKER_TIMEOUT_MS,
} from "./protocol.js";

/** The subset of `Worker` the loader uses, so tests can pass a fake. */
export interface WorkerLike {
  postMessage(msg: ToWorker, transfer: Transferable[]): void;
  onmessage: ((e: MessageEvent<FromWorker>) => void) | null;
  onerror: ((e: ErrorEvent) => void) | null;
  terminate(): void;
}

export type LoadOutcome =
  | { ok: true; payload: LoadedPayload }
  | { ok: false; kind: FailureKind; message: string }
  /** A newer load started before this one finished. */
  | { ok: false; kind: "superseded"; message: string };

export interface LoaderOptions {
  timeoutMs?: number;
  onProgress?: (stage: LoadStage) => void;
}

/**
 * Main-thread side of the worker protocol: one load at a time, a newer load supersedes an older
 * one (its answer is dropped), and a worker that crashes or stalls is replaced.
 */
export function createLoader(factory: () => WorkerLike, opts: LoaderOptions = {}) {
  const timeoutMs = opts.timeoutMs ?? WORKER_TIMEOUT_MS;
  let worker: WorkerLike | undefined;
  let nextId = 1;
  let pending:
    | { id: number; settle: (o: LoadOutcome) => void; timer: ReturnType<typeof setTimeout> }
    | undefined;

  const settle = (o: LoadOutcome) => {
    if (!pending) return;
    clearTimeout(pending.timer);
    const p = pending;
    pending = undefined;
    p.settle(o);
  };
  const restart = () => {
    worker?.terminate();
    worker = undefined;
  };
  const ensure = (): WorkerLike => {
    if (worker) return worker;
    const w = factory();
    w.onmessage = (e) => {
      const m = e.data;
      if (!pending || m.id !== pending.id) return; // stale answer of a superseded load
      if (m.v !== PROTOCOL_VERSION) {
        settle({
          ok: false,
          kind: "worker",
          message: "The viewer worker is out of date. Reload the page.",
        });
        return;
      }
      if (m.type === "progress") opts.onProgress?.(m.stage);
      else if (m.type === "failed") settle({ ok: false, kind: m.kind, message: m.message });
      else {
        const { v: _v, type: _t, id: _i, ...payload } = m;
        settle({ ok: true, payload });
      }
    };
    w.onerror = (e) => {
      restart();
      settle({
        ok: false,
        kind: "worker",
        message: `The viewer worker stopped: ${e.message || "unknown error"}.`,
      });
    };
    worker = w;
    return w;
  };

  return {
    load(name: string, bytes: ArrayBuffer): Promise<LoadOutcome> {
      settle({ ok: false, kind: "superseded", message: "Replaced by a newer file." });
      const id = nextId++;
      return new Promise<LoadOutcome>((resolve) => {
        const timer = setTimeout(() => {
          restart();
          settle({
            ok: false,
            kind: "timeout",
            message: `Processing took longer than ${String(timeoutMs / 1000)} s and was stopped.`,
          });
        }, timeoutMs);
        pending = { id, settle: resolve, timer };
        ensure().postMessage({ v: PROTOCOL_VERSION, type: "load", id, name, bytes }, [bytes]);
      });
    },
    dispose() {
      settle({ ok: false, kind: "superseded", message: "Viewer closed." });
      restart();
    },
  };
}

export type Loader = ReturnType<typeof createLoader>;
