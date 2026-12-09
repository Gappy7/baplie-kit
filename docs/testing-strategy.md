# Testing strategy: fixtures and independent checks

design §19 lists the test levels. This note covers where test data comes from and why there are
two kinds.

**Circularity risk.** The authored fixtures and the parser are both written from our reading of
the SMDG MIGs. If that reading is wrong, both are wrong in the same way and the tests still pass.

| Source | Location | Role | CI |
|---|---|---|---|
| Authored fixtures | `fixtures/authored/v2`, `fixtures/authored/v3` | **Spec conformance**: each covers MIG sections listed in its `.md`, follows ADR 0002 | Main test job, always present |
| Third-party samples (EdiFabric 3.1, stowcheck 2.2, EXCELEDI) | `fixtures/public/` after `pnpm data:fetch` | **Independent reality check**: written by others from their own reading | **Separate CI job** that runs `pnpm data:fetch` first |

Rules:

- From M2 the third-party samples are **mandatory** checks of the parser (golden snapshots,
  diagnostics reviewed by hand once). Any disagreement with an authored fixture is analysed and
  recorded in `docs/mig/open-questions.md` before either side is changed.
- Tests over `fixtures/public/` **skip, not fail**, when the files are absent locally (they are
  not redistributable, see `fixtures/public/README.md`). The separate CI job fetches them, so there
  they always run.
- Authored fixtures carry no real operational data (CLAUDE.md).
