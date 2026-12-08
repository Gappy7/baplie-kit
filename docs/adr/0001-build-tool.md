# ADR 0001 — Build tool for libraries: tsdown

- Status: accepted
- Date: 2026-12-08

## Context

README §20 prescribes `tsdown` (Rolldown-based successor of `tsup`) and asks to verify its status
at setup time, falling back to `tsup` if needed.

## Verification (2026-12-08)

- `tsdown` 0.23.9 on npm, last published today: actively maintained, frequent releases.
- `tsup` 9.0.0: still published, but its maintainers point users to `tsdown` for new projects.
- `tsdown` is still 0.x, so minor releases may carry breaking changes.

## Decision

Use `tsdown` for `core`, `validate` and `cli` (ESM output + `.d.ts`). Pin it with a caret range and
let the lockfile control upgrades. Vite builds the viewer.

## Consequences

- Fast builds, same config ergonomics as `tsup`.
- 0.x churn risk is accepted; the config is tiny (`tsdown.config.mjs` per package), so falling back
  to `tsup` would be a mechanical change.
