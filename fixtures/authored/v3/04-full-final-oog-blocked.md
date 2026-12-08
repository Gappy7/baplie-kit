# 04-full-final-oog-blocked.edi

> Authored from SMDG MIG 3.1.1, not real data.

License: MIT. All identifiers are invented (owner prefixes `KITU`/`DMYU`/`TSTU`, vessel `KIT TEST ONE` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and SMDG liner codes are real codes used as plain labels.

Message type: Full, final. Format: strictly one segment run without line separators (MIG §4.3), `UNOA:2`, no `UNA`. Segment-per-line view: `tr "'" "'\n" < 04-full-final-oog-blocked.edi`.

## Covers
- OOG: open top `42U1` with `DIM+13` over-height and `DIM+8` over-width; flat rack `42P1` with `DIM+5`/`DIM+6` over-length and `DIM+13` — MIG §5.4.6
- Blocked stowage locations (no `EQD`, `CNT+8:0`): LOST (with `RFF+EQ` to the blocking unit), ACCESS, CONTAM (with text), DAMAGE, RESRVD (with text) — MIG §4.4 pos 00220/00230, §5.3.2
- Regular occupied slot next to blocked ones

## Notes
- Blocking codes are the MIG's `BLOCKING` list (`LOST:BLOCKING:306`); SMDG later replaced it by `STOWLOC` (open-questions Q-BLK-1).
- Which side `DIM+7`/`DIM+8` (right/left) maps to row parity is not defined by the MIG (Q-DIM-3); no lateral lost slots are modelled.
