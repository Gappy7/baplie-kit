# 05-partial-draft-tbn-nonISO-vgm-docs.edi

> Authored from SMDG MIG 3.1.1, not real data.

License: MIT. All identifiers are invented (owner prefixes `KITU`/`DMYU`/`TSTU`, vessel `KIT TEST ONE` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and SMDG liner codes are real codes used as plain labels.

Message type: Partial (`LOADONLY`), draft (`BGM+659:::LOADONLY…29`). Format: strictly one segment run without line separators (MIG §4.3), `UNOA:2`, no `UNA`. Segment-per-line view: `tr "'" "'\n" < 05-partial-draft-tbn-nonISO-vgm-docs.edi`.

## Covers
- Partial scope and provisional (draft) stage in `BGM`; estimated departure `DTM+133` — MIG §5.1
- Unknown container id `TBN1` (`EQD` 1131 = TBN) — §5.4.9
- Non-ISO id `NONE0000123` (1131 = CNID) with presumed max stacking weight `MEA+AAE+BRK:5` — §5.4.8, §5.4.10
- Slot owner `NAD+GF` besides `NAD+CF`; booking refs `RFF+BN` / `RFF+CN` — §5.8, §5.9
- Block stow priority (`TSR`), on-carriage by rail (`TDT+30++2`), place of delivery `LOC+83` — §5.10
- VGM documentation `FTX+AAY++SM1:VGM:306+…` — §5.11.2

## Notes
- `TSR+++1:PRI:ZZZ` follows the element table; §5.10 text/examples use `TSR+++1::306` (Q-TSR-1).
