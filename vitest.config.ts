import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { conditions: ["@baplie-kit/source"] },
  test: {
    server: { deps: { inline: [/@baplie-kit\//] } },
    projects: [
      { extends: true, test: { name: "packages", include: ["packages/*/test/**/*.test.ts"] } },
      { extends: true, test: { name: "tools", include: ["tools/*/test/**/*.test.ts"] } },
    ],
  },
});
