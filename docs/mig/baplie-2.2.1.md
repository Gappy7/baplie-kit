# BAPLIE 2.2.1 — condensed implementation spec

Condensed from the **SMDG User Manual (Implementation Guide) "BAPLIE" version 2.2.1**, UN/EDIFACT D.95B, dated 06/2016 (version note: released April 2016), file `Baplie221-03.pdf` from smdg.org. Own wording and tables; the PDF is © SMDG and is not in this repo.

**References.** `ch.n` = manual chapter. `p. n` = the manual's printed page number ("Page : n"; PDF page = printed page + 10 for ch. 4–8). Ch. 4 "Description" (pp. 1–33) is the per-segment reference; ch. 5 holds the guidelines and examples (break-bulk, VGM); ch. 7 is the structure diagram (an image, read from a rendered page); ch. 8 is the D.95B segment directory. Points the manual leaves open or contradicts are in [`open-questions.md`](open-questions.md) as `Q-V2-…` and are **not** resolved here.

Usage indicators (ch. 2, p. v): **M** mandatory, **R** required (conditional in the directory, but must be sent), **D** dependent (condition given in the text), **A** recommended, **O** optional, **X** not used. Elements not described in ch. 4 are not used unless agreed. Codes and qualifiers not described should not be used without a specific agreement.

---

## 1. Identification and envelope

| Item | Rule | Ref |
|---|---|---|
| Interchange | `UNB`…`UNZ`, one message per interchange in all examples. Syntax always `UNOA`, version `2`. | p. 1 |
| `UNB` | S002 sender, S003 recipient (codes agreed between partners); S004 date `n6` (`YYMMDD`) : time `n4`; 0020 control ref (an..14). **0032 (A)** communications agreement id = code of the vessel's line (BIC, SCAC or agreed), so the receiver can route even when the sender is a terminal. | p. 1 |
| `UNA`, release character, line breaks | **Not mentioned** in the manual (only `UNT` says its count excludes `UNA`). ISO 9735 defaults apply. | p. 32, Q-V2-SYN-1 |
| `UNH` S009 | `BAPLIE` : `D` : `95B` : `UN` : 0057 (R) association code **`SMDG22`** for this manual. | p. 2, Q-V2-VER-1 |
| `UNT` | 0074 = segments from `UNH` to `UNT` inclusive (excludes `UNA`, `UNB`, `UNZ`); 0062 equals `UNH`. | p. 32 |
| `UNZ` | 0036 message count; 0020 equals `UNB`. | p. 33 |
| Scope | One vessel/voyage. **All occupied** stowage locations; empty locations are not sent although the message could carry them. By agreement, only containers handled in that port ("exports only") may be sent to a central planner. | ch. 2, p. v |
| Max stowage locations | grp2 `C99999` in ch. 4 (p. 13); the ch. 7 diagram says `C9999`. | Q-V2-STR-1 |
| Versions | D.95B directory and code list. 2.0.7 (1995), 2.1 (2000, terminal of POD in grp2 `LOC`), 2.1.1 (2007, real booking/B/L numbers in `RFF`, IMO number in `TDT`), 2.2 (June 2015, VGM), 2.2.1 (April 2016, `FTX+AAY` VGM documentation). Features above 2.0.7 need bilateral agreement. | ch. 3, p. vii |

---

## 2. Message structure (segment group tree)

From ch. 4 group headers and segment pages (MIG usage) and the ch. 7 diagram (p. 48, an image, read from the rendered page; it shows directory status and is captioned "BAPLIE 2.1"). Indentation = nesting. Columns: directory status in ch. 7 / MIG usage in ch. 4, max repetition, page.

