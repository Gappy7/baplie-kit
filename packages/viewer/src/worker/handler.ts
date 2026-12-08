import { parseBaplie } from "@baplie-kit/core";
import { createRefData, embeddedDatasets } from "@baplie-kit/core/refdata";
import { validate } from "@baplie-kit/validate";
import { buildViewIndex } from "../lib/view-index.js";
import {
  type FromWorker,
  type LoadStage,
  MAX_FILE_BYTES,
  PROTOCOL_VERSION,
  type ToWorker,
} from "./protocol.js";

/** Only redistributable data (IMDG classes): no network, no user cache in a browser. */
const refdata = createRefData(embeddedDatasets);

const v = PROTOCOL_VERSION;

/** A BAPLIE has a `UNH` whose message type is `BAPLIE` near the start (any separators). */
export function looksLikeBaplie(bytes: Uint8Array): boolean {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 8192));
  return /UNH.{1,40}BAPLIE/s.test(head);
}

/**
 * Handles one message. Pure apart from the clock: the worker entry and the unit tests both call
 * it. `emit` receives progress and the final answer.
 */
export function handleMessage(
  msg: ToWorker,
  emit: (m: FromWorker) => void,
  now: () => number = () => performance.now(),
): void {
  const { id } = msg;
  const fail = (kind: Extract<FromWorker, { type: "failed" }>["kind"], message: string) =>
    emit({ v, type: "failed", id, kind, message });
  try {
    if (msg.v !== PROTOCOL_VERSION || msg.type !== "load") {
      fail("worker", `Unsupported message (protocol ${String(msg.v)}).`);
      return;
    }
    const bytes = new Uint8Array(msg.bytes);
    if (bytes.byteLength === 0) {
      fail("empty", `${msg.name} is empty.`);
      return;
    }
    if (bytes.byteLength > MAX_FILE_BYTES) {
      fail(
        "too-large",
        `${msg.name} is ${mb(bytes.byteLength)} MB; the limit is ${mb(MAX_FILE_BYTES)} MB.`,
      );
      return;
    }
    if (!looksLikeBaplie(bytes)) {
      fail(
        "not-baplie",
        `${msg.name} is not a BAPLIE message: no UNH segment with message type BAPLIE near the start.`,
      );
      return;
    }
    const timings: Record<LoadStage, number> = { parse: 0, validate: 0, index: 0 };
    const stage = <T>(s: LoadStage, f: () => T): T => {
      emit({ v, type: "progress", id, stage: s });
      const t0 = now();
      const out = f();
      timings[s] = Math.round(now() - t0);
      return out;
    };
    const parsed = stage("parse", () => parseBaplie(bytes, { keepRaw: true }));
    const checked = stage("validate", () => validate(parsed.plan, { refdata }));
    const diagnostics = [...parsed.diagnostics, ...checked.diagnostics];
    const view = stage("index", () => buildViewIndex(parsed.plan, diagnostics));
    emit({
      v,
      type: "loaded",
      id,
      name: msg.name,
      plan: parsed.plan,
      diagnostics,
      summary: checked.summary,
      view,
      timings,
    });
  } catch (e) {
    fail(
      "worker",
      `The file could not be processed: ${e instanceof Error ? e.message : String(e)}`,
    );
  }
}

const mb = (n: number) => String(Math.round((n / 1024 / 1024) * 10) / 10);
