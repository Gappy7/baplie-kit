# 03-full-final-dangerous-goods.edi

> Authored from SMDG MIG 3.1.1, not real data.

License: MIT. All identifiers are invented (owner prefixes `KITU`/`DMYU`/`TSTU`, vessel `KIT TEST ONE` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and SMDG liner codes are real codes used as plain labels.

Message type: Full, final. Format: strictly one segment run without line separators (MIG §4.3), `UNOA:2`, no `UNA`. Segment-per-line view: `tr "'" "'\n" < 03-full-final-dangerous-goods.edi`.

## Covers
- DGS group (pos 00440): IMDG class/UN number/packing group/EmS/flashpoint, `ATT` types AGR, PSN, HAZ, QTY, SEG, BNR, TNM, `MEA+AAE+AAA` net weight, `CTA`/`COM` emergency contact — MIG §4.4, §5.6.1
- Container with one DG item (limited quantity paint, on-deck `HAN+OND`) and one with two DG items (class 8 + class 9 marine pollutant)
- A non-DG neighbour in the same bay

## Notes
- `ATT` PSN/TNM are written as `:PSN::TEXT` / `:TNM::TEXT` (C956.1131 filled) following the element table; MIG examples use `:::TEXT` (open-questions Q-ATT-1).
- UNX (CVL variant), CFR49 and radioactive measurements are not exercised; hazard-code version `36-12` taken from the MIG's list of versions.