```
UNB                                   M        1        p. 1
UNH                                   M        1        p. 2
BGM                                   M        1        p. 3
DTM                                   M        1        p. 4    137 message date
RFF                                   C / X    1        p. 5    "not to be used"
NAD                                   C / X    9        p. 6    "not to be used"
grp1 TDT-LOC-DTM-RFF-FTX              M        1        p. 7
  TDT                                 M        1        p. 7
  LOC                                 M        9        p. 9
  DTM                                 M        99       p. 10
  RFF                                 C        1        p. 11   VON
  FTX                                 C / X    1        p. 12   "no use at this moment"
grp2 LOC-GID-GDS-FTX-MEA-DIM-TMP-RNG-LOC-RFF-grp3-grp4
                                      C        99999    p. 13   one per occupied cell (ch. 7: 9999)
  LOC                                 M        1        p. 13   147 stowage cell
  GID                                 C        1        p. 14
  GDS                                 C        9        p. 15
  FTX                                 C        9        p. 16
  MEA                                 M        9        p. 18
  DIM                                 C        9        p. 19
  TMP                                 C        1        p. 20
  RNG                                 C        1        p. 21
  LOC                                 C        9        p. 22   ports of the cargo
  RFF                                 M        9        p. 24
  grp3 EQD-EQA-NAD                    C        9        p. 25
    EQD                               M        1        p. 25
    EQA                               C        9        p. 27
    NAD                               C        1        p. 28
  grp4 DGS-FTX                        C        999      p. 29
    DGS                               M        1        p. 29
    FTX                               C        1        p. 31
UNT                                   M        1        p. 32
UNZ                                   M        1        p. 33
```

Parser-relevant structure facts:

- **No `UNS`, no `CNT`.** Header and detail are not split by a service segment. A new grp2 starts at every `LOC` whose 3227 is **`147`**; grp1 `LOC` uses 5/61, the second grp2 `LOC` uses port qualifiers (9, 11, 13, …). The grammar therefore needs the **qualifier** to tell the three `LOC` positions apart; the tag alone is not enough.
- **Cargo data hangs on the cell (grp2)**, not on the equipment: weight, dimensions, temperature, ports, references and DG are siblings of `EQD`, not children. grp3 is "C9" by directory but in practice one `EQD` per grp2.
- **One unit per grp2.** Several units in one cell (unbundled flats, two half-height containers, break-bulk pieces, sandwich stow) are sent as **repeated grp2 with the same `LOC+147`** (pp. 13, 35). A bundle may instead be one grp2 with the leading unit in `EQD` and the others in `EQA`, the `MEA` holding the total weight (p. 13, p. 27). No sequence indicator exists (Q-V2-STR-3).
- `RFF` in grp2 is **M**: ordinary containers carry the dummy `RFF+BM:1` (p. 24, all ch. 5 examples).
- `MEA` in grp2 is **M**: break-bulk follow-on cells carry a dummy `MEA+WT++KGM:0` (p. 36).

---

## 3. Segments

Only elements the manual describes. Qualifier lists are those allowed in BAPLIE 2.2.1, not the full D.95B list.

### 3.1 Service and heading

