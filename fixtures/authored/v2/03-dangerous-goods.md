# 03-dangerous-goods.edi

> Authored from SMDG BAPLIE 2.2.1, not real data.

License: MIT. All identifiers are invented (owner prefixes `KITU`/`DMYU`/`TSTU`, vessel `KIT TEST TWO` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and the carrier code `CMA` (sent as `CMA:172:ZZZ`, "mutually agreed") are real codes used as plain labels.

Message: `BAPLIE:D:95B:UN:SMDG22`, original (`BGM++…+9`). Format: one segment run without line separators, `UNOA:2`, no `UNA`, default separators. Segment-per-line view: `tr "'" "'\n" < 03-dangerous-goods.edi`.

## Covers
- `DGS+IMD` with class, UN number, flashpoint (positive and negative, CEL) and packing group — p. 29
- Two grp4 instances on one tank container (`22T6`): class 3 UN1203 + class 8 UN1760 — grp4 C999
- `FTX+AAD` proper shipping name with net weight in 4440.2; `NIL` description with weight only — p. 31
- A non-DG unit in the same message

## Notes
- No EmS (an..6 cannot hold `F-E,S-E`), no C236 labels (primary-class repetition unclear): Q-V2-DGS-1.
