# 01-full-final-sizes-vgm-empty.edi

> Authored from SMDG MIG 3.1.1, not real data.

License: MIT. All identifiers are invented (owner prefixes `KITU`/`DMYU`/`TSTU`, vessel `KIT TEST ONE` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and SMDG liner codes are real codes used as plain labels.

Message type: Full, final (`BGM+658…38`). Format: strictly one segment run without line separators (MIG §4.3), `UNOA:2`, no `UNA`. Segment-per-line view: `tr "'" "'\n" < 01-full-final-sizes-vgm-empty.edi`.

## Covers
- 20' (`22G1`, odd bays 001/003/009), 40' (`42G1`, `45G1`, even bays 002/010), 45' (`L5G1`, bay 006) — MIG §5.4, EQD 00250
- VGM-flagged gross mass (`MEA+AAE+VGM`) vs. unqualified gross mass (`MEA+AAE+AET`) — MIG §5.11.1
- Empty containers (`EQD` 8169 = 4) — MIG §4.4 pos 00250
- Single operator (`NAD+CF`), POL/POD (`LOC+9`/`LOC+11`)

## Notes
- Empties carry `MEA+AAE+AET` with a tare-like figure; the MIG does not say whether empties must carry a weight (open-questions Q-EQD-3).
