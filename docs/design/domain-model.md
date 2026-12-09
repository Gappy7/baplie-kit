# Domain primer and canonical model

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

## 8. Domain primer

### 8.1 Stowage position (Bay / Row / Tier)

Positions are encoded **`BBBRRTT`** (7 digits, ISO 9711 format, used in `LOC+147`):

| Part | Meaning | Convention |
|---|---|---|
| `BBB` | Bay (fore → aft) | **Odd** bays = 20' slots (001, 003, 005…). **Even** bays = 40'/45' positions spanning two odd bays (002 = 001 + 003). |
| `RR` | Row (athwartships) | `00` = centerline (if odd number of rows); **odd** rows to **starboard**, **even** rows to **port**, increasing outward. |
| `TT` | Tier (vertical) | **Even** numbers. In hold typically `02, 04, 06…`; on deck typically from `80` or `82` upward (see SMDG recommendation on tier numbering). |

Example: `0200688` → bay 020 (40' position over bays 019+021), row 06 (port side), tier 88 (on deck).

Wikipedia and many tools show the 6-digit `BBRRTT` legacy form; the parser accepts both and normalizes to 7 digits.

### 8.2 Container identification (ISO 6346)

`SUDU1234569` = owner code `SUD` + category `U` + serial `123456` + check digit `9`.
Check digit: letters map to values (A=10, skipping multiples of 11 → B=12…), weights `2^i`, sum mod 11, mod 10. BAPLIE also carries **non-ISO** equipment numbers (SMDG has a recommendation for these): the validator must distinguish *invalid ISO* from *declared non-ISO*.

### 8.3 Size-type codes (ISO 6346)

4 characters, e.g. `22G1`, `42G1`, `45G1`, `45R1`, `L5G1`, `22T6`:
- 1st char: length (`2` = 20', `4` = 40', `L` = 45', …)
- 2nd char: height/width (`2` = 8'6", `5` = 9'6" high cube, …)
- 3rd–4th: type group + detail (`G` general, `R` reefer, `U` open top, `P` platform/flat, `T` tank…)

Length must be consistent with bay parity (20' in odd bay, 40'/45' in even bay — with known exceptions handled by vessel definitions).

### 8.4 Weights and VGM

Since **1 July 2016**, SOLAS chapter VI regulation 2 requires a **Verified Gross Mass (VGM)** for packed export containers. BAPLIE 3.1 transmits it explicitly (`MEA` with VGM qualifiers); 2.x carries gross weight (`MEA+WT`).

### 8.5 Reefers, dangerous goods, OOG

- **Reefer**: set temperature (`TMP`), optionally range (`RNG`), must be stowed in plug-equipped slots (vessel-aware rule).
- **Dangerous goods**: `DGS` segment (IMDG class, UN number, …). BAPLIE 3 uses the **IMDG Coded Variant List** (free, published by NCB Hazcheck in partnership with SMDG) to disambiguate UN numbers with several variants.
- **Out of gauge**: `DIM` segments for over-length/width/height, which may block adjacent slots.

### 8.6 Ports and parties

- Ports: **UN/LOCODE** (`FRLEH`, `BEANR`, `NLRTM`…), optionally refined with **SMDG Terminal Codes** (child codes of a UN/LOCODE).
- Carriers/operators: **SMDG Liner Code List** (`NAD+CF+HLC:LINES:306`).

---

## 9. Canonical data model

One model for all BAPLIE versions; version-specific data lives in `extensions`. The types are
the reference: [`packages/core/src/baplie/model.ts`](../../packages/core/src/baplie/model.ts), exported
from `@baplie-kit/core`. The reasoning, and what differs from earlier drafts of this section, is in
[ADR 0003](../adr/0003-canonical-model-and-mappers.md). In short:

- `StowagePlan` = `meta` (version `family`, `directory`, `scope` full/partial, `stage`
  draft/final, interchange), `voyage` (vessel, voyage numbers, ports, `DateValue` dates),
  `locations[]`, `source`, `extensions` (incl. `unmapped`). Diagnostics are returned next to the
  plan, not inside it: `parseBaplie(input, options) → { plan, diagnostics }`.
- `StowageLocation` = one per distinct position (a cell declared twice is merged and every
  originating group is kept in `sourceGroups`), `status` occupied/empty/blocked, `blockReason`,
  `equipment[]` (0..9 units, in message order).
- `Equipment` = id and `idKind` (`iso6346` / `non-iso` / `tbn` / `breakbulk` / `missing`), size
  type, weights (`grossKg`, `vgmKg`, `tareKg`), ports, `reefer` (first instance = default setting,
  full `schedule`), `dangerousGoods[]`, `oog` (value + unit per side), handling, booking refs.
- Dates are `DateValue { raw, format, iso? }`: `iso` only for 4-digit years, no century is guessed.
- Positions are normalised to `BBBRRTT` (`iso9711`); `deck` is `unknown` for tiers 72–80 until
  vessel-aware support exists.
- Anything the parser cannot trace to a MIG goes to `extensions.unmapped` (raw segment, group
  path, reason) with a diagnostic; accepted example variants give `BPL-SYN-009`.