| Seg (page) | Purpose | Key elements and qualifiers | Notes |
|---|---|---|---|
| `BGM` p. 3 | Message id and function | C002 **not used** (form `BGM++<ref>+<func>`). 1004 (R) document number from the sender's application. 1225 (R): **9** original, 2 add, 3 delete, 4 change, 5 replace, 22 final. | Only 9 "in principle"; others need agreement. No full/partial indicator (Q-V2-BGM-1). |
| `DTM` p. 4 | Message date | C507: **137**; formats **101** `YYMMDD`, **201** `YYMMDDHHMM`, **301** `YYMMDDHHMMZZZ` (zone e.g. `GMT`). | Two-digit years (Q-V2-DTM-1). |
| `TDT` p. 7 | Vessel, operator, voyage | 8051 = **20**. 8028 (R) **discharge voyage number** of the operating carrier (trade route may be included). C040 (R) carrier: 3127 code, 1131 **172**, 3055 **20** BIC / **166** SCAC / **ZZZ**. C222 (R) vessel: 8213 id, 1131 **146** IMO/Lloyd's (3055 **11**) or **103** call sign or **ZZZ** (mutual or IMO, 3055 `ZZZ`); 8212 name (R); 8453 nationality ISO 3166 (O). | Form `TDT+20+<voy>+++<carrier>:172:<agency>+++<id>:<1131>:<3055>:<name>`. Q-V2-TDT-1. |
| `LOC` p. 9 | Port context | 3227: **5** place of departure (sender's port), **61** next port of call. C517: UN/LOCODE (5 chars, Rec. 16), 1131 **139**, 3055 **6** UN/ECE or **112** US Census. C519 country (162/5) and C553 state (163) only when no UN/LOCODE. | M9. |
| `DTM` p. 10 | Port times | **178** ATA at sender's port, **132** ETA next port, **133** ETD sender's port, **136** ATD sender's port; local time; formats 101/201/301. | M99, at least one. |
| `RFF` p. 11 | Loading voyage | **`VON`** + number, only if different from the `TDT` voyage. | C1. |

### 3.2 Stowage cell (grp2)

| Seg (page) | Purpose | Key elements | Notes |
|---|---|---|---|
| `LOC` p. 13 | Stowage cell | 3227 = **147**. C517.3225 (R): ISO **`BBBRRTT`** (bay zero-padded to 3), Ro/Ro **`DDBBBRRTT`**, or agreed non-ISO; 1131 not used; 3055 (R) **5** ISO, **87** Ro/Ro (carrier), **ZZZ** non-ISO. Form `LOC+147+0340210::5`. | §4 of this doc. |
| `GID` p. 14 | Non-containerised cargo | C213: 7224 number of packages (Ro/Ro: `1`), 7065 package type. Form `GID++<n>:<type>`. | O. |
| `GDS` p. 15 | Nature of cargo | C703.7085: codes agreed; HS chapter codes recommended (01 live animals, 06 plants, 09 coffee, 10 wheat, 12 hay, 22 malt, 24 tobacco, 41 hides, 44 timber, 48 waste paper, 49 newsprint, 52 cotton, 68 stone, 72 iron scrap). | |
| `FTX` p. 16 | Remarks, handling, VGM evidence | 4451: **AAA** goods description (max 20 chars), **HAN** handling, **CLR** loading remarks, **SIN** special instructions, **AAI** general information, **AAY** certification (VGM), **ZZZ** mutual. C107.4441 only for `AAY` (SMDG `VGM` code). C108: 4440.1 (M) text or code; 4440.2–.5 only for `AAY`. Form `FTX+<q>+++<text>` (no C107) or `FTX+AAY++<code>+<c108>`. | "Not generally machine processable"; use by agreement. Code tables below. |
| `MEA` p. 18 | Gross mass | **6311** = **`WT`** gross mass not confirmed as verified, or **`VGM`** verified gross mass. C502 not used. C174: 6411 **KGM** (preferred) or **LBR**; 6314 (R) value, no decimals, **including tare**. Form `MEA+WT++KGM:<n>` / `MEA+VGM++KGM:<n>`. | M9. Q-V2-MEA-1. |
| `DIM` p. 19 | Dimensions | 6145: **1** gross dimensions (break-bulk); **5** over-length front, **6** over-length back, **7** over-width right, **8** over-width left, **9** over-height; **10** external dimensions of non-ISO equipment. C211: 6411 **CMT** (preferred) or **INH**; 6168 length : 6140 width : 6008 height (D, as qualified). | Only for break-bulk, odd-sized cargo, non-ISO equipment. Q-V2-DIM-1. |
| `TMP` p. 20 | Reefer set point | 6245 = **2**. C239: 6246 (R) value, 6411 (R) **CEL** (preferred) or **FAH**. | Absent for dry reefers (§3.4). |
| `RNG` p. 21 | Reefer range | 6167 = **4** ("quantity range"). C280: 6411 CEL/FAH, 6162 min, 6152 max. | Independent of `TMP`. Q-V2-TMP-1. |
| `LOC` p. 22 | Ports of the cargo | 3227: **9** POL, **11** POD, **13** transshipment, **64/68/70** 1st/2nd/3rd optional POD, **76** original POL, **83** place of delivery (final destination or double-stack train destination), **97** optional POD (`XXOPT`), **152** next port of discharge. C517: code (R), 1131 139 (O), 3055 6/112/**ZZZ** optional ports (O). C519 (O): SMDG terminal code, 1131 **`TER`**, 3055 **306**. | At least POL and POD. Others by agreement. Q-V2-LOC-1/2. |
| `RFF` p. 24 | References | 1153: **BM** B/L, **BN** booking, **ET** leading stowage cell of break-bulk / odd-sized cargo, **ZZZ** mutual. 1154 (R): for BM/BN/ZZZ dummy **`1`** or the real number (agreed); for ET the leading cell `BBBRRTT`. Forms `RFF+BM:1`, `RFF+ET:0120006`. | M9. Q-V2-STR-4. |

**FTX code tables (p. 16–17).** None carries a code-list qualifier; the codes are part of the manual, not an SMDG code list.

| 4451 | Codes |
|---|---|
| `SIN` | `SWS` sandwich stow (break-bulk); ventilation `CLS` closed, `QUA` ¼, `HLF` 2/4, `THR` ¾, `FLL` full open, `050` 50 m³/h flow (pattern implies other values). |
| `HAN` | `AB` away from boiler, `OD` on deck, `TS` top stowage, `UD` under deck, `UT` under deck top, `UW` under waterline, `OT` on deck top, `EO` except on deck top, `OP` on deck protected, `KC` keep cool, `AL` away from living quarters, `BC` block stowage, `AF` away from foodstuffs, `NO` not over-stow, `FC` floating crane, `OS` over-side delivery, `OQ` over-side by quay crane, `SM` shore-side by mobile crane. |
| `CLR` | `BD` bundled, `DM` damaged empty, `SW` sweeper, `ER` escort required, `DR` dry reefer, `HT` hangertainer, `DO` doors open, `MB` mailbox, `ND` door removed. |
| `AAY` | `SHP`, `SM1`, `SM2`, `DRF` (SMDG `VGM` list); see §3.8. |

### 3.3 Equipment group (grp3)

**`EQD` p. 25.**

| Element | Rule |
|---|---|
| 8053 | **CN** container, **BB** break-bulk, **TE** trailer, **ZZZ** Ro/Ro or other. |
| C237.8260 (R) | Container: one continuous string, prefix + number, no space (`SCXU 2387653` → `SCXU2387653`); treated as text, alphanumeric check digits allowed. Break-bulk: agreed reference (§3.6 for the ch. 5 format). Ro/Ro: equipment id. 1131/3055 not used: **no way to declare an id non-ISO**. |
| C224.8155 (D) | ISO 6346 size-type, 4 chars; blank for break-bulk. Placeholders by agreement: `9999` nothing known, `4999`/`2999` length 40/20 only, `4299`/`2299` length + 8'6", `4099`/`2099` length + 8'0". |
| 8077 | Not used. |
| 8249 (O) | Equipment status: 1 continental, 2 export, 3 import, 4 remain on board, 5 shifter, 6 transshipment, 7 hot delivery, 8 MLB, 9 MCB, 10 Canada bound, 11 direct delivery, 12 bond, 13 transship to other vessel, 14 to other pier, 15 rail, 16 road, 17 barge, 18 temporary stowage, 19 urgent unpacking, 20 sea & air. |
| 8169 (D) | **5** full, **4** empty; blank for break-bulk. Flats carrying break-bulk are **empty**. |

Form: `EQD+CN+<id>+<size-type>++<status>+<full/empty>`, usually `EQD+CN+<id>+<size-type>+++5`.

**`EQA` p. 27** (C9). 8053 **RG** reefer generator, **CN** container, **CH** chassis; C237.8260 (R) unit number. Used for attached equipment and for units stowed in the same cell with a leading `EQD` unit (platforms, collapsible flats, chassis). Bundle example: leading (lowest) platform in `EQD`, four others in `EQA`; `MEA` carries total weight; EQA order "may" give stowage sequence by agreement; **no bundle indicator** (an `FTX+CLR+++BD` remark is available).

**`NAD` p. 28** (C1). 3035 = **CA** carrier of the cargo/equipment. C082: 3039 code (M), 1131 **172**, 3055 **20**/**166**/**ZZZ**. Use the vessel operator's codes in consortia. Form `NAD+CA+<code>:172:<agency>`.

### 3.4 Temperature

- `TMP+2+<value>:<unit>` and/or `RNG+4+<unit>:<min>:<max>`; neither depends on the other (p. 21).
- Number format (p. 20): field is n3, but sign and decimal mark are allowed and not counted (ISO 9735 §10). Tenths separated by a decimal point; negative values prefixed `-`. Manual examples: `-18.5`, `-02.5`, `004`, `04.5`. Leading zeros are allowed. Same rules for `RNG` and `DGS` flashpoint.
- **Dry reefer** (non-running reefer, empty or with ordinary cargo): **no `TMP`**. The reefer is recognised from the size-type; absence of `TMP` means not running (p. 20). `FTX+CLR+++DR` can add the remark.

### 3.5 Attached equipment and multi-unit cells

See `EQA` above and §2 facts. Two half-height containers in one cell → grp2 sent twice with the same `LOC+147` (p. 13). Unbundled flats in one cell → one grp2 each, same `LOC+147`. Bundled flats → leading unit in `EQD` + `EQA` (or, alternatively, duplicated `LOC` with an `FTX` comment) (p. 13).

### 3.6 Break-bulk (ch. 5.1, pp. 35–41)

- One grp2 **per piece per cell** used by the piece. The piece's data (FTX description, `MEA` weight, `DIM+1` gross dimensions, ports, `NAD`) sits in the grp2 of the **leading stowage position** = the first relevant position in the message.
- Every grp2 of the piece carries `RFF+ET:<leading cell>` and `EQD+BB+<break-bulk ref>`; follow-on cells carry `MEA+WT++KGM:0` as a dummy.
- Reference format: prose says `BB` + POL UN/LOCODE + 5 digits (`BBDEHAM00001`); all examples use `DEHAM00001` (Q-V2-EQD-1). Generated by the party inserting the piece; never changed on re-stow.
- Supporting flats/platforms are sent as ordinary containers (own grp2, `RFF+BM:1`, `EQD+CN`, empty). Sandwich stow → separate grp2 for each piece of equipment, `FTX+SIN` remarks optional.

### 3.7 Dangerous goods (grp4, pp. 29–31)

| Seg | Rules |
|---|---|
| `DGS` | 8273 (R) **IMD**. C205: 8351 (M) IMDG class (`1.2`, `8`), 8078 (O) IMDG Code **page number** (English edition). C234.7124 (O) UN number (n4). C223 (O): 7106 flashpoint (n3, sign/decimal rules as `TMP`; lowest flashpoint if several) + 6411 CEL/FAH. 8339 (O) packing group. 8364 (O) EmS (an..6). 8410 (O) MFAG. 8126 not used. C235 (O) hazard identification number upper part : substance number lower part. C236 (O) up to 3 label markings (subsidiary risk labels: 1, 2.1, 2.2, 2.3, 3, 4.1, 4.2, 4.3, 5.1, 6.1, 8). Use by agreement. |
| `FTX` | 4451 **AAC** additional info or **AAD** technical/proper shipping name. C108: 4440.1 (M) description (send `NIL` if none but .2/.3 are given), 4440.2 (O) **net weight in kg**, 4440.3 (O) DG reference of the central planner. C1 per `DGS`. Form `FTX+AAD+++<name>:<net kg>:<ref>`. |

One grp4 per hazardous substance in the unit (C999).

### 3.8 Parties and operators

| Who | Where | Rule |
|---|---|---|
| Vessel's line (routing) | `UNB` 0032 | Recommended. |
| Operating carrier | `TDT` C040 | Required; BIC/SCAC/agreed code. |
| Carrier of the cargo / equipment | grp3 `NAD+CA` | One per unit; consortium: vessel operator's codes. |
| Header parties | `NAD` (header) | Not used. |

### 3.9 VGM (ch. 5.2, pp. 42–45)

- Optional; needs agreement between partners.
- **Verified**: `MEA+VGM++KGM:<n>`. **Anything else** (not verified, unknown): `MEA+WT++KGM:<n>`. `VGM` only when verified per SOLAS.
- For uniqueness only **one container per grp2** carries VGM; VGM for several containers in one cell needs bilateral agreement.
- Evidence: `FTX+AAY++<code>+<c108>` in grp2 (before `MEA`), codes from SMDG `VGM` list (C107 1131/3055 not given). C108.4440.1 is mandatory when C108 is used; send `NT` if not available. Free text for humans, not for processing.

| Code | 4440.1 | .2 | .3 | .4 | .5 |
|---|---|---|---|---|---|
| `SHP` | party name/address | responsible person (incl. function, department) | EDI signature | verification method | verification date |
| `DRF` | date/time (fmt 303 `CCYYMMDDHHMMZZZ`) | party holding the documents | communication contact | document id | verification method |
| `SM1` | date/time (fmt 303) | weighing party + contact address | responsible person | EDI signature | ISO 3166 state whose rules applied |
| `SM2` | date/time (fmt 303) | party that calculated the mass + contact address | responsible person | EDI signature | ISO 3166 state |

Source: table on p. 43 (rotated image; read from the rendered page). Identical in content to MIG 3.1.1 Table 1. Note the date format **303** (`CCYY`), unlike the 101/201/301 formats used in `DTM`.

---

## 4. Positions: `LOC+147` format

- ISO: 7 digits `BBBRRTT`, bay zero-padded (`0340210`), 3055 = `5` (p. 13). Ro/Ro: 9 digits `DDBBBRRTT`, 3055 = `87`. Other formats: 3055 = `ZZZ`, by agreement.
- 1131 is empty (`::5`), unlike 3.1's `:9711:5`.
- Duplicate cells: not allowed for normal-height containers; allowed for unbundled flats, bundles (alternative form), half-height pairs, break-bulk pieces and their supports (pp. 13, 35).
- The 6-digit legacy `BBRRTT` form is not mentioned in 2.2.1.

---

## 5. Blocked and empty locations

Not covered. Only occupied cells are sent (ch. 2). There is no blocked-slot construct; OOG cargo that takes neighbouring slots is described only through `DIM` 5–9 on the unit's own cell (and `RFF+ET` for break-bulk).

---

## 6. Code lists

| Element | List | Agency |
|---|---|---|
| Ports | UN/LOCODE (Rec. 16); US Census Schedule D/K | 6 / 112 |
| Terminals (`LOC` C519) | SMDG Master Terminal Facilities list, 1131 `TER` | 306 ("defined in D.02B and later") |
| Stowage cell | ISO (BBBRRTT), Ro/Ro | 5 / 87 |
| Carrier (`TDT`, `NAD`) | BIC, SCAC, mutual; 1131 `172` | 20 / 166 / ZZZ |
| Vessel | IMO/Lloyd's (146), call sign (103) | 11 / ZZZ |
| Size-type | ISO 6346 (+ placeholder codes §3.3) | – |
| Commodity | HS chapter (recommended) | – |
| DG | IMDG Code | – |
| VGM evidence | SMDG `VGM` (`SHP`, `SM1`, `SM2`, `DRF`) | – |
| Handling, loading remarks, special instructions | Manual's own tables (§3.2) | – |

---

## 7. v2.2.1 ↔ v3.1.1 mapping (to the canonical model, README §9)

Version-specific data with no canonical field goes to `extensions` (README §9). "v3" refers to [`baplie-3.1.md`](baplie-3.1.md). Where meaning differs between versions the mapping keeps the raw code and the row says so; nothing is translated on a guess.

### 7.1 Envelope and header

| Canonical field | v2.2.1 | v3.1.1 | Notes |
|---|---|---|---|
| `meta.bapliVersion` | `UNH` 0057 `SMDG22` (2.2 and 2.2.1 share it) | `SMDG31` | Q-V2-VER-1. |
| `meta.directory` | `95B` | `13B` | |
| `meta.associationCode` | `SMDG22` | `SMDG31` | |
| `meta.scope` / `meta.stage` | no scope/stage data → `unknown`; `BGM` 1225 in `extensions.messageFunction` | `BGM` 1001 658/659 + 1373 29/38 | Q-V2-BGM-1. |
| `meta.messageRef` | `UNH` 0062 | `UNH` 0062 | |
| `extensions.documentNumber` | `BGM` 1004 | `BGM` C106.1004 | |
| `extensions.messageDate` | `DTM+137` (101/201/301) | `DTM+137` 00030 (102/203) | 2- vs 4-digit years. |
| `meta.interchange.*` | `UNB` S002, S003, S004 (`YYMMDD:HHMM`), 0020, S001 | same | `UNB` 0032 → `meta.interchange.communicationsAgreementId`. |
| `voyage.voyageNumber` | `TDT` 8028 (discharge voyage) | `TDT` 8028 (discharge voyage) | Same meaning. |
| `voyage.loadingVoyage` | `RFF+VON` grp1 | `RFF+VON` 00140 | |
| `voyage.vessel.operator` | `TDT` C040.3127 (1131 172, BIC/SCAC/ZZZ) | `TDT` C040 (`LINES`/306) | Different code lists: keep `list`. |
| `voyage.vessel.imo` / `callSign` | `TDT` C222.8213 with 1131 146 / 103 | C222 with `IMO`/11 or `CALLSIGN`/296 | v2 `ZZZ` may be IMO or anything: do not map to `imo` (Q-V2-TDT-1). |
| `voyage.vessel.name` | C222.8212 | C222.8212 | |
| `voyage.portOfDeparture` / `nextPortOfCall` | grp1 `LOC+5` / `LOC+61` | SG5 `LOC+5` / `LOC+61` | |
| `voyage.dates.eta` / `etd` / `atd` / `ata` | `DTM` 132 / 133 / 136 / 178 | same | 2-digit years: `raw` only, no `iso` (Q-V2-DTM-1). |
| – | header `RFF`, `NAD` are X | SG1 `RFF`, SG2 `NAD`/`CTA`/`COM` | v3 only. Present in v2 → `unmapped` + info. |

### 7.2 Locations and equipment

| Canonical field | v2.2.1 | v3.1.1 | Notes |
|---|---|---|---|
| `locations[]` | grp2, grouped by identical `LOC+147` value in message order | SG6 (one per location) | v2: repeated cells merge into one `StowageLocation` with several `equipment`, in grp2 order. |
| `position.raw` / `iso9711` | `LOC+147` C517.3225, 3055 5 | 3225 with `9711`/5 | 87 / `STOLOC` = Ro/Ro 9 digits in both. ZZZ → keep raw, `deck: "unknown"`. |
| `status` | always `occupied` | `occupied` / `blocked` (`FTX+AGW`) / `empty` | No blocked construct in v2. |
| `equipment[].id`, `idKind` | `EQD` C237.8260 | same, plus 1131 `6346`/`TBN`/`CNID`/`BBID` | v2 cannot declare non-ISO: `iso6346` if it has ISO shape, else `non-iso`; bad check digit stays an ISO error (Q-V2-EQD-3). |
| `sizeType`, `lengthFt`… | `EQD` C224.8155; placeholders `9999`, `x999`, `xx99` | C224.8155; partial with `%%` | Placeholders → partial size type (length only, or length + height). |
| `fullEmpty` | 8169 5/4 | 8169 5/4 | |
| `extensions.equipmentStatus` | `EQD` 8249 (1–20) | – | v2 only. |
| `operator` | grp3 `NAD+CA` ("carrier of the cargo") | `NAD+CF` (container operator / booking party) | Different party roles; keep qualifier in `extensions` (Q-V2-NAD-1). v3 `NAD+GF` slot owner has no v2 equivalent. |
| `weights.grossKg` | `MEA+WT++KGM` (or LBR → kg) | `MEA+AAE+AET` | v2 qualifier in 6311, v3 in 6313. |
| `weights.vgmKg` | `MEA+VGM++KGM` | `MEA+AAE+VGM` | Q-V2-MEA-1. |
| `weights.tareKg` | – | `MEA+AAE+T` | v3 only. |
| `extensions.maxStackWeight` | – | `MEA+AAE+BRK` | v3 only. |
| `ports.loading` / `discharge` | grp2 `LOC+9` / `LOC+11` | SG8 `LOC+9` / `LOC+11` | v2 `11` may be first or final POD (Q-V2-LOC-1). |
| `ports.other[]` `{qualifier: "13"}` | `LOC+13` (transshipment) | – (v3 has no 13) | No canonical transshipment field: the qualifier is kept. |
| `ports.finalDestination` | `LOC+83` | `LOC+83` | |
| `extensions.ports` | 64, 68, 70, 76, 97, 152 | 64, 65, 68, 70, 76, 97, 198 | 152 (v2) and 65/198 (v3) are version-specific. |
| `PortRef.terminal` | C519.3223 with `TER`/306 | C519 with `TERMINALS`/306 | |
| `reefer.setTemp` | `TMP+2` C239 | SG9 `TMP+2` C239 | v2: single, no `DTM`; v3: repeatable time series. |
| `reefer.range` | `RNG+4` | `RNG+5` | Qualifier differs (Q-V2-TMP-1). |
| `reefer.active` | `TMP` present → true; no `TMP` → no `reefer` (dry reefer, p. 20; `FTX+CLR+++DR` stays in `attributes`); `RNG` alone → `active: false` | SG9 present = plugged (pos 00370) | Same shape as v3 without SG9. |
| `oog.front`/`back`/`right`/`left` | `DIM` 5/6/7/8 | `DIM` 5/6/7/8 | Same codes. |
| `oog.height` | `DIM+9` | `DIM+13` | **Different code for the same meaning.** v3 has no 9. |
| `extensions.dimensions` | `DIM+1` (break-bulk), `DIM+10` (non-ISO external) | `DIM` 1, 10, 17–23 | v2 10 = all external dims; v3 10 = length only. |
| `dangerousGoods[]` | grp4 `DGS` | SG11 `DGS` (+ `ATT`, `MEA`, `FTX`, `CTA`) | |
| `.imdgClass` / `.unNumber` | C205.8351 / C234.7124 | same | |
| `.flashpoint` | C223 | C223 | |
| `.packingGroup` / `.emsNumber` | 8339 / 8364 | 8339 / 8364 | |
| `.properShippingName` | grp4 `FTX+AAD` 4440.1 (unless `NIL`) | `ATT+26+PSN` | |
| DG extras | `imdgPage` (8078), `mfag` (8410), `hazardIdNumber`/`substanceNumber` (C235, element 8), `labelMarkings` (C236, element 9, as sent), `netWeightKg`/`plannerRef` (`FTX` 4440.2/.3), `additionalInfo` (`FTX+AAC`) | `ATT` SEG/QTY/HAZ/UNX/TNM, `MEA`, `CTA`/`COM` | `.variant` (CVL) and `.marinePollutant` have no v2 source. |
| `handling[]` | `FTX+HAN` codes (manual's own list) | `HAN` (`HANDLING`/306) | **Do not translate codes**: `list` = `"BAPLIE2.2.1-FTX-HAN"` vs `"HANDLING"`. |
| `attributes[]` | `FTX+CLR` codes, `FTX+SIN` codes | – (Q-ATT-2 in v3) | Keep with a v2 list marker. |
| `freeTexts[]` | `FTX` AAA, AAI, ZZZ, SIN text | `FTX` 00320 | |
| `extensions.vgmDocs` | `FTX+AAY++<code>` | `FTX+AAY++<code>:VGM:306` | Same table; v2 has no list qualifier in C107. |
| `bookingRefs[]` | `RFF+BN`; value `1` = dummy → ignored | `RFF+BN` | `RFF+BM` (B/L) and `ET`/`ZZZ` go to `extensions.references`, as v3 `CN`. |
| `extensions.breakbulk` | `EQD+BB`, `RFF+ET`, `GID`, `DIM+1`, dummy `MEA` 0 | `EQD+BB`, `RFF+AWN`/`EQ`, `MEA+BRJ` | Different linking model (leading cell vs weight-sharing locations). |
| `extensions.commodity` | `GDS` (codes agreed, HS recommended) | `GDS` (HS 2 digits) | |
| `extensions.attached` | `EQA` RG/CN/CH | SG10 `EQA` CN/CH/RG | v2 EQA order unspecified; v3 bundles use EQA too. |
| – | – | `TSR`, SG8 `TDT`, `RFF+SQ`, `HAN`, `ATT`, `CNT`, `UNS` | v3 only. |

### 7.3 Parser consequences

- v2 grammar: start grp2 on `LOC` with 3227 `147`; inside grp2, `LOC` with any other qualifier is a cargo port; after the last grp2, `UNT`. No `CNT` cross-check is possible.
- Merge repeated `LOC+147` values into one location (`BPL-SYN-006` info, every cell in `sourceGroups`); flagging duplicates for normal-height ISO containers is validate's job (p. 13).
- Dates: expand 2-digit years only with an explicit pivot rule and an info diagnostic (Q-V2-DTM-1).
- Units: `LBR` → kg; `INH` kept with unit (README §10.3).
