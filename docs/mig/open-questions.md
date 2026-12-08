# BAPLIE 3.1.1 — open questions

Points the SMDG MIG v3.1.1 (2015-06-14) leaves unsettled, contradicts itself on, or that later SMDG code-list releases changed. **None is resolved here** unless marked *Resolved* (transcription checks only) (CLAUDE.md: MIG is the source of truth, never guess). Until answered, the parser maps the affected data to `extensions.unmapped` plus a diagnostic where the CLAUDE.md rule applies, and the authored fixtures avoid the point or state which reading they follow.

`§` = MIG section; `pos` = §4.4 position number. "4.4" = the segment reference in §4.4; "ch.5" = §5 use cases/examples.

Suggested resolution routes: SMDG secretariat (`secretariat@smdg.org`), the SMDG BAPLIE/MOVINS working group, or a real-world partner sample.

## General

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-GEN-1 | §4.2, §5 intro | **Which wins when ch.5 examples and §4.4 disagree?** §5 says use cases "shall be implemented in the way as specified here"; §4.2 calls §4.4 the comprehensive reference. The MIG has many mismatches (all listed below). | See Q-BGM-*, Q-TDT-1, Q-DIM-1, Q-ATT-1, Q-RFF-1, Q-EXM-1. |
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

## Locations and positions

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-LOC-1 | pos 00210, ch.5 | C517.1131/3055 (`9711`/`5`) are **R**, but many ch.5 examples omit them (`LOC+147+0011010::5`, `LOC+147+0011010::5'` in §5.8–5.11). Tolerate missing 1131? | |
| Q-LOC-2 | §5.3.1 | Hold vs deck cannot be derived from the tier number alone with the 10+-tier convention (on-deck from `72`): the MIG gives on-deck start values (82, 72) but no upper bound for hold tiers. How to classify tier 72–80 on vessels not using Rec. #1? `Position.deck` stays `unknown` until settled. | §5.3.1, Why-BAPLIE-3 p. 6. |
| Q-LOC-3 | pos 00340, ch.5 | `LOC+12` is used in §5.3.2, §5.3.3, §5.4.7, §5.5 but 12 is not in the allowed 3227 list (9, 11, 64, 65, 68, 70, 76, 83, 97, 198). Examples in §5.7 also give `LOC+11+DEHAM:16:6` with 1131/3055 that 4.4 marks X for C517. Meaning of 12, and are 1131/3055 `16`/`6` tolerated? | |
| Q-LOC-4 | §5.3.1, README §8.1 | The MIG cites ISO 9711 but does not itself state "odd bay = 20', even bay = 40'/45'". Which even bay identifies a **45'** unit, and may a 20' sit in an even bay? README §8.1 states the convention; MIG does not. | §5.4.11 examples place two 20' reefers in bays `025`/`027` of a 40' bay `026`. |
| Q-LOC-5 | pos 00210 | RoRo form `DDBBBRRTT` with `STOLOC`/87 is only sketched; how do deck numbers relate to `Position.deck`? Out of scope for container-vessel v0.1 but must not crash the parser. | |

## Blocked locations

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-BLK-1 | pos 00220, §5.2.2, §5.12 | **`BLOCKING` list vs `STOWLOC`.** 4.4 defines list `BLOCKING` with `ACCESS`, `CONTAM`, `DAMAGE`, `LOST`, `RESRVD`. §5.12 (same MIG) shows `FTX+AGW++LOST:STOWLOC:306`. The SMDG workbook `STOWLOC` (v2021-06-25) uses `LST`, `ACC`, `CTM`, `DMD`, `RVD`, … and states codes were "deleted from former code list BLOCKING". Real files (e.g. `fixtures/public/edifabric-baplie-sample`) use `STOWLOC`. Parser must accept both; mapping table old→new is not published. | STOWLOC change log row 44372. |
| Q-BLK-2 | pos 00220, §5.3.2 | `RESRVD`: the target port exists only in free text (`BB IN KRPUS`, `KRPUS`); no structured field. `CONTAM` text likewise. | |
| Q-BLK-3 | §5.3, pos 00200 | Can one location be both occupied and blocked (e.g. reserved space on top of a container)? Presumably not (blocked = `CNT+8:0`), not stated. | |

## Equipment

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-EQD-1 | pos 00250, §5.4.x | EQD examples `…+22V0:6346:5++2+5` fill 8249 (status; marked **X**) with `2`; and omit `1131` on C237 (`EQD+CN+SMDU1234567+…`). Meaning of `2`? | §5.4.1–5.4.6, 5.8.2. |
| Q-EQD-2 | pos 00250 | `TBNx` ids: must `x` be unique only within the message or across successive BAPLIEs of the same call? How to match a later real id to a `TBN` unit (diff, v0.2)? | §5.4.9. |
| Q-EQD-3 | pos 00270/00260 | Empty containers: must they carry a gross-mass `MEA` (R) and an operator `NAD+CF`? Weight of an empty = tare, but whether `AET` or `T` is expected is not stated. | pos 00270 note: "Required for specification of equipment's weight". |
| Q-EQD-4 | pos 00250 | `%` placeholders in size/type: allowed only in chars 3–4? A fully unknown size is not allowed (first two chars required). Is `L5%%`/`22%%` accepted by ISO-based validation of bay parity? | pos 00250 note. |
| Q-EQD-5 | §5.4.8 | `NONE`-prefix rules (`NONE9000122`, `NONE001`) vs `CNID` marking `U9000122` (valid-looking ISO prefix, no check digit): is an id with 4-letter prefix and no valid check digit `CNID` or invalid ISO? Distinguishing "declared non-ISO" from "invalid ISO" depends on 1131. | §5.4.8, SMDG Rec. #2 (not in repo). |

