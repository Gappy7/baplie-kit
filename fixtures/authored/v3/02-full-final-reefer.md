# 02-full-final-reefer.edi

> Authored from SMDG MIG 3.1.1, not real data.

License: MIT. All identifiers are invented (owner prefixes `KITU`/`DMYU`/`TSTU`, vessel `KIT TEST ONE` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and SMDG liner codes are real codes used as plain labels.

Message type: Full, final. Format: strictly one segment run without line separators (MIG §4.3), `UNOA:2`, no `UNA`. Segment-per-line view: `tr "'" "'\n" < 02-full-final-reefer.edi`.

## Covers
- Reefers `45R1` / `22R1` on deck, TMP group (pos 00370): set point (`TMP+2+-18:CEL`), range-only (`TMP+2` + `RNG+5+CEL:-20:-16`), positive set point, and the "plugged, setting unknown" value `-999` CEL — MIG §4.4 pos 00380, §5.7
- Reefer engine direction `HAN+RFF` (forward) — MIG §5.4.11
- Commodity `GDS` (HS chapter) — pos 00310

## Notes
- Time-dependent temperature groups and atmosphere control (`MEA` ZO/BRL/AAO/AAS) are deliberately **not** used: see open-questions Q-TMP-1, Q-MEA-2.
