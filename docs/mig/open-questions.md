# BAPLIE 3.1.1 — open questions

Points the SMDG MIG v3.1.1 (2015-06-14) leaves unsettled, contradicts itself on, or that later SMDG code-list releases changed. **None is resolved here** unless marked *Resolved* (transcription checks only) (CLAUDE.md: MIG is the source of truth, never guess). Until answered, the parser maps the affected data to `extensions.unmapped` plus a diagnostic where the CLAUDE.md rule applies, and the authored fixtures avoid the point or state which reading they follow.

`§` = MIG section; `pos` = §4.4 position number. "4.4" = the segment reference in §4.4; "ch.5" = §5 use cases/examples.

Suggested resolution routes: SMDG secretariat (`secretariat@smdg.org`), the SMDG BAPLIE/MOVINS working group, or a real-world partner sample.

## General

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-GEN-1 | §4.2, §5 intro | **Policy decided in [ADR 0002](../adr/0002-spec-precedence.md): §4.4 wins, deviations recorded, parser tolerant on known variants.** Original question: which wins when ch.5 examples and §4.4 disagree? §5 says use cases "shall be implemented in the way as specified here"; §4.2 calls §4.4 the comprehensive reference. The MIG has many mismatches (all listed below). | See Q-BGM-*, Q-TDT-1, Q-DIM-1, Q-ATT-1, Q-RFF-1, Q-EXM-1. |
| Q-EXM-1 | §5.12 and ch.5 examples | Typos that make examples invalid against §4.4: `UNT+21` while the example has 22 segments; `EQD+CN+SUDU1234569:6346:5+42U0+6346:5+++5` (`+` instead of `:`); `RFF+EQ:SUDU123459` (id one digit short); `MEA+AEE+T` (§5.5); `CNT+8+3` (plus instead of colon, §5.5); `DTM+171+199912281415UTC:303` (§4.4 pos 00060); container ids with invalid ISO check digits (e.g. `SMDU1234567`). | Are examples non-normative illustrations? Needed to decide how tolerant the parser must be. |
| Q-UNB-1 | pos 00005, §5.12 | `UNB` S004 date is `n6` (`YYMMDD`) but §5.12 uses 8 digits (`20130430:1159`); §4.4 example uses `991231:2359`. | Accept both? |

## Structure

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-STR-1 | §4.4 pp. 15–18 | **Resolved (verified from page images, M1c).** Group tree in `baplie-3.1.md` §2 matches pp. 15–18: levels 0–4, SG1–SG12, repetitions; `CNT` is the last level-2 segment of SG6, `TDT` closes SG8. | Pages rendered with `pdftoppm -r 150`. |
| Q-STR-2 | pos 00200 vs 00240 | "Per stowage location this group should be transmitted once only" (SG6) yet SG7 repeats up to 9. Is a second `LOC+147` for the same position (e.g. breakbulk plus support) an error or tolerated? "Should", not "shall". | pos 00200 note. |

## BGM / header

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-BGM-1 | pos 00020 vs §5.1.2 | Stage code (1373): 4.4 allows **29** (provisional) and **38** (final); §5.1.2 examples use `X38`, `X39` and `9++38` / `9++X39`. Is draft = 29 (and `39`/`X` typos)? | `BGM+658++++29` (4.4) vs `BGM+658+ID123+9++X39` (§5.1.2). |
| Q-BGM-2 | §5.12 vs 4.4 | Element position of the stage: §5.12 `BGM+659::LOADONLY+M-EX1/1++38` puts `38` in 4343 (one `+` short), 4.4 puts it in 1373 (position 5). Also C002 sub-element layout: `659::LOADONLY` (§5.12) vs `659:::SINGLEOP` (4.4, §5.1.2); 4.4 places 1000 as the 4th component. | |
| Q-BGM-3 | pos 00020 | 1225 (message function) is O with no codes given; §5.1.2 uses `9`. Allowed values? | |
| Q-TDT-1 | pos 00130, §5.8–5.12 | `TDT` examples have one `+` too few before C222 (`…HLC:LINES:306+++9501344::11:NAME` puts the IMO number in 7130). Also C222.1131 is **R** with value `IMO`/`CALLSIGN` but examples leave it empty (`9501344::11:…`). On-carriage example `TDT+30+VOY123+1++CMA:…+++9315886::11:…` has the same gap. | 4.4 element order: …C040, 8101, C401, 7130, C222. |
| Q-DTM-1 | pos 00030/00060/00180/00400 | Format `303` (`CCYYMMDDHHMMZZZ`): is `ZZZ` a literal timezone abbreviation (`UTC`, `CEST` as in the VGM list) or a code? 205 uses `ZHHMM`. 4.4 recommends **UTC** for message date/time (00030) but **local** for port times (00180); time zone of 203 values is otherwise unspecified. | `201606211600UTC:303` (VGM FTX), `201605220830CEST` (VGM list). |
| Q-DTM-2 | pos 00180, 2.2.1 p. 10 | Port times (ETA, ETD, ATD, ATA) are local to their port, but the two ports of a message may lie in different time zones and 102/203 carry no zone. `BPL-HDR-005` compares ATA with ATD (same port) strictly and the ETA at the next port with ETD/ATD with a configurable tolerance (default 24 h); values with and without a zone are not compared. | Needs the port time zones (not in the MIG) to compare exactly. |

