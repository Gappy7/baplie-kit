import { describe, expect, it, vi } from "vitest";
import { createLoader, type WorkerLike } from "../src/worker/client.js";
import { handleMessage, looksLikeBaplie } from "../src/worker/handler.js";
import {
  type FromWorker,
  MAX_FILE_BYTES,
  PROTOCOL_VERSION,
  type ToWorker,
} from "../src/worker/protocol.js";
import { buffer, demo } from "./helpers.js";

const load = (name: string, bytes: ArrayBuffer, id = 1): ToWorker => ({
  v: PROTOCOL_VERSION,
  type: "load",
  id,
  name,
  bytes,
});

function run(msg: ToWorker): FromWorker[] {
  const out: FromWorker[] = [];
  handleMessage(
    msg,
    (m) => out.push(m),
    () => 0,
  );
  return out;
}

describe("worker handler", () => {
  it("parses, validates and indexes the issues demo, with progress per stage", () => {
    const out = run(load("issues.edi", buffer(demo("feeder-1000teu-issues.edi")), 7));
    expect(
      out.filter((m) => m.type === "progress").map((m) => m.type === "progress" && m.stage),
    ).toEqual(["parse", "validate", "index"]);
    const last = out.at(-1);
    expect(last?.type).toBe("loaded");
    if (last?.type !== "loaded") return;
    expect(last.id).toBe(7);
    expect(last.view.counts.units).toBe(589);
    expect(last.diagnostics.filter((d) => d.severity === "error")).toHaveLength(6);
    // Every cell-level diagnostic is linked to a unit.
    last.diagnostics.forEach((d, i) => {
      if (d.location?.position) expect(last.view.diagUnit[i]).toBeGreaterThanOrEqual(0);
    });
  });

  it("rejects an empty file", () => {
    expect(run(load("a.edi", new ArrayBuffer(0)))).toEqual([
      { v: PROTOCOL_VERSION, type: "failed", id: 1, kind: "empty", message: "a.edi is empty." },
    ]);
  });

  it("rejects an oversized file before parsing", () => {
    const [m] = run(load("big.edi", new ArrayBuffer(MAX_FILE_BYTES + 1)));
    expect(m).toMatchObject({ type: "failed", kind: "too-large" });
  });

  it("rejects a file that is not a BAPLIE", () => {
    const text = "UNA:+.? 'UNB+UNOA:2+A+B+250101:1200+1'UNH+1+MOVINS:D:95B:UN'UNT+2+1'UNZ+1+1'";
    const [m] = run(load("movins.edi", buffer(new TextEncoder().encode(text))));
    expect(m).toMatchObject({ type: "failed", kind: "not-baplie" });
    expect(looksLikeBaplie(new TextEncoder().encode("%PDF-1.7"))).toBe(false);
  });

  it("answers an unknown protocol version with a failure", () => {
    const [m] = run({ ...load("a.edi", new ArrayBuffer(1)), v: 99 as typeof PROTOCOL_VERSION });
    expect(m).toMatchObject({ type: "failed", kind: "worker" });
  });
});

/** In-memory worker: `reply` lets a test answer as the worker would. */
function fakeWorker() {
  const sent: ToWorker[] = [];
  const w: WorkerLike & { sent: ToWorker[]; reply(m: FromWorker): void; terminated: number } = {
    sent,
    terminated: 0,
    onmessage: null,
    onerror: null,
    postMessage: (m) => sent.push(m),
    terminate() {
      this.terminated++;
    },
    reply(m) {
      this.onmessage?.({ data: m } as MessageEvent<FromWorker>);
    },
  };
  return w;
}

describe("worker client", () => {
  it("resolves with the worker's answer and reports progress", async () => {
    const w = fakeWorker();
    const stages: string[] = [];
    const loader = createLoader(() => w, { onProgress: (s) => stages.push(s) });
    const p = loader.load("a.edi", new ArrayBuffer(4));
    const id = w.sent[0]?.id as number;
    w.reply({ v: PROTOCOL_VERSION, type: "progress", id, stage: "parse" });
    w.reply({ v: PROTOCOL_VERSION, type: "failed", id, kind: "not-baplie", message: "no" });
    expect(await p).toEqual({ ok: false, kind: "not-baplie", message: "no" });
    expect(stages).toEqual(["parse"]);
  });

  it("drops the answer of a superseded load", async () => {
    const w = fakeWorker();
    const loader = createLoader(() => w);
    const first = loader.load("a.edi", new ArrayBuffer(1));
    const second = loader.load("b.edi", new ArrayBuffer(1));
    expect(await first).toMatchObject({ ok: false, kind: "superseded" });
    const [a, b] = w.sent;
    w.reply({
      v: PROTOCOL_VERSION,
      type: "failed",
      id: a?.id as number,
      kind: "empty",
      message: "stale",
    });
    w.reply({
      v: PROTOCOL_VERSION,
      type: "failed",
      id: b?.id as number,
      kind: "empty",
      message: "fresh",
    });
    expect(await second).toMatchObject({ message: "fresh" });
  });

  it("times out, terminates the worker and starts a new one next time", async () => {
    vi.useFakeTimers();
    try {
      const workers: ReturnType<typeof fakeWorker>[] = [];
      const loader = createLoader(
        () => {
          const w = fakeWorker();
          workers.push(w);
          return w;
        },
        { timeoutMs: 1000 },
      );
      const p = loader.load("slow.edi", new ArrayBuffer(1));
      vi.advanceTimersByTime(1001);
      expect(await p).toMatchObject({ ok: false, kind: "timeout" });
      expect(workers[0]?.terminated).toBe(1);
      void loader.load("next.edi", new ArrayBuffer(1));
      expect(workers).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("turns a worker crash into a failure", async () => {
    const w = fakeWorker();
    const loader = createLoader(() => w);
    const p = loader.load("a.edi", new ArrayBuffer(1));
    w.onerror?.({ message: "boom" } as ErrorEvent);
    expect(await p).toMatchObject({ ok: false, kind: "worker" });
    expect(w.terminated).toBe(1);
  });
});
