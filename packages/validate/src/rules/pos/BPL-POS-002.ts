import type { Equipment, SourceSpan, StowageLocation } from "@baplie-kit/core";
import type { Finding, Rule } from "../../types.js";

const inGroup = (e: Equipment, g: SourceSpan) =>
  e.source.segmentIndex >= g.segmentIndex &&
  e.source.segmentIndex < g.segmentIndex + g.segmentCount;

/** v2 forms the MIG allows to share a cell: break-bulk, blocks, platforms/flats, half-height. */
function legitSharer(e: Equipment): boolean {
  if (e.kind === "BB" || e.kind === "BL" || e.idKind === "breakbulk") return true;
  const group = e.typeGroup ?? e.sizeType?.charAt(2);
  const height = e.heightCode ?? e.sizeType?.charAt(1);
  return group === "P" || height === "8";
}

export const rule: Rule = {
  id: "BPL-POS-002",
  title: "Two equipment in the same cell",
  severity: "error",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef: "3.1.1 pos 00200, 00300 (§5.3.3); 2.2.1 p. 13, p. 35",
  explanation:
    "Two containers cannot physically occupy the same slot; usually a keying error or a stale position after a restow. Legitimate sharing is excluded: in v3, units in one location with distinct RFF+SQ sequence numbers (empty flats, half-height containers); in v2, break-bulk, blocks, platforms/flats and half-height containers sent as repeated groups with the same LOC+147. A v3 location declared by more than one SG6 is reported even when the sequences differ.",
  check(ctx) {
    const out: Finding[] = [];
    for (const loc of ctx.index.byPosition.values()) {
      if (loc.equipment.length < 2) continue;
      const f = ctx.family === "v2" ? checkV2(loc) : checkV3(loc);
      if (f) out.push(f);
    }
    return out;
  },
};

function where(loc: StowageLocation, e: Equipment) {
  return {
    position: loc.position.iso9711 ?? loc.position.raw,
    ...(e.id !== undefined ? { equipmentId: e.id } : {}),
    source: e.source,
  };
}

const idOf = (e: Equipment) => e.id ?? "(no id)";

function checkV3(loc: StowageLocation): Finding | undefined {
  const units = loc.equipment;
  const second = units[1] as Equipment;
  const names = units.map(idOf).join(", ");
  const groups = loc.sourceGroups.filter((g) => units.some((e) => inGroup(e, g)));
  if (groups.length > 1) {
    return {
      message: `Location ${loc.position.raw} is declared in more than one group with equipment in each: ${names}`,
      location: where(loc, second),
      fix: "Send one SG6 per location with one SG7 per unit and RFF+SQ for the stacking order",
    };
  }
  const seqs = units.map((e) => e.sequence);
  const distinct = seqs.every((s) => s !== undefined) && new Set(seqs).size === seqs.length;
  if (distinct) return undefined;
  return {
    message: `Location ${loc.position.raw} holds ${String(units.length)} units without distinct RFF+SQ sequence: ${names}`,
    location: where(loc, second),
    fix: "Correct the position, or give each unit its RFF+SQ (1 = bottommost) if they legitimately share the location",
  };
}

function checkV2(loc: StowageLocation): Finding | undefined {
  const regular = loc.equipment.filter((e) => !legitSharer(e));
  if (regular.length < 2) return undefined;
  const second = regular[1] as Equipment;
  return {
    message: `Location ${loc.position.raw} holds ${String(regular.length)} units that cannot share a cell: ${regular.map(idOf).join(", ")}`,
    location: where(loc, second),
    fix: "Correct the position of one unit",
  };
}
