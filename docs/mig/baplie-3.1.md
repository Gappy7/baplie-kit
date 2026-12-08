# BAPLIE 3.1 — condensed implementation spec

Condensed from **SMDG BAPLIE User Manual (MIG) v3.1.1**, UN/EDIFACT D.13B, document date 2015-06-14 (`BAPLIE3.1.1-02.pdf`), plus the SMDG code-list workbooks and the "Why BAPLIE 3" note (2024-03). Own wording and tables; the PDFs are © SMDG and are not in this repo.

**References.** `§n` = MIG chapter/section. `pos NNNNN` = MIG §4.4 segment position number (the normative segment reference, pp. 13–98). Where the MIG is silent, ambiguous or self-contradictory the point is in [`open-questions.md`](open-questions.md) as `Q-…` and is **not** resolved here.

Usage indicators (§4.1): **M** mandatory (directory), **C** conditional (directory) refined by the MIG to **R** required, **D** dependent (required when a stated condition holds), **O** optional, **X** not used. "Max" is the maximum repetition.

---

## 1. Identification and envelope

| Item | Rule | Ref |
|---|---|---|
| Interchange | One BAPLIE message per interchange is assumed. `UNB`…`UNZ`. SMDG recommends syntax `UNOA`, version `2`; other levels need a bilateral agreement. | §4.3, pos 00005 |
| `UNA` | SMDG recommends **not** sending it; its use needs agreement. | §4.3 |
| Release char | `?` must be supported for sending and receiving. `+` in data → `?+`. | §4.3 |
| Line breaks | Not allowed in a transmitted interchange (readability only in the MIG). | §4.3 |
| `UNH` S009 | `BAPLIE` : `D` : `13B` : `UN` : association code `SMDG31` (R) = "MIG version 3.1". | pos 00010 |
| `UNT` | Segment count includes `UNH` and `UNT`; ref equals `UNH` 0062. | pos 00530 |
| `UNZ` | Message count; ref equals `UNB` 0020. | pos 00535 |
| Scope of data | One vessel/voyage, one port of call; describes the vessel **after departure** from that port (= arrival status at next port). | §2.3 |
| Max stowage locations | 99 999 (v2.x: 9 999). | pos 00200; Why-BAPLIE-3 |

---

## 2. Message structure (segment group tree)

Directory status / MIG usage / max repetitions, from §4.4 pp. 13–14. Indentation = nesting. `SGn` = segment group n.

```
UNB                                   M        1      00005
UNH                                   M        1      00010
BGM                                   M        1      00020   (R: type + stage)
DTM                                   C / R    9      00030
SG1  RFF-DTM                          C / O    9      00040
  RFF                                 M        1      00050
  DTM                                 C / O    9      00060
SG2  NAD-SG3                          C / O    9      00070
  NAD                                 M        1      00080
  SG3  CTA-COM                        C / O    9      00090
    CTA                               M        1      00100
    COM                               C / O    9      00110
SG4  TDT-RFF-FTX-SG5                  M        9      00120
  TDT                                 M        1      00130
  RFF                                 C / R    1      00140   loading voyage
  FTX                                 C / O    1      00150
  SG5  LOC-DTM                        C / R    9      00160
    LOC                               M        1      00170
    DTM                               C / R    9      00180
UNS                                   M        1      00190   "UNS+D" in every message
SG6  LOC-FTX-RFF-SG7-CNT              C / R    99999  00200   one per stowage location
  LOC                                 M        1      00210
  FTX                                 C / D    9      00220   required if blocked
  RFF                                 C / D    9      00230   required if blocked by other equipment
  SG7  EQD-NAD-MEA-HAN-DIM-RFF-GDS-FTX-SG8..SG11
                                      C / D    9      00240   required if location holds equipment
    EQD                               M        1      00250
    NAD                               C / D    9      00260
    MEA                               C / R    9      00270
    HAN                               C / O    99     00280
    DIM                               C / O    9      00290
    RFF                               C / D    9      00300
    GDS                               C / O    99     00310
    FTX                               C / O    9      00320
    SG8  LOC-TSR-TDT                  C / O    9      00330
      LOC                             M        1      00340
      TSR                             C / O    1      00350
      TDT                             C / O    1      00360
    SG9  TMP-RNG-DTM                  C / O    9      00370
      TMP                             M        1      00380
      RNG                             C / O    1      00390
      DTM                             C / D    1      00400
    SG10 EQA-NAD                      C / O    9      00410
      EQA                             M        1      00420
      NAD                             C / O    1      00430
    SG11 DGS-ATT-MEA-FTX-SG12         C / O    999    00440
      DGS                             M        1      00450
      ATT                             C / O    9      00460
      MEA                             C / O    9      00470
      FTX                             C / O    9      00480
      SG12 CTA-COM                    C / O    9      00490
        CTA                           M        1      00500
        COM                           C / R    9      00510
  CNT                                 M        1      00520   last segment of every SG6 instance
UNT                                   M        1      00530
UNZ                                   M        1      00535
```