## Locations and positions

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-LOC-1 | pos 00210, ch.5 | C517.1131/3055 (`9711`/`5`) are **R**, but many ch.5 examples omit them (`LOC+147+0011010::5`, `LOC+147+0011010::5'` in §5.8–5.11). Tolerate missing 1131? | |
| Q-LOC-2 | §5.3.1 | Hold vs deck cannot be derived from the tier number alone with the 10+-tier convention (on-deck from `72`): the MIG gives on-deck start values (82, 72) but no upper bound for hold tiers. How to classify tier 72–80 on vessels not using Rec. #1? `Position.deck` stays `unknown` until settled. | §5.3.1, Why-BAPLIE-3 p. 6. |
| Q-LOC-3 | pos 00340, ch.5 | `LOC+12` is used in §5.3.2, §5.3.3, §5.4.7, §5.5 but 12 is not in the allowed 3227 list (9, 11, 64, 65, 68, 70, 76, 83, 97, 198). Examples in §5.7 also give `LOC+11+DEHAM:16:6` with 1131/3055 that 4.4 marks X for C517. Meaning of 12, and are 1131/3055 `16`/`6` tolerated? | |
| Q-LOC-4 | §5.3.1, design §8.1 | The MIG cites ISO 9711 but does not itself state "odd bay = 20', even bay = 40'/45'". Which even bay identifies a **45'** unit, and may a 20' sit in an even bay? design §8.1 states the convention; MIG does not. | §5.4.11 examples place two 20' reefers in bays `025`/`027` of a 40' bay `026`. `BPL-POS-003` and `BPL-POS-004` rely on the design spec convention and therefore default to warning. |
| Q-LOC-5 | pos 00210 | RoRo form `DDBBBRRTT` with `STOLOC`/87 is only sketched; how do deck numbers relate to `Position.deck`? Out of scope for container-vessel v0.1 but must not crash the parser. | |
| Q-LOC-6 | §5.3, pos 00200 | A full BAPLIE lists every occupied and blocked location, but "a location not listed is not thereby free" (stowage instructions decide). May a receiver infer an empty slot from an unlisted one? `BPL-POS-006` (floating unit) only compares listed locations, skips partial messages and never flags the lowest listed unit of a stack, so raised tank tops and unlisted lower tiers cannot cause a report. | §5.3 location semantics. |
| Q-LOC-7 | §5.3.1, design §8.1 | The MIG states that on-deck tiers start at 82 (or 72) and rise by 2, but not that every tier number is even. design §8.1 says even. `BPL-POS-005` follows the design spec and defaults to warning. | §5.3.1. |
| Q-LOC-8 | pos 00330-00340, design §11.6 | design: missing POL/POD is an error. v2 states "at least POL and POD" (p. 22), but v3 makes SG8 conditional and never says that `LOC+9`/`LOC+11` are required. `BPL-PRT-001` is a warning. | pos 00330 is `C / O`. |
| Q-LOC-9 | pos 00340, design §11.6 | design asks that POL/POD be UN/LOCODE function 1 (sea port). The MIG calls `LOC+9` and `LOC+11` a "place of loading/discharge" and `LOC+83` a place of delivery; an inland rail or river terminal is a legitimate place. `BPL-PRT-002` reports unknown codes by default and the function-1 test only with `requirePortFunction`. | pos 00340 text. |
| Q-PRT-1 | pos 00170, 2.2.1 p. 9 | `LOC+5` is the "place of departure" (v2: "sender's port"), so the message is taken to describe the vessel as it leaves. Whether a stage-draft message (`BGM` 29) sent before the call completes shows the state before or after discharge is not stated. `BPL-PRT-003` takes `LOC+5` as the current port in v2 and v3 and reports a unit whose `LOC+11` is that port; it is a warning. | pos 00170 text. |

