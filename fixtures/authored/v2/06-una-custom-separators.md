# 06-una-custom-separators.edi

> Authored from SMDG BAPLIE 2.2.1, not real data.

License: MIT. All identifiers are invented (owner prefixes `KITU`/`DMYU`/`TSTU`, vessel `KIT TEST TWO` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and the carrier code `CMA` (sent as `CMA:172:ZZZ`, "mutually agreed") are real codes used as plain labels.

Message: as 01–05. **Syntax edge case**: `UNA>*,! ;` sets component `>`, element `*`, decimal mark `,`, release `!`, terminator `;` (all `UNOA` characters). One run, no line separators.

## Covers
- `UNA` service string advice with every separator changed (ISO 9735; design §10.1)
- Decimal comma in `TMP` and `RNG` (`-18,5`, `-20,5`, `-16,5`)
- Release character on each custom separator and on itself: `FTX*AAI***TOP!>BOTTOM 1!*2!; NOTE!!` = text `TOP>BOTTOM 1*2; NOTE!`
- `?`, `+`, `:`, `'` are ordinary characters here

## Notes
- The 2.2.1 manual says nothing about `UNA` (Q-V2-SYN-1). `UNT` count excludes `UNA` (p. 32).
