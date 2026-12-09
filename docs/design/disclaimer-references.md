# Disclaimer and references

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

## 25. Disclaimer

`baplie-kit` is a data-quality and visualization tool. It is **not** a loading computer, **not** a stability/lashing calculator, and **not** a substitute for approved onboard software, the IMDG Code, or the judgment of qualified vessel planners. Do not use it as the sole basis for operational safety decisions.

---

## 26. References

**Standards & specifications**
- SMDG — BAPLIE/MOVINS (Ship Planning) MIGs: https://smdg.org/documents/edifact-migs-message-implementation-guidelines/ship-planning
- SMDG — Why BAPLIE version 3 (2024): https://smdg.org/wp-content/uploads/MIGs/BAPLIE/Why-BAPLIE-3-2024-0.4.pdf
- SMDG — BAPLIE 2.2.1 user manual: https://smdg.org/wp-content/uploads/MIGs/BAPLIE/Baplie221-03.pdf
- SMDG — Code lists (HANDLING, STOWINS, ATTRIBUTES, STOWLOC, VGM, DGS): https://smdg.org/documents/smdg-code-lists/
- SMDG — Recommendation 07, usage of code lists: https://smdg.org/wp-content/uploads/Recommendations/Recommendation-07-UsageOfCodeLists-v8-20231112.pdf
- UNECE — UN/EDIFACT D.15A BAPLIE: https://unece.org/fileadmin/DAM/trade/untdid/d15a/trmd/baplie_c.htm
- ISO 6346 (container identification) — overview: https://en.wikipedia.org/wiki/ISO_6346
- Stowage plan for container ships — overview: https://en.wikipedia.org/wiki/Stowage_plan_for_container_ships

**Sample messages**
- EdiFabric — BAPLIE SMDG 3.1 sample: https://www.edifabric.com/docs/transactions/edifact-baplie.html
- EdiFabric — EDIFACT examples (GitHub): https://github.com/EdiFabric/EDIFACT-Examples
- jobisez — BAPLIE sample data: https://edi.jobisez.com/edi/documents/example-edi.aspx?set-id=BAPLIE
- PSA / c-point — BAPLIE for barges: https://www.c-point.be/file/downloads/mig_baplie_barges_en.pdf

**Reference data**
- UN/LOCODE (datahub): https://datahub.io/core/un-locode · GitHub: https://github.com/datasets/un-locode
- SMDG Terminal Code List: https://github.com/smdg-org/Terminal-Code-List · https://datahub.io/core/smdg-master-terminal-facilities-list
- SMDG Liner Code List: https://smdg.org/documents/smdg-code-lists/smdg-liner-code-list/
- IMDG Coded Variant List (NCB Hazcheck): https://hazcheck.com/product/imdg-coded-variant-list/
- IMO IMDG classes (datahub): https://datahub.io/core/imo-imdg-codes
- BIC APIs (codes, facilities, BoxTech): https://bic-code.org/api/

**Vessels, cargo & benchmarks**
- OpenVesselDefinition (MIT): https://github.com/tedivo/OpenVesselDefinition
- DTU — Stowage Planning Benchmark: https://data.dtu.dk/articles/dataset/Stowage-Planning-Benckmark/11913324
- DTU — Master Planning benchmark: https://data.dtu.dk/articles/dataset/Container_Stowage_Planning_-_MasterPlanning_-_Benchmark/22293412
- DTU — Slot Planning (DG) instances: https://data.dtu.dk/articles/dataset/Container_Stowage_Planning_-_Slot_Planning_-_Kebedow/22293991
- DTU — k-shift instances: https://data.dtu.dk/articles/dataset/Container_Stowage_Planning_-_k-shift_instances_-_Roberti-Parenno/22284475
- RCSPP / RCSPPSuite (ITU Copenhagen): https://blogit.itu.dk/sparc/?p=102
- Literature survey on the CSPP: https://arxiv.org/pdf/2307.07573

**AIS (vessel identities & port calls)**
- Norwegian Coastal Administration — open AIS: https://www.kystverket.no/en/sea-transport-and-ports/ais/access-to-ais-data/
- NOAA MarineCadastre — AIS: https://marinecadastre.gov/ais
- Danish Maritime Authority — AIS data: https://www.dma.dk/safety-at-sea/navigational-information/ais-data

**Prior art**
- BAPLIE Viewer Online: https://baplieviewer.com
- pydifact: https://github.com/nerdocs/pydifact
- EXCELEDI: https://github.com/ggilluk/EXCELEDI
- stowcheck: https://github.com/VijayPuttarevaiah/stowcheck
- python-stdnum ISO 6346: https://arthurdejong.org/python-stdnum/doc/stdnum.iso6346
- Model Context Protocol: https://modelcontextprotocol.io