Parser-relevant structure facts:

- **Header/detail split** is `UNS+D`. It exists to keep `LOC` at 00170 apart from `LOC` at 00210 (pos 00190). `CNT` at 00520 exists to keep `LOC` 00210 apart from `LOC` 00340 (pos 00520). Both are mandatory "for syntactical reason".
- A **stowage location** (SG6) is anchored by `LOC+147`; it should appear **once** per location (pos 00200). It contains 0..9 equipment groups (SG7). `CNT+8:n` states n = number of SG7 instances (0 for blocked locations). A bundle counts as **one** (§5.4.7).
- Every `LOC` inside SG7 (pos 00340) is a **new SG8** instance; the segment sequence `LOC` → `TSR` → `TDT` belongs to the preceding `LOC`.
- `TMP` starts a new SG9; `EQA` a new SG10; `DGS` a new SG11. Presence of SG9 means the unit is **connected to a power plug** (pos 00370).
- The tree above was rebuilt from the §4.4 summary table and then checked against the graphical tree on pp. 15–18 (rendered page images): nesting levels, groups and max repetitions match (Q-STR-1 resolved). The graphical tree shows directory status only (M/C), not MIG usage.

---

## 3. Segments

Only elements the MIG marks as used (not `X`). Qualifier lists are those allowed in BAPLIE 3.1, not the full directory list.

### 3.1 Service and heading