## Blocked locations

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-BLK-1 | pos 00220, §5.2.2, §5.12 | **`BLOCKING` list vs `STOWLOC`.** 4.4 defines list `BLOCKING` with `ACCESS`, `CONTAM`, `DAMAGE`, `LOST`, `RESRVD`. §5.12 (same MIG) shows `FTX+AGW++LOST:STOWLOC:306`. The SMDG workbook `STOWLOC` (v2021-06-25) uses `LST`, `ACC`, `CTM`, `DMD`, `RVD`, … and states codes were "deleted from former code list BLOCKING". Real files (e.g. `fixtures/public/edifabric-baplie-sample`) use `STOWLOC`. Parser must accept both; mapping table old→new is not published. | STOWLOC change log row 44372. |
| Q-BLK-2 | pos 00220, §5.3.2 | `RESRVD`: the target port exists only in free text (`BB IN KRPUS`, `KRPUS`); no structured field. `CONTAM` text likewise. | |
| Q-BLK-3 | §5.3, pos 00200 | Can one location be both occupied and blocked (e.g. reserved space on top of a container)? Presumably not (blocked = `CNT+8:0`), not stated. `BPL-POS-008` reports it as a warning, not an error. | §5.3.2 (`CNT+8:0`). |

## Equipment

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-EQD-1 | pos 00250, §5.4.x | EQD examples `…+22V0:6346:5++2+5` fill 8249 (status; marked **X**) with `2`; and omit `1131` on C237 (`EQD+CN+SMDU1234567+…`). Meaning of `2`? | §5.4.1–5.4.6, 5.8.2. |
| Q-EQD-2 | pos 00250 | `TBNx` ids: must `x` be unique only within the message or across successive BAPLIEs of the same call? How to match a later real id to a `TBN` unit (diff, v0.2)? | §5.4.9. |
| Q-EQD-3 | pos 00270/00260 | Empty containers: must they carry a gross-mass `MEA` (R) and an operator `NAD+CF`? Weight of an empty = tare, but whether `AET` or `T` is expected is not stated. | pos 00270 note: "Required for specification of equipment's weight". |
| Q-EQD-4 | pos 00250 | `%` placeholders in size/type: allowed only in chars 3–4? A fully unknown size is not allowed (first two chars required). Is `L5%%`/`22%%` accepted by ISO-based validation of bay parity? | pos 00250 note. |
| Q-EQD-5 | §5.4.8 | `NONE`-prefix rules (`NONE9000122`, `NONE001`) vs `CNID` marking `U9000122` (valid-looking ISO prefix, no check digit): is an id with 4-letter prefix and no valid check digit `CNID` or invalid ISO? Distinguishing "declared non-ISO" from "invalid ISO" depends on 1131. | §5.4.8, SMDG Rec. #2 (not in repo). |
| Q-EQD-6 | pos 00250 | The MIG says "ISO 6346 id" but lists no category letters. design §11.4 allows `U`, `J`, `Z`, `R`; `core` accepts `U`, `J`, `Z` for the ISO shape. Is `R` valid, and is an id with another category a keying error or non-ISO? `BPL-EQD-002` follows the design spec and defaults to warning. | SMDG Rec. #2, ISO 6346 (not in repo). |
| Q-EQD-7 | pos 00250, design §11.4 | The MIG describes the size-type format (4 characters, `%%` allowed in 3–4) but ships no list of ISO 6346 size-type codes, so "unknown code" (design: error) cannot be decided from the MIG. `BPL-EQD-004` checks the format only and defaults to warning; a code-list check needs ISO 6346 reference data (M4, not in repo). | SMDG Rec. #2, ISO 6346 (not in repo). |
| Q-EQD-8 | 2.2.1 p. 20, 3.1.1 pos 00370, design §11.4 | design: "reefer type (`R*`) without reefer data" is a warning. The MIG says the opposite for v2: a dry reefer or non-running reefer has **no** `TMP`, recognised from the size-type (p. 20); in v3 SG9 means "connected to a power plug" (pos 00370), so an unplugged reefer has none. That half is dropped from `BPL-EQD-005`. Which size-type groups may carry temperature data (`R`, `H`, heated tanks `T`, …) is not stated; the rule only flags groups G, V, B, U, P. | 2.2.1 §3.4; 3.1.1 §3.4. |

