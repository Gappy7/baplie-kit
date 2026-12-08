---
"@baplie-kit/core": minor
---

Add `parseBaplie(input, options)`: maps a BAPLIE 3.1 interchange to the canonical stowage-plan model
and returns `{ plan, diagnostics }`. Includes version detection, a table-driven segment-group
engine, structural diagnostics (`BPL-SYN-005` to `-010`), ISO 6346 check digits, position
normalisation and size-type decoding. BAPLIE 2.x is detected but not mapped yet.