| Seg (pos) | Purpose | Key elements and qualifiers | Code lists / notes |
|---|---|---|---|
| `UNB` 00005 | Interchange header | S001 syntax `UNOA`/`2` (recommended); S002 sender; S003 recipient; S004 date/time; 0020 control ref (an..14). | §4.3 |
| `UNH` 00010 | Message header | 0062 ref; S009 `BAPLIE:D:13B:UN` + 0057 `SMDG31`. | Required values fixed by the MIG. |
| `BGM` 00020 | **Type of BAPLIE** = scope + stage | C002.1001 **658** full / **659** partial. C002.1000 (D) = `SINGLEOP` (only one operator's locations) or `LOADONLY` (only locations whose content changed in this port); required when 659. C106.1004 (R) repeats `UNH` ref. 1373 (R) stage: **29** provisional (= draft), **38** final. | §4.4 p. 23, §5.1. See Q-BGM-1/2. |
| `DTM` 00030 | Message date | 137 document issue date/time; format 102 or 203; UTC recommended. | |
| `RFF` 00050 (SG1) | Reference to related message | ACW previous message, AGO sender's original reference, MS message sender. | |
| `DTM` 00060 | Date of that reference | 171, format 203 or 303. | |
| `NAD` 00080 (SG2) | Party for whole message (sender function) | 3035: CA carrier, CG carrier's agent, WZ departure terminal operator. C082: id + `LINES` or `TERMINALS`, agency 306. | Name/address elements are X: code only. |
| `CTA`/`COM` 00100/00110 | Contact of that party | CTA 3139 = AH coordination contact; COM means AL, AV, EM, FX, MA, TE. | Use only if the NAD code is not enough. |
| `TDT` 00130 (SG4) | Vessel, operator, voyage | 8051 = **20** main carriage. 8028 (R) **discharge voyage number**. C220.8067 = 1 maritime. C040 (R) **vessel operator**: id (R) + `LINES` + 306. C222 (R) vessel id: IMO (`IMO`/agency 11, preferred) or call sign (`CALLSIGN`/296); 8212 name. | §5.8.1. See Q-TDT-1. |
| `RFF` 00140 | Loading voyage number | `VON` + number (1154). | Discharge voyage is in `TDT` 8028. |
| `FTX` 00150 | General note about the stage | Any 4451 qualifier; C107 coded or C108 text. | |
| `LOC` 00170 (SG5) | Port context | **5** place of departure, **61** next port of call. C517.3225 = UN/LOCODE (R). C519 (D) = SMDG terminal code (`TERMINALS`/306) if several terminals in the port. | |
| `DTM` 00180 | Port times | 132 ETA, 133 ETD, 136 ATD, 178 ATA; formats 102, 203, 205, 303 (205/303 by agreement). Local time recommended here (UTC recommended in 00030). | |
| `UNS` 00190 | Section break | `D`. | Always. |

### 3.2 Stowage location (SG6)

| Seg (pos) | Purpose | Key elements | Notes |
|---|---|---|---|
| `LOC` 00210 | Stowage location | 3227 = **147**. C517.3225 (M): **7 digits `BBBRRTT`**, zero padded; 1131 `9711`, 3055 `5` (R). RoRo/other: 9 digits `DDBBBRRTT`, 1131 `STOLOC`, 3055 `87`. | §5.3.1, pos 00210. See Q-LOC-1/2. |
| `FTX` 00220 | **Blocked-location reason** | 4451 = **AGW** (location). C107.4441 (R) code, 1131 `BLOCKING`, 3055 306. Codes: `ACCESS` (kept free for access to equipment in an adjacent slot), `CONTAM` (contaminated), `DAMAGE` (damaged cell guide or cones), `LOST` (blocked by oversize elsewhere), `RESRVD` (reserved for a later port). C108 optional text. | Required when blocked. Not for cargo info. §5.3.2. See Q-BLK-1. |
| `RFF` 00230 | Equipment that blocks this slot | `EQ` + equipment id exactly as in that unit's `EQD` C237.8260. | Required if blocked by equipment in another location (lost slot). |
| `CNT` 00520 | Units in location | C270: 6069 = **8** (total pieces), 6066 = number of SG7 in this location. | Last segment of the SG6 instance. |

Location semantics: a full BAPLIE lists all **occupied** and all **blocked** locations; a location not listed is *not* thereby free (stowage instructions such as MOVINS decide that) (§5.3).

### 3.3 Equipment group (SG7)

**`EQD` 00250** — one unit of cargo/equipment that needs its own move or stays on board.

| Element | Rule |
|---|---|
| 8053 qualifier | `CN` container, `BB` breakbulk, `BL` blocks (lashing/fixing material for breakbulk), `CH` chassis, `TE` trailer, `DPL` on-board equipment (stays on board). |
| C237.8260 (R) id | ISO 6346 id (1131 `6346`, 3055 `5`); unknown yet → `TBNx` (1131 `TBN`, no 3055); non-ISO → `CNID` (no 3055); breakbulk/blocks → `BBID` = POL UN/LOCODE + 5 digits (e.g. `DEHAM00001`). Every unit on board has a unique id. §5.4.8: no marking → `NONE`+sequence; digits-only marking may get prefix `NONE`. |
| C224.8155 (D) size/type | Required for containers and supporting equipment; not for breakbulk/blocks; optional for on-board equipment. 4-char ISO 6346 code; only first two chars mandatory, chars 3–4 may be `%%` when unknown. Full code → 1131 `6346` + 3055 `5`; partial → 1131 `6346` only. Must match the marking on the unit. Do not use 8154. |
| 8169 (D) | Full/empty: **4** empty, **5** full; required for containers and supporting equipment. |

**`NAD` 00260** (max 9) — parties of the unit. Required for all equipment except on-board equipment. **`CF`** container operator / booking party: always. **`GF`** slot owner (VSA partner): required if different from the booking party. Code from `LINES` list, agency 306 (§5.8.2, §5.9).

**`MEA` 00270** (max 9) — all with 6311 = `AAE`.

| 6313 (attribute) | Meaning | Unit | Notes |
|---|---|---|---|
| `AET` | Gross weight, verification **undefined** | KGM | |
| `VGM` | Gross mass **verified** (SOLAS) | KGM | §5.11.1 |
| `T` | Tare | KGM | |
| `BRK` | Max allowable stacking weight; 6321: 5 ≥ (presumed), 6 >, 12 true value | KGM | Required if < 192 t (§5.4.10) |
| `BRJ` | Vertical centre of gravity (breakbulk) | CMT | Height above breakbulk's bottom layer |
| `AAO` humidity, `AAS` air flow, `ZO` oxygen, `BRL` CO₂ | Controlled atmosphere | P1, MQH | §5.7.2. See Q-MEA-1/2 |

**`HAN` 00280** (max 99) — handling/stowage requirement: C524.4079 code **from SMDG `HANDLING` list only** (never UN/CEFACT codes), 1131 `HANDLING`, 3055 306; 4078 optional free text. `ZZZ` + text if no code fits. No FTX for handling (§5.2.3). Examples of codes referenced in the MIG: `OND`, `STP`, `RFF`, `DAC`, `ATH`, `GAP`, `NGP`, `DFC`, `ZZZ` (see §6.3 for the current list).

**`DIM` 00290** (max 9) — C211: 6411 unit (`CMT` or `MMT`) then length : width : height positions (6168 : 6140 : 6008).

| 6145 | Meaning | Value goes in | Ref |
|---|---|---|---|
| 1 | Gross dimensions of breakbulk | L:W:H | §5.5 |
| 5 / 6 | Out-of-gauge **front / back** | length | §5.4.6 |
| 7 / 8 | Out-of-gauge **right / left** | width | §5.4.6. See Q-DIM-3 |
| 13 | Out-of-gauge **height** (above *actual* equipment height) | height | §5.4.6 |
| 10 | Actual external length when it differs from size type | length | §5.4.2 |
| 17 | Total height of a bundle | height | §5.4.7 |
| 18 | Fixed non-standard height | height | §5.4.4 |
| 19 | Height with folded end walls | height | §5.4.4 |
| 20 | Actual height with extendable end walls | height | §5.4.4 |
| 21 | Floor height of supporting equipment | height | §5.4.5 |
| 22 / 23 | Non-standard width at **corner posts** / of **body** | width | §5.4.3 (22 alone if body ≤ corner-post width) |

Rule: no DIM for equipment fully described by its ISO size type; all over-dimensions are relative to the actual dimensions of the unit (§5.4, §5.4.6). See Q-DIM-1/2.

**`RFF` 00300** (max 9):

| 1153 | Use |
|---|---|
| `EQ` | Supporting equipment → id of the breakbulk it carries (required) |
| `AWN` | Breakbulk → stowage location (`BBBRRTT`) taking part of its mass (required, one per location) |
| `SQ` | Sequence of units in one location, **1 = bottommost** (required when several unbundled units share a location, §5.3.3) |
| `BN` | Booking number of the container operator (always when sent) |
| `CN` | Carrier's reference (slot owner / carrier if different from operator) |
| `ALF` | DG exception authorisation number (listed in value table only) |

**`GDS` 00310** (max 99) — C703: first 2 digits of the HS code, 1131 `HS`, 3055 `1`.

**`FTX` 00320** (max 9) — supplementary text; `AAY` certification statement is used for **VGM documentation** (§3.8). Not for handling.

**`LOC` 00340** (SG8, max 9) — places along the unit's route. Qualifiers: **9** place of loading, **11** place of discharge, 64/68/70/97 optional discharge ports, **65** final port/place of discharge, 76 original port of loading, **83** place of delivery (on-carriage), 198 original location. UN/LOCODE in 3225; SMDG terminal in C519 (`TERMINALS`/306) when several terminals. See Q-LOC-3.

**`TSR` 00350** — block-stow discharge priority: C537.4219 numeric (1 = highest, up to 3 digits), 1131 `PRI`, 3055 `ZZZ` (4.4). §5.10.

**`TDT` 00360** — on-carriage: 8051 = **30**; C220.8067: 1 sea, 2 rail, 3 road, 8 inland waterway; optional carrier (C040), means (C222), voyage (8028).

### 3.4 Temperature (SG9)

| Seg | Rules |
|---|---|
| `TMP` 00380 | 6245 = **2** (transport temperature). C239 (D): 6246 value, 6411 `CEL`/`FAH`. Omit C239 when only a range is given or the setting is unknown. `-999` `CEL` = plugged in, setting unknown. Decimal point `.`; digit on both sides of it; no group separators; positive `+` must be released `?+`. Advice: in time-dependent control send the first instance without C239. §5.7. See Q-TMP-1. |
| `RNG` 00390 | 6167 = **5**; C280: 6411 `CEL`/`FAH`, min 6162, max 6152 (same remarks as TMP for number format). |
| `DTM` 00400 | 194 start date/time (203 or 303). Required on the 2nd and later TMP instance. Receivers need not process 2nd+ instances; the 1st is then the default (§5.7.1). |

Passive-vent settings are **not** MEA; use `HAN` ventilation codes (§5.7.2).

### 3.5 Attached equipment (SG10)

`EQA` 00420: 8053 `CN` / `CH` / `RG` (reefer generator); C237: ISO id (1131 `6346`, 3055 `5`) or marking `EQID`. `NAD` 00430 (CF only, operator of the attached unit; normally ignored). Used for **bundles** of folded flat racks: topmost rack = `EQD`, the others `EQA`; weight and `DIM+17` apply to the whole bundle; `CNT` counts bundles (§5.4.7).

### 3.6 Dangerous goods (SG11)

| Seg | Rules |
|---|---|
| `DGS` 00450 | 8273 (R): **IMD** IMDG Code, **CFR** US CFR 49 (e.g. combustible liquids). C205 (R): 8351 class (IMD: IMDG chapter-2 class, e.g. `2.1`, `3`; CFR: `COMB`); 8078 (D) for CFR only = leading `NA`; 8092 (R) IMDG amendment version (examples `35-10`, `36-12`). C234 (R): 7124 UN number (CFR: 4 digits, `NA` in 8078). C223 (O): 7106 flashpoint (n3) + 6411 `CEL`/`FAH`. 8339 packing group 1/2/3. 8364 EmS. 8410 MFAG. C236 (D): required for subsidiary risks: primary class repeated, then subsidiary 1, 2. |
| `ATT` 00460 | 9017 = **26** (hazard identification). C955.9021 type, 1131 `DGATT`, 3055 306. C956 (max 5 repeats): 9019 code, 1131 list, 3055 agency, 9018 text. Types: `AGR` aggregate state (`DGAGR`: G, L, S, XA, XS); `BNR` DG booking ref (1131 `BNR`); `HAZ` special hazard (`DGHAZ`: `FLVAP`, `P`); `PSN` proper shipping name (9018, required); `QTY` special quantity (`DGQTY`: `TLQ`, `TEQ`); `SEG` IMDG 7.2.1.7.2 segregation group (code like `.1`, 1131 `IMDG`, 3055 54, 9018 optional name); `TNM` technical name (9018, required); `UNX` UN-number variant from the Exis CVL (1131 `CVL`, 3055 399). Current DGATT list adds `RZD` risk zone data. |
| `MEA` 00470 | 6311 `AAE`; 6313: `AAA` net weight, `AAB` gross weight of item, `AAF` net-net (explosives/LQ without packing), `AFN` net explosive weight, `AEN`/`AEO`/`AFO` radioactive; unit KGM, GRM, TNE, NMB, BQL, GBQ, TBQ, 4N, CUR, P1. Either 6314 value **or** min/max range. |
| `FTX` 00480 | `AAC` DG additional info — supplementary only, no key data. |
| `CTA`/`COM` 00500/00510 | 3139: `HG` DG contact, `HE` emergency contact, `BO` after-hours, `WI` alternate. COM (R): address with `(A)` for `@`; means AH, AJ, AL, AV, EM, FX, MA, TE. |

Several SG11 instances = several hazards of one unit; together they define its stowage/segregation requirements (§5.6). Do not carry DG key data in FTX/HAN.

### 3.7 Parties and operators (§5.8, §5.9)

| Who | Where | Rule |
|---|---|---|
| Vessel operator | `TDT` C040 | Always; `LINES`/306. |
| Message sender function | `NAD` 00080 (`WZ`, `CA`, `CG`) | Optional. |
| Booking party / container operator | `NAD+CF` 00260 | Always, per equipment. |
| Slot owner (VSA partner) | `NAD+GF` 00260 | Only when different from `CF`. |
| Booking refs | `RFF+BN` (booking party), `RFF+CN` (slot owner, or vessel operator if no VSA) | §5.9. |

### 3.8 VGM (§5.11)

- Optional, by agreement between partners.
- Verified mass: `MEA+AAE+VGM+KGM:<kg>`. Not verified or status unknown: `MEA+AAE+AET+KGM:<kg>`. (`VGM` as 6313 exists from directory D.15B; BAPLIE 3.1 uses it under D.13B — the 3.1 change.)
- Evidence: `FTX+AAY++<code>:VGM:306+<c108 elements>`, codes `SHP`, `SM1`, `SM2`, `DRF` (SMDG `VGM` list). C108.4440.1 is mandatory by directory — send `NT` if no value.

| Code | 4440.1 | .2 | .3 | .4 | .5 |
|---|---|---|---|---|---|
| `SHP` | party name/address | responsible person (incl. function, department) | EDI signature | verification method | verification date |
| `DRF` | date/time (fmt 303) | party holding the documents | communication contact | document id | verification method |
| `SM1` | date/time (fmt 303) | weighing party + contact address | responsible person | EDI signature | ISO 3166 state whose rules applied |
| `SM2` | date/time (fmt 303) | party that calculated the mass + contact address | responsible person | EDI signature | ISO 3166 state |

Source: MIG Table 1 (p. 136, a rotated image in the PDF), verified from the rendered page image. Format 303 = `CCYYMMDDHHMMZZZ` (e.g. `201606211600UTC`).

---

## 4. Positions: `LOC+147` format

- 7 digits `BBBRRTT`, zero-padded (§4.4 pos 00210, §5.3.1). Qualifiers: C517 `:9711:5` (ISO 9711, agency ISO).
- Bay **odd** = 20' location, **even** = 40'/45' spanning two odd bays — domain convention in README §8.1; the MIG itself only cites ISO 9711 and gives the format (§5.3.1). See Q-LOC-4.
- Tier: ISO 9711 on-deck tiers start at `82`, rising by 2. For vessels with ≥ 10 on-deck tiers use SMDG Recommendation #1: on-deck numbering starts at **`72`** to avoid three-digit tiers (§5.3.1, Why-BAPLIE-3 p. 6). Existing vessels unchanged.
- RoRo/other vessels: 9 digits `DDBBBRRTT`, `STOLOC`/87 (pos 00210).
- Several units in one location (empty flats, half-height containers, bundles): one SG7 each, ordered by `RFF+SQ` (1 = bottom) (§5.3.3).
- Breakbulk: `RFF+AWN` lists every location carrying its mass; supporting equipment lists the breakbulk with `RFF+EQ`; each carrying location is assumed to take an equal share (§5.5 notes). See Q-BRK-1.

---

## 5. Blocked locations (§5.3.2)

`LOC+147` + `FTX+AGW++<code>:BLOCKING:306[+text]` + optional `RFF+EQ:<blocking unit id>` + `CNT+8:0`. No `EQD`. Reasons: lost slot (oversize elsewhere; RFF to the unit responsible), access, contamination, damage, reservation for a later port.

---

## 6. Code lists

### 6.1 Owned by others

| Element | List | Agency |
|---|---|---|
| `LOC` locations | UN/LOCODE (UN/ECE Rec. 16) | – |
| Stowage position | ISO 9711 | ISO (5) |
| Container id/size-type | ISO 6346 | ISO (5) |
| Vessel id | IMO number | Lloyd's Register (11) |
| Call sign | ITU | 296 |
| Transport mode | UN/ECE Rec. 19 | – |
| Units | UN/ECE Rec. 20 | – |
| Commodity | Harmonized System, 2 digits | CCC (1) |
| DG | IMDG Code (class, segregation groups ch. 7.2.1.7.2) | IMO (54) |
| UN-number variants | CVL (Exis/NCB Hazcheck) | Exis (399) |

### 6.2 SMDG (agency 306)

| 1131 | Used in | Content | Source workbook |
|---|---|---|---|
| `LINES` | `NAD`, `TDT` C040 | Master liner codes | liner list |
| `TERMINALS` | `LOC` C519, `NAD+WZ` | Terminal facility codes (child of UN/LOCODE) | terminal list |
| `BLOCKING` | `FTX+AGW` | `ACCESS`, `CONTAM`, `DAMAGE`, `LOST`, `RESRVD` (MIG list) | **superseded**, see Q-BLK-1 |
| `HANDLING` | `HAN` | Handling instructions | HANDLING sheet |
| `DGATT`, `DGAGR`, `DGHAZ`, `DGQTY` | `ATT` | DG attribute types / details | `SMDG-CODES-FOR-DGS-ATT-v20210319` |
| `VGM` | `FTX+AAY` | `SHP`, `DRF`, `SM1`, `SM2` | `SMDG-CODES-VGM-INFORMATIONv201606` |

### 6.3 Post-MIG changes seen in the downloaded workbooks (informational)

- **STOWLOC** (v2021-06-25, "corrected"): 3-letter codes (`LST`, `ACC`, `CTM`, `DMD`, `RVD`, door/reefer direction, `GAP`/`NGP`, `STP`, …) with a note "delete codes from former code list BLOCKING". Its examples use `FTX+AGW++LST:STOWLOC:306` and also an `ATT+28+…:STLATT` form not present in MIG 3.1.1. The MIG's own §5.12 example already shows `LOST:STOWLOC:306`.
- **HANDLING / ATTRIBUTES / STOWINS** combined workbook (v2026-11-30): HANDLING includes `OND`, `UND`, `RFF`, `RFA`, `DAC`, `ATH`, `GAP`, `NGP`, `STP`, `DFC`, …; ATTRIBUTES (property/status) and STOWINS (stowage restrictions) are separate lists. The workbook's BAPLIE 3.x examples use `FTX+ACF++FLX:ATTRIBUTES:306` and `HAN+OND`. BAPLIE 3.1.1 itself defines only `HANDLING` for `HAN`. See Q-ATT-2.
- **DGATT**: adds `RZD` (risk zone data), 2021.

---

## 7. Differences from 2.x worth knowing for the parser

Source: MIG §3.3.3 (changes vs 2.1.1) and Why-BAPLIE-3. Cells saying "not described" are not covered by the 3.1.1 MIG; verify against the 2.x MIGs (v0.1 M2 scope) before relying on them.

| Topic | 2.x | 3.x | Parser impact |
|---|---|---|---|
| Per-cargo data | Weight, POL/POD, operator, DG, dimensions, temperature attached to the **position** | Attached to **equipment** (SG7); a position holds 0..9 units | Model `Equipment[]` per `StowageLocation`; never flatten to one box per slot. |
| Multiple units | One unit per location | Several (flats, bundles, half-height, breakbulk + supports); order by `RFF+SQ` | Preserve order; use `CNT` to cross-check. |
| Message type | not described in the 3.1.1 MIG | `BGM`: 658/659, `LOADONLY`/`SINGLEOP`, 29/38 | Fill `meta.messageType`. |
| Max locations | 9 999 | 99 999 | No small fixed limits. |
| Blocked slots | not described in the 3.1.1 MIG | `FTX+AGW` + `BLOCKING` code + `RFF+EQ` | `status: "blocked"`, `blockReason`. |
| Handling | `FTX` | `HAN` + `HANDLING` list | Map to `handling[]`; FTX is text only. |
| DG | Basic `DGS` | `DGS` + `ATT` (PSN, SEG, QTY, HAZ, UNX…), `MEA`, `FTX`, `CTA`/`COM`; CFR49 | Rich `DangerousGood`; several per unit. |
| Dimensions | not described in the 3.1.1 MIG (3.x adds new qualifiers) | `DIM` also for non-standard length/width/height, floor height, bundle height | Distinguish OOG (5–8, 13) from equipment dimensions (10, 17–23). |
| Bundles/attached | – (new in 3) | `EQA` group | New group. |
| Reefer | single temperature per position (position-level data) | `TMP` group repeated with `DTM`, `RNG`; atmosphere via `MEA` | Time series possible; first instance is default. |
| Ports | In position record | `LOC` 9/11/64/65/76/83/97/198 with `TSR`/`TDT` | Parse discharge alternatives and on-carriage. |
| Header | less detail about sender function and related messages | `TDT` carries vessel operator, IMO/call sign, discharge voyage; `RFF+VON` loading voyage; `LOC+5/61` with `DTM`; `NAD` sender function | |
| Operator | One | `NAD+CF` booking party, `NAD+GF` slot owner, vessel operator in `TDT` | Map to `operator` + extension for slot owner. |
| Equipment id | not described in the 3.1.1 MIG | `TBNx`, `CNID`, `BBID` kinds; `NONE` prefix; `%%` in size type | `idKind`: iso6346 / non-iso / missing; partial size types. |
| VGM (3.1) | gross weight only (`MEA+WT`, README §8.4; not in the 3.1.1 MIG) | `MEA+AAE+VGM` vs `AET`; `FTX+AAY` evidence | `weights.vgmKg` vs `grossKg`. |
| Max stack weight | not described in the 3.1.1 MIG | `MEA+AAE+BRK` with significance 5/6/12 | Extension field. |
| Version tag | `SMDG2x` (README §10.2) | `SMDG31`; directory D.13B | Detect via `UNH` S009. |

Version history of v3 (§3.3): 3.0.1/3.0.2 (CO₂ code fix, non-ISO ids per SMDG Rec. #2, `%%` size types, 1131/3055 usage changes); **3.1** adds VGM; **3.1.1** is editorial only.