## Measurements, dimensions

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-MEA-1 | pos 00270, §5.5 | Vertical centre of gravity: 4.4 code is **`BRJ`**; examples use **`VCG`** (`MEA+AAE+VCG+CMT:345`). | |
| Q-MEA-2 | pos 00270, §5.7.2, §3.3.1 | CO₂: 4.4 lists **`BRL`**; §5.7.2 example uses **`ZC2`**; version history says the CO₂ code was "adjusted to directory" in 3.0.1. Which is final? Oxygen `ZO`, humidity `AAO`, air flow `AAS` units (P1/MQH) consistent. | |
| Q-WGT-1 | pos 00270, 2.2.1 p. 18 | The MIG states no plausible range for a gross mass. `BPL-WGT-002` uses ISO 668 (30 480 kg) as the upper bound, which is a container rating, not a MIG rule, and configurable lower bounds near the lightest tare (1 500 kg for 20', 2 500 kg for 40'; no normative source). design §11.5 says error; the rule defaults to warning. `BPL-WGT-005` (empty above 7 000 kg) is the same kind of heuristic. | design §11.5. |
| Q-WGT-2 | pos 00270, §5.11 | No tolerance between the gross weight (`AET`) and the verified mass (`VGM`) of one unit is stated, and a unit may carry both in v3 (v2 allows one, Q-V2-MEA-1). `BPL-WGT-004` uses a configurable 5 % deviation, no normative source, and defaults to warning. | |
| Q-WGT-3 | pos 00270 (`BRK`), design §11.5 | The MIG carries a maximum stacking weight (`MEA+AAE+BRK`) but no rule that heavy units go below light ones. `BPL-WGT-006` is an info-level heuristic on adjacent tiers (ratio 1.5 and 5 000 kg excess, configurable); it never reads `BRK`, and stack-weight limits are left to the vessel-aware rules. | design §11.5. |
| Q-VGM-1 | §5.11, pos 00270, Table 1 | (a) `VGM` as 6313 is "introduced in directory D.15B" yet the message is D.13B: strict D.13B code validators reject it; accepted by the MIG. (b) Can `AET` and `VGM` appear together for one unit, or `T` plus `VGM`? (c) **Resolved (verified from page image, M1c):** Table 1 (p. 136) re-read; the `SHP` row was wrong (C108.4440.4 = verification method, .5 = verification date, had been left empty), fixed in `baplie-3.1.md` §3.8; `DRF`/`SM1`/`SM2` and the `VGM`/`AET` qualifiers were correct. (d) VGM documentation is optional "by agreement": no way to tell from the message that the partner agreed. | |
| Q-DIM-1 | pos 00290, §5.3.2, §5.5 | Which component carries the value: 4.4 `DIM+21+MMT:::648` (height) vs §5.5 `DIM+21+MMT::648` (width position); `DIM+13+CMT+::68` (§5.3.2, plus instead of colon, value in width position); `DIM+7+CMT::15`; §5.4.5 says "code xx" for floor height (21 in 4.4); 4.4 example `DIM+20+MMT:::3220` is described as 3320 mm. | |
| Q-DIM-2 | pos 00290 | `CMT` and `MMT` may differ per segment of one unit; no rounding/precision rule (cm integers vs mm). | |
| Q-DIM-3 | pos 00290, §5.4.6 | Reference direction for **right/left** (7, 8) and **front/back** (5, 6): looking forward? Relation to row parity (odd = starboard in design §8.1, not in MIG). Needed to compute which neighbouring slot is lost. | |
| Q-DIM-4 | §5.4.4 | Precedence when several height qualifiers appear (18/19/20 with 13/17). The MIG says over-heights are relative to the actual height from other DIMs but gives no algorithm for the effective stack height. | |
| Q-BRK-1 | §5.5 notes | "It may be assumed that each [supporting location] takes a third of the mass": normative or illustrative? The note computes 48.9 t per location from an equal split; no rule for unequal support (e.g. athwart). Also `RFF+SRN` appears in the examples for supported breakbulk (4.4 has `EQ`). | |

