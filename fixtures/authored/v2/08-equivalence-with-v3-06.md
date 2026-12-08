# 08-equivalence-with-v3-06.edi

> Authored from SMDG BAPLIE 2.2.1, not real data.

License: MIT. All identifiers are invented (owner prefix `KITU`, vessel `KIT TEST TWO` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and the carrier code `CMA` are real codes used as plain labels.

Message: `BAPLIE:D:95B:UN:SMDG22`, original. One segment run without line separators, `UNOA:2`, no `UNA`.

## Purpose
Describes the same stowage as `fixtures/authored/v3/06-equivalence-with-v2-08.edi`: the cross-version test (`packages/core/test/baplie/equivalence.test.ts`) asserts that both map to the same canonical model, apart from the version-specific fields listed there. Keep the two files in step.

## Covers
- Five occupied cells: 20' dry with terminal, booking and a free text; 45' reefer with set point, range and a place of delivery; dangerous goods (class 3, UN 1263); open-top with over-height (`DIM+9`); empty 20'
- Verified mass in 6311 (`MEA+VGM`, p. 18) vs. unverified (`MEA+WT`)
- No `NAD`, no equipment status, no break-bulk: those have no counterpart in the 3.1 file
