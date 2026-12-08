# 01-sizes-vgm-empty.edi

> Authored from SMDG BAPLIE 2.2.1, not real data.

License: MIT. All identifiers are invented (owner prefixes `KITU`/`DMYU`/`TSTU`, vessel `KIT TEST TWO` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and the carrier code `CMA` (sent as `CMA:172:ZZZ`, "mutually agreed") are real codes used as plain labels.

Message: `BAPLIE:D:95B:UN:SMDG22`, original (`BGM++…+9`). Format: one segment run without line separators, `UNOA:2`, no `UNA`, default separators. Segment-per-line view: `tr "'" "'\n" < 01-sizes-vgm-empty.edi`.

## Covers
- 20' (`22G1`, odd bays 001/003/009), 40' (`42G1`, `45G1`, even bays 002/010), 45' (`L5G1`, even bay 006) — EQD p. 25, LOC+147 p. 13
- Hold (tiers 02/04) and deck (tiers 82/84) cells, centre and side rows
- Verified gross mass `MEA+VGM++KGM` vs. not-verified `MEA+WT++KGM` — p. 18, §5.2 A
- Empty containers (`EQD` 8169 = 4) — p. 26
- Header: `DTM+137` (fmt 201), `TDT` with IMO (`146:11`), `LOC+5`/`LOC+61`, `DTM` 136/132, `RFF+VON`; `UNB` 0032 — pp. 1–11
- Mandatory dummy `RFF+BM:1` and `NAD+CA` per unit — p. 24, p. 28

## Notes
- Empties carry `MEA+WT` with the tare; the manual requires `MEA` (M9) in every grp2.
