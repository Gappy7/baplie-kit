import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = (pkg: string) =>
  fileURLToPath(new URL(`./packages/${pkg}/src/index.ts`, import.meta.url));

export default defineConfig({
  // Resolve workspace packages to source so tests need no prior build.
  resolve: {
    alias: {
      "@baplie-kit/core": src("core"),
      "@baplie-kit/validate": src("validate"),
    },
  },
  test: {
    projects: [
      { extends: true, test: { name: "packages", include: ["packages/*/test/**/*.test.ts"] } },
      { extends: true, test: { name: "tools", include: ["tools/*/test/**/*.test.ts"] } },
    ],
  },
});
