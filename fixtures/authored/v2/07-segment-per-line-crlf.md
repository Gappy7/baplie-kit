# 07-segment-per-line-crlf.edi

> Authored from SMDG BAPLIE 2.2.1, not real data.

License: MIT. All identifiers are invented (owner prefixes `KITU`/`DMYU`/`TSTU`, vessel `KIT TEST TWO` with an IMO number that only satisfies the check digit); container numbers are ISO 6346 check-digit-valid. UN/LOCODEs and the carrier code `CMA` (sent as `CMA:172:ZZZ`, "mutually agreed") are real codes used as plain labels.

Message: as 01–05. **Syntax edge case**: every segment terminator `'` is followed by CR LF (`\r\n`), including the last. Byte-exact: `.gitattributes` marks `*.edi` and `fixtures/**` as `-text`, so Git never converts line endings.

## Covers
- CR/LF between segments, which the parser must ignore (design §10.1) — not a segment content character
- Otherwise a minimal valid message (20' full VGM, 40' empty)

## Notes
- Check bytes with `od -c 07-segment-per-line-crlf.edi | head`.