## Dangerous goods

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-DGS-1 | pos 00450, §5.6.1 | `DGS` examples put the version in 8078 instead of 8092 (`8:35-10`, `3:35-10`) vs `2.1::35-10`; flashpoint `17.0:CEL`, `-4:CEL` vs `n3` format (`055:CEL`): are decimals/negatives legal? CFR49: 8092 is **R** but CFR examples omit it; allowed version strings beyond `35-10`/`36-12` (IMDG amendments 37-14 …) are not listed. EmS written `F-E, S-E` with a space once. | |
| Q-DGS-2 | pos 00460 | No statement which ATT types are mandatory for a DG item (4.4 only says 9019 is required except BNR/PSN/TNM). Is `PSN` mandatory? `AGR`? `UNX` when a CVL variant exists? | §5.6.1 describes types, not obligations. |
| Q-DG-1 | pos 00450, 2.2.1 p. 29 | 8351 lists IMDG classes and divisions (`2.1`, `3`) but does not say whether a class 1 division may carry its compatibility group (`1.4S`), nor whether a bare `1`, `4`, `5` or `6` is allowed. `BPL-DG-001` accepts the divisions 1.1-1.6, 2.1-2.3, 3, 4.1-4.3, 5.1-5.2, 6.1-6.2, 7, 8, 9, tolerates a compatibility group letter after 1.1-1.6, and rejects the rest. Subsidiary risks are not checked (Q-V2-DGS-1); `BPL-DG-005` reads the primary class only. | §5.6.1. |
| Q-ATT-1 | pos 00460, §5.6.1 | PSN/TNM/BNR layout: 4.4 says C956.1131 = `PSN`/`TNM`/`BNR` (e.g. `ATT+26+BNR:DGATT:306+MEL025/ANS:BNR`); ch.5 uses `:::TEXT` and `…::ZZZ`. `SEG`: 4.4 `.2:IMDG:5:…` vs §5.6.1 `.1:IMDG:54:…` / `IMD:54`; the leading `.` of segregation codes is not explained. `QTY` example uses `DGHAZ` list (§5.6.1-3) vs `DGQTY`. `ATT+26+HAZ+DGATT:306` (plus instead of colon). | |
| Q-ATT-2 | §5.2.3, SMDG workbook | The combined HANDLING/ATTRIBUTES/STOWINS workbook gives BAPLIE 3.x examples `FTX+ACF++FLX:ATTRIBUTES:306` and `HAN+OND`; MIG 3.1.1 only defines `HAN` (HANDLING list) and `FTX+AAY`. Where may ATTRIBUTES and STOWINS codes be carried in 3.1.1 (FTX qualifier `ACF`? `HAN`?). The STOWLOC workbook also shows `ATT+28+…:STLATT`. | Not defined in MIG. |

## Temperature

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-TMP-1 | pos 00380, §5.7.1 | **Time-dependent settings.** 4.4: "advised to transmit the first instance without [C239]" so old receivers do not misread; §5.7.1: receivers that skip later instances treat the first as the **default setting**; example 5.7.1-3 sends the default setting in the first instance **and** repeats it with a `DTM` in the second. Also `RNG+5+CEL:4-24:-21` in 4.4 is garbled (probably `-24:-21`). Whether `DTM` may appear on the first instance is not stated (D = required from the second). | |
| Q-TMP-2 | pos 00380 | `-999 CEL` ("plugged in, setting unknown") — does it also apply to `FAH`? Is `TMP+2` alone (no composite, no RNG) valid for a plugged reefer? | |
| Q-RFR-1 | pos 00380, 2.2.1 p. 20, design §11.7 | design: a missing set temperature on an active reefer is an error. The MIG allows a range only, `-999 CEL`, and a first time-dependent instance sent without C239 (Q-TMP-1); whether a bare `TMP+2` is valid is open (Q-TMP-2). `BPL-RFR-001` reports only a plugged reefer with none of set temperature, range or `-999`, as a warning. v2 makes C239 mandatory and the parser maps no reefer for a bare `TMP`, so the rule is v3 only. | §5.7.1. |
| Q-RFR-2 | pos 00380-00390, design §11.7 | The MIG gives no limit for a set temperature and no test for a wrong unit. `BPL-RFR-002` uses the design window -70 to +40 CEL (FAH converted first) and `BPL-RFR-003` reports FAH values below -15 F (about -26 C), which are a very common Celsius frozen set point read as Fahrenheit. Both are configurable heuristics and default to warning. The same open point applies to `-999` with unit FAH (Q-TMP-2): it is skipped. | design §11.7. |

