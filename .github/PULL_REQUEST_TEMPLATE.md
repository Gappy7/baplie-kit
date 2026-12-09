## Summary

<!-- What does this PR change and why? Link the issue: "Closes #123". -->

## Type of change

- [ ] `feat` — new feature
- [ ] `fix` — bug fix
- [ ] `perf` / `refactor`
- [ ] `docs` / `test` / `build` / `ci` / `chore`
- [ ] **Breaking change** (add `!` after the type in the PR title, e.g. `feat(core)!: …`)

## How was this tested?

<!-- Unit tests, golden fixtures, mutation fixtures, manual check in the viewer… -->

## Checklist

- [ ] PR title follows [Conventional Commits](https://www.conventionalcommits.org) (`type(scope): subject`)
- [ ] Tests added/updated (every new rule has ≥ 1 positive and ≥ 1 negative fixture)
- [ ] `pnpm lint && pnpm typecheck && pnpm test` pass locally
- [ ] Changeset added (`pnpm changeset`) if a published package changed
- [ ] Docs updated (generated rule docs, README or docs/design section if user-facing)
- [ ] Segment/qualifier semantics are traced to a MIG section (no guessing)
- [ ] No private or real-world operational BAPLIE data included
