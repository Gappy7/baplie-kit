import type { ComponentType } from "react";

/** The 3D view lives in its own chunk, so the 2D app does not pay for three.js (ADR 0005 §8). */
let pending: Promise<ComponentType> | undefined;
export function load3d(): Promise<ComponentType> {
  pending ??= import("../components/View3D.js").then((m) => m.default);
  pending.catch(() => {
    pending = undefined;
  });
  return pending;
}

let gl: boolean | undefined;
/** WebGL available at all (a throw-away canvas; cached). */
export function webglAvailable(): boolean {
  if (gl !== undefined) return gl;
  try {
    const c = document.createElement("canvas");
    gl = Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    gl = false;
  }
  return gl;
}
