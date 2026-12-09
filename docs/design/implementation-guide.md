# Implementation guide

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

## 22. Implementation guide for contributors and coding agents

**Ground rules**

1. **The MIG is the source of truth.** Before implementing a segment or qualifier, locate it in the SMDG MIG (or UN/EDIFACT directory) and reference the section in a code comment. If it can't be found, don't guess: map to `unmapped` and open an issue.
2. **Test-first.** Each rule and each mapper branch starts with a failing fixture.
3. **No silent data loss.** Anything not understood is preserved and surfaced as an `info` diagnostic.
4. **Core stays isomorphic and dependency-free.** No Node built-ins and no runtime dependencies in `core` and `validate`.
5. **Determinism.** No clocks, randomness or locale-dependent formatting in core; synth uses an explicit seeded PRNG.
6. **Data licensing is checked before anything is committed** under `data/` or `fixtures/public/`. When in doubt: commit a fetch script, not the data.
7. **Small PRs per milestone step**, each with tests and a changeset.
8. **Performance budgets are tests**, not wishes.
9. **Diagnostics are written for humans**: what is wrong, where, why it matters operationally, how to fix.
10. **No real-world private plans** in the repo, issues or tests. Only the public sources listed in §17 and generated data.

**Suggested execution order for an agent**
M0 → M1 → M2 (start with the 3.1 EdiFabric sample and the 2.x jobisez sample as first golden files) → M3 (POS, EQD, WGT first) → M4 → M5. Do not start v0.2 work before v0.1.0 is released.

**Definition of done for any task**: typecheck ✓ · lint ✓ · tests ✓ (incl. new fixtures) · docs updated (generated rule docs, README or docs/design section if user-facing) · changeset added.
