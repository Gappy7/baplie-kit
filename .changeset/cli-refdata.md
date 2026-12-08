---
"baplie-kit": minor
---

Add `baplie-kit refdata fetch` (downloads UN/LOCODE, the SMDG Terminal and Liner Code Lists from
their publishers and builds them into the user cache) and `baplie-kit refdata info` (what is
available and from where). `validate` now uses the embedded and cached reference data, so
BPL-HDR-003, BPL-HDR-004, BPL-PRT-002 and BPL-EQD-007 run when the lists are cached; `--no-refdata`
turns it off. New exit code 4: reference data could not be fetched.
