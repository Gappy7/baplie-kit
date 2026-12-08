import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = (pkg: string) =>
  fileURLToPath(new URL(`./packages/${pkg}/src/index.ts`, import.meta.url));

export default defineConfig({
  // Resolve workspace packages to source so tests need no prior build.
  resolve: {
    // Most specific first: a string key also matches as a prefix.
    alias: [
      {
        find: "@baplie-kit/core/refdata",
        replacement: fileURLToPath(
          new URL("./packages/core/src/refdata/index.ts", import.meta.url),
        ),
      },
      { find: "@baplie-kit/core", replacement: src("core") },
      { find: "@baplie-kit/validate", replacement: src("validate") },
    ],
  },
  test: {
    projects: [
      { extends: true, test: { name: "packages", include: ["packages/*/test/**/*.test.ts"] } },
      { extends: true, test: { name: "tools", include: ["tools/*/test/**/*.test.ts"] } },
    ],
  },
});
