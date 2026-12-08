# Contributing to baplie-kit

Thanks for your interest! This document explains how to propose changes.

## Ground rules

- **Never commit real operational BAPLIE files** (nor in issues). Use anonymized snippets or `baplie-kit synth`.
- **The SMDG MIG is the source of truth.** Every mapped segment/qualifier references its MIG section.
- **Tests first.** Every rule ships with at least one positive and one negative fixture.

## Development setup

```bash
corepack enable          # uses the pnpm version pinned in package.json
pnpm install             # also installs git hooks (lefthook)
pnpm test                # vitest
pnpm lint && pnpm typecheck
pnpm --filter viewer dev # viewer on localhost
```

Requirements: Node ≥ 20 (see `.nvmrc`), pnpm via Corepack.

## Workflow

1. Open (or pick) an issue and comment that you are working on it.
2. Fork, then create a branch: `feat/core-v3-dim-segment`, `fix/validate-pos-003-45ft`.
3. Make small, focused commits (see below).
4. Run `pnpm changeset` if a published package changes (choose patch/minor/major, write a user-facing summary).
5. Open a PR against `main`. CI must be green; at least one maintainer review is required.
6. PRs are **squash-merged**: the **PR title** becomes the commit message on `main`.

## Commit convention

We follow [Conventional Commits 1.0](https://www.conventionalcommits.org). Hooks and CI enforce it.

```
<type>(<scope>): <subject>

<body: what and why, wrapped at 100 chars>

<footer: BREAKING CHANGE: …, Closes #123, Refs #45>
```

**Types**: `feat` · `fix` · `perf` · `refactor` · `docs` · `test` · `build` · `ci` · `chore` · `revert`

**Scopes**: packages `core` · `validate` · `cli` · `viewer` · `synth`; core modules `edifact` · `baplie` · `query` · `refdata`; other `data` · `docs` · `deps` · `repo` · `release` (v0.2: `diff` · `mcp` · `skill`)

**Rules**: imperative mood ("add", not "added"), lowercase subject, no trailing period, header ≤ 72 chars. One logical change per commit. Breaking changes: `!` after the scope **and** a `BREAKING CHANGE:` footer.

Examples:

```
feat(baplie): map DIM segment to out-of-gauge dimensions

BAPLIE 3.1 transmits OOG as DIM+5..+9 per MIG §4.3.
Values are normalized to centimeters; INH is converted.

Closes #42
```

```
fix(validate): ignore 45ft containers in POS-003 bay parity check

45ft units are stowed in even bays like 40ft units; the rule
treated length code "L" as unknown.
```

```
feat(cli)!: rename --output to --format

BREAKING CHANGE: `--output` is removed. Use `--format json|csv|sarif`.
```

## Code style

- TypeScript `strict`; no `any` without a justification comment.
- Formatting and linting: Biome (`pnpm format`, `pnpm lint`).
- `core` and `validate` must stay isomorphic: no Node built-ins, no runtime dependencies. Inside `core`, `edifact/` must not import from `baplie/`.

## Releases

Maintainers merge the automated **"chore(release): version packages"** PR opened by Changesets; this publishes to npm with provenance and creates GitHub releases.

## Code of conduct

This project follows the [Contributor Covenant 2.1](https://www.contributor-covenant.org/version/2/1/code_of_conduct/). See `CODE_OF_CONDUCT.md`.
