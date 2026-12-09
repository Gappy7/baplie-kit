/** Stowage position parsing: ISO 9711 `BBBRRTT` (design §8.1, MIG 3.1.1 pos 00210, §5.3.1). */

export interface ParsedPosition {
  raw: string;
  scheme: "iso9711" | "stoloc" | "unknown";
  bay?: number;
  row?: number;
  tier?: number;
  /** Normalised `BBBRRTT`; only for scheme `iso9711`. */
  iso9711?: string;
  deck: "hold" | "deck" | "unknown";
  /** RoRo deck number `DD` of a 9-digit `DDBBBRRTT` position. */
  deckNumber?: number;
  /** True when a 6-digit `BBRRTT` was zero-padded to 7 digits. */
  padded: boolean;
}

/**
 * Hold/deck from the tier alone. ISO 9711 starts on-deck tiers at 82, SMDG Rec. #1 at 72 for
 * vessels with 10+ on-deck tiers, so 72–80 stays `unknown` until vessel-aware support (Q-LOC-2).
 */
export function deckOfTier(tier: number): "hold" | "deck" | "unknown" {
  if (tier >= 82) return "deck";
  if (tier < 72) return "hold";
  return "unknown";
}

/**
 * @param list C517.1131 (`9711`, `STOLOC`), @param agency C517.3055 (`5`, `87`). Both optional.
 * Never throws; unparseable input gives scheme `unknown` with the raw text.
 */
export function parsePosition(
  raw: string,
  qualifiers: { list?: string; agency?: string } = {},
): ParsedPosition {
  const digits = /^\d+$/.test(raw);
  const stoloc = qualifiers.list === "STOLOC" || qualifiers.agency === "87";
  if (digits && stoloc && raw.length === 9) {
    const tier = Number(raw.slice(7, 9));
    return {
      raw,
      scheme: "stoloc",
      deckNumber: Number(raw.slice(0, 2)),
      bay: Number(raw.slice(2, 5)),
      row: Number(raw.slice(5, 7)),
      tier,
      deck: "unknown",
      padded: false,
    };
  }
  if (digits && !stoloc && (raw.length === 7 || raw.length === 6)) {
    const padded = raw.length === 6;
    const iso = padded ? `0${raw}` : raw;
    const tier = Number(iso.slice(5, 7));
    return {
      raw,
      scheme: "iso9711",
      bay: Number(iso.slice(0, 3)),
      row: Number(iso.slice(3, 5)),
      tier,
      iso9711: iso,
      deck: deckOfTier(tier),
      padded,
    };
  }
  return { raw, scheme: "unknown", deck: "unknown", padded: false };
}
