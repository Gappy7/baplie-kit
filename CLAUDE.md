# CLAUDE.md — instructions for coding agents

Full spec: docs/design/README.md (index; read only the section relevant to the current task, cited as "design §N").
Packages: `core` (src/edifact, src/baplie, src/query, src/refdata), `validate`, `cli`, `viewer`; private `tools/synth`.
Current target: v0.1 (milestones M0–M5). Do not start v0.2 work (diff, mcp, skill).

## Commands
- Install: `pnpm install` · Test: `pnpm test --reporter=dot` · Lint: `pnpm lint` · Types: `pnpm typecheck`
- Single package: `pnpm --filter @baplie-kit/<pkg> test`

## Git workflow (mandatory)
- Never commit to `main`. One branch per task: `<type>/<scope>-<short-desc>`.
- Commits: Conventional Commits, enforced by commitlint (see CONTRIBUTING.md).
  - `type(scope): subject` — imperative, lowercase, no period, ≤ 72 chars.
  - Body explains **why**, references MIG sections when relevant.
  - **Atomic**: one logical change per commit (e.g. tests + implementation of one rule = one commit; refactor separate).
- Before committing: `pnpm lint && pnpm typecheck && pnpm test` must pass.
- Add a changeset (`pnpm changeset`) when a published package changes.
- Open PRs with `gh pr create`; PR title = Conventional Commit; fill the PR template.

## Code rules
- MIG is the source of truth; never guess segment semantics → map to `unmapped` + diagnostic.
- `core` and `validate` are isomorphic and dependency-free; `edifact/` never imports `baplie/`.
- Every rule: metadata + ≥ 1 positive and ≥ 1 negative fixture.
- No real operational BAPLIE data anywhere.

## Token hygiene
- Read MIG excerpts from `docs/mig/*.md`, never whole PDFs.
- Keep test output minimal; show failures only.
