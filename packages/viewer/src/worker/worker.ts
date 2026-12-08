/// <reference lib="webworker" />
import { handleMessage } from "./handler.js";
import type { ToWorker } from "./protocol.js";

const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = (e: MessageEvent<ToWorker>) => handleMessage(e.data, (m) => scope.postMessage(m));
