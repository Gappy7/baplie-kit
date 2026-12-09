# viewer (private)

Static, client-side viewer for BAPLIE files: 2D bay plan, unit table, diagnostics and inspector.
Design: [ADR 0005](../../docs/adr/0005-viewer.md). Files are parsed and validated in a Web Worker
and never leave the browser; the built page only talks to its own origin (CSP).

```sh
pnpm --filter viewer dev        # http://localhost:5173
pnpm --filter viewer build      # dist/, deployed to GitHub Pages from main
pnpm vitest run packages/viewer # unit tests (store, worker protocol, layout)
pnpm --filter viewer e2e        # Playwright smoke test; screenshots in test-results/screenshots
```

Playwright needs a browser once: `pnpm --filter viewer exec playwright install chromium`.

The demo picker serves the synthetic plans of [`fixtures/demo`](../../fixtures/demo/README.md);
the featured one, `feeder-1000teu-issues.edi`, carries 15 planted defects.
