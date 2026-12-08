import { defineConfig } from "tsdown";

// Bundles the workspace sources (condition `@baplie-kit/source`) so `pnpm synth` needs no prior build.
export default defineConfig({
  entry: {
    cli: "src/cli.ts",
    "bench-cli": "src/bench-cli.ts",
    "showcase-cli": "src/showcase-cli.ts",
    "demo-issues-cli": "src/demo-issues-cli.ts",
  },
  format: ["esm"],
  platform: "node",
  clean: true,
  dts: false,
  fixedExtension: false,
  noExternal: [/^@baplie-kit\//],
  inputOptions: { resolve: { conditionNames: ["@baplie-kit/source", "import", "default"] } },
});