## Parties, references, handling

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-NAD-1 | pos 00260, §5.5 | 4.4 allows only `CF` and `GF` in SG7; §5.5 examples use `NAD+CA` for a flat rack. Also `CF` is named "container operator/lessee" (4.4), "booking party" (§5.8). | |
| Q-RFF-1 | pos 00300, §5.9 | `RFF+CN`: 4.4 = **carrier's reference** (only if carrier ≠ operator); §5.9 = **slot owner's reference**, also vessel operator when no VSA. Same qualifier, different meaning. `RFF+SQ+1` (plus) vs `SQ:1`. `ALF` (DG exception authorisation) is in the value table but never described. | |
| Q-HAN-1 | pos 00280, §5.4.11 | `HAN+DAC` (no list qualifiers, though C524.1131/3055 are R); "doors accessible means forward/aft depending on cell position" is not defined: mapping from position to direction missing. Default directions (doors aft, reefer engine aft) hold "unless otherwise specified". | |
| Q-TSR-1 | pos 00350, §5.10 | `C537` list/agency: 4.4 = `PRI` / `ZZZ`; §5.10 = `1::306`. 4219 up to 3 digits but 4.4 says "numeric, 1 = highest"; no upper bound or meaning of equal priorities. Per §5.4.7 note, TSR "must be specified for first equipment" of a bundle: first `EQD` or the topmost flat? | |
| Q-CTA-1 | pos 00500 | `COM` in DG group: `COM+?+49-172-1234567:AL` (release char before `+`, §5.6.1-2) and `(A)` for `@`: no rule for other reserved or non-UNOA characters in names/addresses. | |

## Code lists not shipped with the MIG

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-CL-1 | §5.2.2 | `LINES` and `TERMINALS` lists are referenced but not fetched in M1b (not part of the downloaded workbooks). Versions needed for refdata (M3). | |
| Q-CL-2 | §5.2.2 | Which version of each code-list workbook applies to a given message? Messages carry no list version; lists changed after 2015 (BLOCKING→STOWLOC, DGATT +`RZD`, HANDLING growth). | Workbook change logs. |

---

# BAPLIE 2.2.1 — open questions

Source: SMDG User Manual "BAPLIE" 2.2.1 (06/2016), condensed in [`baplie-2.2.1.md`](baplie-2.2.1.md). `p. n` = printed page; ch. 4 = per-segment description (the normative reference, see ADR 0002), ch. 5 = guidelines and examples, ch. 7 = structure diagram. Same rule as above: nothing is resolved here.

