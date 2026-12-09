import { defineConfig, devices } from "@playwright/test";

const port = 4173;
// VITE_BASE (e.g. /baplie-kit/) builds and serves the app as deployed on GitHub Pages.
const base = process.env.VITE_BASE ?? "/";

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  reporter: process.env.CI ? [["github"], ["list"]] : "line",
  use: {
    // Trailing slash: tests open `./`, which resolves under the base path.
    baseURL: `http://localhost:${String(port)}${base}`,
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 900 },
    // The 3D view needs WebGL: software GL (SwiftShader) where there is no GPU, e.g. in CI.
    launchOptions: {
      args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    },
  },
  // The production build, as deployed (CSP included).
  webServer: {
    command: `pnpm build && pnpm exec vite preview --port ${String(port)} --strictPort`,
    url: `http://localhost:${String(port)}${base}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
