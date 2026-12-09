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

### Release pipeline and npm trusted publishing

`.github/workflows/release.yml` runs on every push to `main`. The Changesets action opens or updates the "Version Packages" PR; when that PR is merged it runs `changeset publish`, then a dedicated step pushes the tags (`changeset publish` only creates them in the runner's clone). No long-lived npm token is used: publishing authenticates through GitHub OIDC (`id-token: write`, npm CLI ≥ 11.5.1, provenance on). `NPM_TOKEN` is no longer read by the workflow and its repository secret can be deleted once every package below is configured.

**One-time setup per package** on npmjs.com (package → *Settings* → *Trusted Publisher* → *GitHub Actions*). Do it for each of `@baplie-kit/core`, `@baplie-kit/validate` and `baplie-kit`:

| Field | Value |
|---|---|
| Organization or user | `Gappy7` |
| Repository | `baplie-kit` |
| Workflow filename | `release.yml` |
| Environment name | *(leave empty; the job uses no GitHub environment)* |

Optionally set the package's publishing access to "Require two-factor authentication and disallow tokens". A new package must exist on npm before it can have a trusted publisher, so the first publish of a future package still needs a token or a manual `npm publish`. Values are case-sensitive and must match the workflow file exactly; the `repository` field of each `package.json` must point to this repository.