## Measurements, dimensions

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-MEA-1 | pos 00270, §5.5 | Vertical centre of gravity: 4.4 code is **`BRJ`**; examples use **`VCG`** (`MEA+AAE+VCG+CMT:345`). | |
| Q-MEA-2 | pos 00270, §5.7.2, §3.3.1 | CO₂: 4.4 lists **`BRL`**; §5.7.2 example uses **`ZC2`**; version history says the CO₂ code was "adjusted to directory" in 3.0.1. Which is final? Oxygen `ZO`, humidity `AAO`, air flow `AAS` units (P1/MQH) consistent. | |
| Q-VGM-1 | §5.11, pos 00270, Table 1 | (a) `VGM` as 6313 is "introduced in directory D.15B" yet the message is D.13B: strict D.13B code validators reject it; accepted by the MIG. (b) Can `AET` and `VGM` appear together for one unit, or `T` plus `VGM`? (c) **Resolved (verified from page image, M1c):** Table 1 (p. 136) re-read; the `SHP` row was wrong (C108.4440.4 = verification method, .5 = verification date, had been left empty), fixed in `baplie-3.1.md` §3.8; `DRF`/`SM1`/`SM2` and the `VGM`/`AET` qualifiers were correct. (d) VGM documentation is optional "by agreement": no way to tell from the message that the partner agreed. | |
| Q-DIM-1 | pos 00290, §5.3.2, §5.5 | Which component carries the value: 4.4 `DIM+21+MMT:::648` (height) vs §5.5 `DIM+21+MMT::648` (width position); `DIM+13+CMT+::68` (§5.3.2, plus instead of colon, value in width position); `DIM+7+CMT::15`; §5.4.5 says "code xx" for floor height (21 in 4.4); 4.4 example `DIM+20+MMT:::3220` is described as 3320 mm. | |
| Q-DIM-2 | pos 00290 | `CMT` and `MMT` may differ per segment of one unit; no rounding/precision rule (cm integers vs mm). | |
| Q-DIM-3 | pos 00290, §5.4.6 | Reference direction for **right/left** (7, 8) and **front/back** (5, 6): looking forward? Relation to row parity (odd = starboard in README §8.1, not in MIG). Needed to compute which neighbouring slot is lost. | |
| Q-DIM-4 | §5.4.4 | Precedence when several height qualifiers appear (18/19/20 with 13/17). The MIG says over-heights are relative to the actual height from other DIMs but gives no algorithm for the effective stack height. | |
| Q-BRK-1 | §5.5 notes | "It may be assumed that each [supporting location] takes a third of the mass": normative or illustrative? The note computes 48.9 t per location from an equal split; no rule for unequal support (e.g. athwart). Also `RFF+SRN` appears in the examples for supported breakbulk (4.4 has `EQ`). | |

## Dangerous goods

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-DGS-1 | pos 00450, §5.6.1 | `DGS` examples put the version in 8078 instead of 8092 (`8:35-10`, `3:35-10`) vs `2.1::35-10`; flashpoint `17.0:CEL`, `-4:CEL` vs `n3` format (`055:CEL`): are decimals/negatives legal? CFR49: 8092 is **R** but CFR examples omit it; allowed version strings beyond `35-10`/`36-12` (IMDG amendments 37-14 …) are not listed. EmS written `F-E, S-E` with a space once. | |
| Q-DGS-2 | pos 00460 | No statement which ATT types are mandatory for a DG item (4.4 only says 9019 is required except BNR/PSN/TNM). Is `PSN` mandatory? `AGR`? `UNX` when a CVL variant exists? | §5.6.1 describes types, not obligations. |
| Q-ATT-1 | pos 00460, §5.6.1 | PSN/TNM/BNR layout: 4.4 says C956.1131 = `PSN`/`TNM`/`BNR` (e.g. `ATT+26+BNR:DGATT:306+MEL025/ANS:BNR`); ch.5 uses `:::TEXT` and `…::ZZZ`. `SEG`: 4.4 `.2:IMDG:5:…` vs §5.6.1 `.1:IMDG:54:…` / `IMD:54`; the leading `.` of segregation codes is not explained. `QTY` example uses `DGHAZ` list (§5.6.1-3) vs `DGQTY`. `ATT+26+HAZ+DGATT:306` (plus instead of colon). | |
| Q-ATT-2 | §5.2.3, SMDG workbook | The combined HANDLING/ATTRIBUTES/STOWINS workbook gives BAPLIE 3.x examples `FTX+ACF++FLX:ATTRIBUTES:306` and `HAN+OND`; MIG 3.1.1 only defines `HAN` (HANDLING list) and `FTX+AAY`. Where may ATTRIBUTES and STOWINS codes be carried in 3.1.1 (FTX qualifier `ACF`? `HAN`?). The STOWLOC workbook also shows `ATT+28+…:STLATT`. | Not defined in MIG. |

## Temperature

| ID | Ref | Question | Evidence |
|---|---|---|---|
| Q-TMP-1 | pos 00380, §5.7.1 | **Time-dependent settings.** 4.4: "advised to transmit the first instance without [C239]" so old receivers do not misread; §5.7.1: receivers that skip later instances treat the first as the **default setting**; example 5.7.1-3 sends the default setting in the first instance **and** repeats it with a `DTM` in the second. Also `RNG+5+CEL:4-24:-21` in 4.4 is garbled (probably `-24:-21`). Whether `DTM` may appear on the first instance is not stated (D = required from the second). | |
| Q-TMP-2 | pos 00380 | `-999 CEL` ("plugged in, setting unknown") — does it also apply to `FAH`? Is `TMP+2` alone (no composite, no RNG) valid for a plugged reefer? | |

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
