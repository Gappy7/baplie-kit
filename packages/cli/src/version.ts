import { createRequire } from "node:module";

// `../package.json` is the package root from both `src/` and `dist/`.
export const VERSION: string = (
  createRequire(import.meta.url)("../package.json") as { version: string }
).version;
