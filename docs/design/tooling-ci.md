# Tooling, conventions and CI

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

## 20. Tooling, conventions & CI

- **Monorepo**: **pnpm workspaces** only (no Turborepo/Nx until builds get slow). Node ≥ 22 (Node 20 is end-of-life); TypeScript `strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`.
- **Build**: `tsdown` (Rolldown-based successor of tsup) for libraries — **verify its status at setup time**; fall back to `tsup` if needed. Vite for the viewer. `publint` checks package exports.
- **Lint/format**: Biome.
- **Tests**: Vitest (+ fast-check); Playwright for the viewer from M5.
- **Versioning**: Changesets; semver; Conventional Commits (commitlint + lefthook).
- **Docs**: rule docs generated from rule metadata; TypeDoc for the API; a docs site only when there is something to host.
- **CI is staged** — add weight when it pays off:

| Stage | When | Checks |
|---|---|---|
| 1 | from M0 | lint, format, typecheck, test (Ubuntu, Node 22), build, publint, changeset present, Conventional PR title, CodeQL |
| 2 | after M2 (parser exists) | Node 22 + 24, Windows + macOS (encoding/line-ending bugs), coverage report |
| 3 | after M4 | performance budgets, Playwright viewer E2E |

- **Release**: Changesets "Version Packages" PR → npm publish with provenance → GitHub release → viewer deploy to Pages.
- **Community files**: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, issue forms, PR template, CODEOWNERS.
