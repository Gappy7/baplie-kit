import react from "@vitejs/plugin-react";
import { defaultClientConditions, defineConfig, type Plugin } from "vite";

const conditions = ["@baplie-kit/source", ...defaultClientConditions];

/** README §23: the built viewer may only talk to its own origin (dev keeps Vite's inline preamble). */
const csp: Plugin = {
  name: "csp",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "meta",
      attrs: {
        "http-equiv": "Content-Security-Policy",
        content:
          "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; worker-src 'self'",
      },
      injectTo: "head-prepend",
    },
  ],
};

/** GitHub Pages serves under /baplie-kit/; every other build (and dev) is relative. */
const base = process.env.VITE_BASE ?? "./";

export default defineConfig({
  base,
  plugins: [react(), csp],
  // Workspace packages are compiled from source, so the viewer needs no prior build.
  resolve: { conditions },
  worker: { format: "es" },
  // Demo plans live in fixtures/demo at the repo root.
  server: { fs: { allow: ["../.."] } },
  // The 3D chunk (three.js) is ~1 MB by nature; it is lazy, so the entry bundle stays small.
  build: { target: "es2022", chunkSizeWarningLimit: 1100 },
});
