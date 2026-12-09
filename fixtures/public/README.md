# Public BAPLIE fixtures (design §17.1, milestone M1a)

Audit 2026-12-08: **no source offered an explicit license allowing redistribution**, so no sample is
committed. Everything below is downloaded by `pnpm data:fetch` into this directory (gitignored,
sha256-pinned in `data/sources.yaml`). Only this README is tracked.

| File (under `fixtures/public/`) | Source URL | BAPLIE version (UNH) | License | Redistributable | Notes |
|---|---|---|---|---|---|
| `edifabric-baplie-sample/Bayplan.edi` | https://github.com/EdiFabric/EDIFACT-Examples (`Files/EDIFACT/Bayplan.txt`) | `BAPLIE:D:13B:UN:SMDG31` (3.1) | none declared | no | 1 container; blocked slot (`FTX+AGW…STOWLOC`); OOG-style `DIM`; UTF-8 BOM |
| `exceledi-tests/BAPLIE_D95B.edi` | https://github.com/ggilluk/EXCELEDI (`test/fixtures`) | `BAPLIE:D:95B:UN` (no SMDG tag) | none declared | no | 4 containers; reefer (`TMP`/`RNG`); DG; `DIM`; synthetic (author-written for tests) |
| `exceledi-tests/BAPLIE_D21B.edi` | https://github.com/ggilluk/EXCELEDI (`test/fixtures`) | `BAPLIE:D:21B:UN` | none declared | no | 3 containers; reefer; DG; `DIM`; synthetic |
| `stowcheck-samples/broken-plan.edi` | https://github.com/VijayPuttarevaiah/stowcheck (`samples`) | `BAPLIE:D:95B:UN:SMDG22` (2.2) | none declared | no | 11 containers; reefer; DG; planted errors (negative fixture); synthetic |
| `stowcheck-samples/ai-review-cases.edi` | https://github.com/VijayPuttarevaiah/stowcheck (`samples`) | `BAPLIE:D:95B:UN:SMDG22` (2.2) | none declared | no | 3 containers; reefers without set point; synthetic |

## Sources with no fetchable sample

| Source | URL | Why |
|---|---|---|
| jobisez BAPLIE | https://edi.jobisez.com/edi/documents/set-id.aspx?transaction=BAPLIE | Reachable pages hold only the message directory; no sample message found. Not recorded. |
| c-point "BAPLIE for Barges" (PSA Antwerp, SMDG 2.0 based) | https://www.c-point.be/file/downloads/mig_baplie_barges_en.pdf | URL now redirects to a Port of Antwerp-Bruges login page, so the PDF (and its `UNH+13+BAPLIE:D:95B:UN:SMDG20` sample) could not be read. Save the PDF manually and re-check. |

Note: the EXCELEDI and stowcheck samples are synthetic, not real operational data. Only the EdiFabric
sample is presented as a real-format 3.1 message.