## Versions and structure

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-V2-VER-1 | p. 2, ch. 3 | `SMDG22` is the association code for both 2.2 and 2.2.1 (segment pages are even headed "2.2"). Report `bapliVersion` as `"2.2"`? Codes for 2.0.x / 2.1 / 2.1.1 are not given in this manual. | Public samples: stowcheck = `SMDG22`, EXCELEDI = no 0057. |
| Q-V2-VER-2 | ch. 3, p. vii vs p. 11, p. 24 | Version note says 2.1.1 allows booking/B/L numbers "in the RFF-segment of group grp1"; grp1 `RFF` only allows `VON`; BM/BN are in grp2 `RFF`. Editorial slip? | |
| Q-V2-STR-1 | p. 13 vs p. 48 | grp2 max repetition: ch. 4 `C99999`, ch. 7 diagram `C9999` (diagram captioned "BAPLIE 2.1"). Why-BAPLIE-3 says 2.x allows 9 999. | |
| Q-V2-STR-2 | pp. 5–6, 12 vs p. 48 | Header `RFF`, header `NAD` and grp1 `FTX` are X ("not to be used") in ch. 4 but appear in the ch. 7 directory diagram (C1/C9/C1). Samples send `NAD+CA` and `RFF+AGO` in the header (EXCELEDI D95B). | Tolerate with info diagnostic (ADR 0002). |
| Q-V2-STR-3 | p. 13, p. 27, p. 35 | Several grp2 with the same `LOC+147` (flats, half-heights, break-bulk, sandwich stow): no ordering rule (v3 has `RFF+SQ`). Must they be adjacent? Bundles: `EQA` form or duplicated `LOC` + `FTX` comment, both allowed; EQA order "may" give sequence by agreement. | |
| Q-V2-STR-4 | p. 24, p. 18 | `RFF` (M9) and `MEA` (M9) are mandatory in every grp2, so dummies are sent (`RFF+BM:1`, `MEA+WT++KGM:0`). stowcheck samples omit `RFF`. Error or warning? Parser: missing `RFF` tolerated, one `BPL-SYN-009` per message (ADR 0003 §7); missing `MEA` stays `BPL-SYN-005`. `validate` may later add a configurable rule for the missing `RFF`. |
| Q-V2-SYN-1 | whole manual | No statement on `UNA`, release character, line breaks or character set beyond "always `UNOA`". ISO 9735 defaults assumed; `UNA` accepted (it is a syntax-level service string). | EXCELEDI sample has `UNA` + CR/LF. |

## Header

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-V2-BGM-1 | p. 3, ch. 2 | No full/partial or draft/final indicator. ch. 2 says "in general only complete messages"; "exports only" by agreement. 1225 `22` = "final message in a series" is not the v3 stage "final". `meta.messageType` = `unknown`? | |
| Q-V2-DTM-1 | p. 4, p. 10 | Formats 101/201/301 have 2-digit years; no century rule. 301 time zone "GMT or other" is free text. `FTX+AAY` dates use 303 (`CCYY`). | |
| Q-V2-TDT-1 | p. 7–8 | C222.1131 `ZZZ` = "mutually defined **or** IMO number": an IMO number can arrive under `ZZZ`/`ZZZ`, indistinguishable from other codes. 8213 is an..9. C040 agencies 20 (BIC) / 166 (SCAC): BIC does not issue carrier codes; what do partners send? | Samples: `MSCU:172:20`, `CRX:172:20`. |

