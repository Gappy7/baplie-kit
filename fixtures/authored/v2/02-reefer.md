# 02-reefer.edi

> Authored from SMDG BAPLIE 2.2.1, not real data.

License: MIT. All identifiers are invented (owner prefixes `KITU`/`DMYU`/`TSTU`, vessel `KIT TEST TWO` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and the carrier code `CMA` (sent as `CMA:172:ZZZ`, "mutually agreed") are real codes used as plain labels.

Message: `BAPLIE:D:95B:UN:SMDG22`, original (`BGM++…+9`). Format: one segment run without line separators, `UNOA:2`, no `UNA`, default separators. Segment-per-line view: `tr "'" "'\n" < 02-reefer.edi`.

## Covers
- Reefers `45R1`/`22R1` on deck: `TMP+2` with tenths (`-18.5`), negative set point plus range (`TMP+2+-25:CEL`, `RNG+4+CEL:-28:-22`), positive with leading zeros (`004`) — pp. 20–21
- Dry reefer: `22R1` without `TMP`, remark `FTX+CLR+++DR` — p. 20, p. 17
- Segment order inside grp2: `FTX` before `MEA`, `TMP`/`RNG` after `MEA` — p. 13

## Notes
- `RNG` uses qualifier `4` as ch. 4 states; v3 and public samples use `5` (Q-V2-TMP-1).
