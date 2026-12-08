# 05-bundle-ports-vgm-docs.edi

> Authored from SMDG BAPLIE 2.2.1, not real data.

License: MIT. All identifiers are invented (owner prefixes `KITU`/`DMYU`/`TSTU`, vessel `KIT TEST TWO` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and the carrier code `CMA` (sent as `CMA:172:ZZZ`, "mutually agreed") are real codes used as plain labels.

Message: `BAPLIE:D:95B:UN:SMDG22`, original (`BGM++…+9`). Format: one segment run without line separators, `UNOA:2`, no `UNA`, default separators. Segment-per-line view: `tr "'" "'\n" < 05-bundle-ports-vgm-docs.edi`.

## Covers
- Bundle of four empty `42P3` flats in one cell: leading unit in `EQD`, three in `EQA+CN`, total weight in `MEA`, `FTX+CLR+++BD` — p. 13, p. 27
- Routing as the SMDG-recommended example #1: `LOC+11` final POD, `LOC+13` transshipment port, `LOC+83` place of delivery — pp. 22–23
- Equipment status `EQD` 8249 (6 transshipment, 2 export) — p. 25
- Invented booking / B/L numbers in `RFF+BN` / `RFF+BM` instead of the dummy `1` — p. 24
- VGM documentation `FTX+AAY++SM1+…` and `FTX+AAY++DRF+…` (verification method omitted) — p. 16, §5.2 B, table p. 43

## Notes
- Bundle weight sent as `WT`, not `VGM` (Q-V2-MEA-2). Meaning of `LOC+11` depends on the example followed (Q-V2-LOC-1).

## Intentional deviation
- The bundle's total mass (11 600 kg for four empty `42P3` flats) exceeds the `BPL-WGT-005` empty-unit limit of 7 000 kg, so the file gives that one warning under every preset. The limit is a heuristic for single units; the MIG states the bundle total in one `MEA` (p. 13).
