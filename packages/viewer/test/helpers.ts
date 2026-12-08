/// <reference types="node" />
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const demo = (file: string): Uint8Array =>
  readFileSync(fileURLToPath(new URL(`../../../fixtures/demo/${file}`, import.meta.url)));

/** A fresh ArrayBuffer holding the bytes (the protocol transfers buffers). */
export const buffer = (bytes: Uint8Array): ArrayBuffer => bytes.slice().buffer as ArrayBuffer;
