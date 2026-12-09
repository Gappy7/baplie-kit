import { viewerStore } from "../store.js";
import { createLoader, type Loader } from "../worker/client.js";
import { MAX_FILE_BYTES } from "../worker/protocol.js";
import type { Demo } from "./demos.js";

let loader: Loader | undefined;
const getLoader = (): Loader =>
  (loader ??= createLoader(
    () => new Worker(new URL("../worker/worker.ts", import.meta.url), { type: "module" }),
    { onProgress: (stage) => viewerStore.getState().progress(stage) },
  ));

async function run(name: string, bytes: () => Promise<ArrayBuffer>): Promise<void> {
  const s = viewerStore.getState();
  s.startLoad(name);
  let buf: ArrayBuffer;
  try {
    buf = await bytes();
  } catch (e) {
    s.fail("read", `${name} could not be read: ${e instanceof Error ? e.message : String(e)}`);
    return;
  }
  s.finishLoad(await getLoader().load(name, buf));
}

/** A user file: read locally, never sent anywhere. Size checks happen before reading. */
export function loadFile(file: File): Promise<void> {
  const s = viewerStore.getState();
  if (file.size === 0) {
    s.startLoad(file.name);
    s.fail("empty", `${file.name} is empty.`);
    return Promise.resolve();
  }
  if (file.size > MAX_FILE_BYTES) {
    s.startLoad(file.name);
    const mb = (n: number) => String(Math.round(n / 1024 / 1024));
    s.fail(
      "too-large",
      `${file.name} is ${mb(file.size)} MB; the limit is ${mb(MAX_FILE_BYTES)} MB.`,
    );
    return Promise.resolve();
  }
  return run(file.name, () => file.arrayBuffer());
}

/** A bundled demo, fetched from the same origin. */
export function loadDemo(demo: Demo): Promise<void> {
  return run(demo.file, async () => {
    const r = await fetch(demo.url);
    if (!r.ok) throw new Error(`HTTP ${String(r.status)}`);
    return r.arrayBuffer();
  });
}
