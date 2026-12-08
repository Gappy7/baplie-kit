# 04-out-of-gauge.edi

> Authored from SMDG BAPLIE 2.2.1, not real data.

License: MIT. All identifiers are invented (owner prefixes `KITU`/`DMYU`/`TSTU`, vessel `KIT TEST TWO` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and the carrier code `CMA` (sent as `CMA:172:ZZZ`, "mutually agreed") are real codes used as plain labels.

Message: `BAPLIE:D:95B:UN:SMDG22`, original (`BGM++…+9`). Format: one segment run without line separators, `UNOA:2`, no `UNA`, default separators. Segment-per-line view: `tr "'" "'\n" < 04-out-of-gauge.edi`.

## Covers
- Flat rack `42P3` with over-length front/back (`DIM+5`/`6`, length position), over-width right/left (`DIM+7`/`8`, width position) and over-height (`DIM+9`, height position) — p. 19
- Open top `42U1` with over-height only; 20' flat `22P3` in the hold with over-width only
- Units `CMT`

## Notes
- Over-height is `DIM+9` in 2.2.1 (v3: `DIM+13`). Which neighbouring slots are lost is not stated by the manual (Q-V2-DIM-1). Break-bulk is not covered on purpose (Q-V2-EQD-1).
