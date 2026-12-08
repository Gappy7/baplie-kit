# 06-equivalence-with-v2-08.edi

> Authored from SMDG MIG 3.1.1, not real data.

License: MIT. All identifiers are invented (owner prefix `KITU`, vessel `KIT TEST TWO` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and SMDG liner codes are real codes used as plain labels.

Message type: Full, final (`BGM+658…38`). One segment run without line separators, `UNOA:2`, no `UNA`.

## Purpose
Describes the same stowage as `fixtures/authored/v2/08-equivalence-with-v3-06.edi`: the cross-version test (`packages/core/test/baplie/equivalence.test.ts`) asserts that both map to the same canonical model, apart from the version-specific fields listed there. Keep the two files in step.

## Covers
- The same five occupied cells as the v2 file; only cells with equipment, since 2.2.1 cannot express blocked or empty locations
- Verified mass in 6313 (`MEA+AAE+VGM`) vs. unverified (`MEA+AAE+AET`), over-height as `DIM+13`, range as `RNG+5`, packing group / EmS / MFAG in `DGS`, proper shipping name in `ATT+26+PSN`