## Stowage cell, equipment, ports

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-V2-LOC-1 | p. 23 | Ports: examples #1–#3 encode the same route three ways. In #2, `LOC+11` = transshipment port (first POD) and `83` = final; in #1/#3, `11` = final POD. `ports.discharge` therefore cannot tell "port where the vessel unloads it" from "final POD". SMDG recommends #1. | |
| Q-V2-LOC-2 | p. 22–23 | Terminal in C519 with 1131 `TER` and agency 306, "defined in D.02B and later" while the message is D.95B. Remark 1 says C519 is "only relevant if no UN-locodes are used", contradicting remark 4 (terminal code in C519 beside a UN/LOCODE). §5.2 examples send `LOC+11+CAVAN+VTM` (no `:TER:306`). | |
| Q-V2-LOC-3 | p. 13 vs pp. 44–45 | `LOC+147` C517.3055 is R, but §5.2 examples send `LOC+147+0020082` without `::5`. | |
| Q-V2-LOC-4 | p. 9, p. 22 | C517 3055 allows `6` (UN/ECE), `112` (US Census Schedule D/K) and `ZZZ` (agreed), but the model keeps only the code. `BPL-HDR-003` and `BPL-PRT-002` therefore never report a v2 port that is not shaped like a UN/LOCODE (`[A-Z]{2}[A-Z2-9]{3}`); a Schedule D code is four digits. | Needs the agency kept in `PortRef` to do better. |
| Q-V2-EQD-1 | p. 26, p. 35 vs pp. 36–41 | Break-bulk reference: §5.1 prose `BB` + POL + 5 digits (`BBDEHAM00001`); `EQD` remark and every example `DEHAM00001`. Examples also reuse `DEHAM00004` for two different pieces (1c, 1e) and give `MEA` 10500 kg for a "105 tons" piece (1d). | Authored fixtures avoid break-bulk. |
| Q-V2-EQD-2 | p. 25 vs pp. 27, 38–41 | Ids must be "one continuous string" but examples use `ECTU 4235876`, `ABCD 3223899` (space). Example ids mostly fail the ISO 6346 check digit (`ABCU1234567`, `DEFU1234567`, `SCXU2387653`, `ECTU4246733`); `HALO…` is not a U-category id. Size codes `4361`, `4960` are pre-1995 ISO codes. | Checked with the throwaway M1c script. |
| Q-V2-EQD-3 | p. 25 | No way to declare an id as non-ISO (no C237.1131). The validator can only report "invalid ISO" vs v3's "declared non-ISO". | design §8.2. |
| Q-V2-EQD-4 | p. 26 | EQD remark 3 refers to "chapter 3, paragraph 3.1 Break-bulk cargo" (it is ch. 5.1). §5.1 says break-bulk "is to be identified as B/B in segment FTX" but examples only use `FTX+AAA+++1 PIECE MACHINERY`; `EQD+BB` is the only machine marker. | |
| Q-V2-NAD-1 | p. 28 | grp3 `NAD` allows only `CA` (carrier of the cargo). Samples send `NAD+CF`. Is v2 `CA` the same party as v3 `CF` (container operator)? Mapping keeps the qualifier. | EXCELEDI D95B. |
| Q-V2-NAD-2 | p. 28 | v2 `NAD+CA` code lists are 1131 `172` with agency 20 (BIC), 166 (SCAC) or ZZZ (agreed); none is the SMDG Liner Code List of v3 (`LINES`, 306). `BPL-EQD-007` is v3 only and checks only codes sent with `LINES` or agency 306. | p. 28. |

## Weights, reefer, dimensions, DG, free text

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-V2-MEA-1 | p. 18, p. 42 | `VGM` is placed in **6311** (measurement application qualifier, `MEA+VGM++KGM:n`), but the manual's own note says code VGM was introduced in D.15B for **6313**. Strict D.95B validators reject 6311 = `VGM`. May a unit carry both `WT` and `VGM`? §5.2 implies exactly one. | stowcheck samples use `MEA+VGM`. |
| Q-V2-MEA-2 | p. 42, p. 27 | VGM with several containers in one cell "needs bilateral agreement"; a bundle's `MEA` is the total of all units: can it be `VGM`? | |
| Q-V2-TMP-1 | pp. 20–21 | `RNG` 6167 = `4` ("quantity range") while v3 and the samples use `5` (temperature range). Accept 5 in v2? `TMP` n3 with sign and decimals (`-02.5`, `004`): leading zeros and tenths are allowed, so `-18.0` and `-018` are both valid. | EXCELEDI: `RNG+5`. |
| Q-V2-DIM-1 | p. 19 | Over-height is `DIM+9` (v3 uses 13, and v3 9 is undefined). Reference for left/right and front/back is not given (same as Q-DIM-3). `DIM+10` = all external dimensions of non-ISO equipment vs v3 10 = length only. | |
| Q-V2-DGS-1 | pp. 29–31 | C236: three "label markings" for subsidiary labels, but not whether the primary class is repeated first (v3 repeats it). 8078 = IMDG Code page number (edition-dependent, meaningless today). EmS an..6 cannot hold `F-E,S-E`. One `FTX` per `DGS`; `NIL` when only net weight / reference is sent. | |
| Q-V2-FTX-1 | pp. 16–17 | `FTX+HAN`/`CLR`/`SIN` code tables have no list qualifier and no relation to the SMDG `HANDLING` list used by v3; codes overlap in shape only (v2 `OD` vs v3 `OND`). `AAA` is limited to 20 characters although 4440 is an..70. | Kept untranslated with a v2 list marker. |
| Q-V2-EXM-1 | pp. 24, 36–45 | Example typos: `RFF+ET+0120106` (plus instead of colon, p. 24); §5.2 examples use the typographic apostrophe `’` as segment terminator; `LOC+147` without agency (Q-V2-LOC-3). | Examples are not normative (ADR 0002). |
