import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseBaplie, type StowagePlan } from "../../src/index.js";

const fx = fileURLToPath(new URL("../../../../fixtures/authored/", import.meta.url));
const run = (p: string) => parseBaplie(new Uint8Array(readFileSync(`${fx}${p}`)));

/**
 * Cross-version equivalence (ADR 0003): `v2/08-…` and `v3/06-…` describe the same stowage and must
 * map to the same canonical model. What is compared is everything the two versions can both say:
 * voyage, vessel, ports, locations, positions, equipment, weights, reefer, out-of-gauge, dangerous
 * goods, booking reference and free text.
 *
 * Ignored, because one version cannot express it or spells it differently:
 * - `meta` (family, version, directory, association code, scope/stage, UNB data);
 * - raw spans: `plan.source`, `source`, `sourceGroups` (segment indexes differ);
 * - `extensions` at plan and equipment level (version-specific data: v2 BGM function, v3 parties…);
 * - `StowageLocation.declaredCount` (v3 `CNT+8` has no v2 counterpart);
 * - `Equipment.idList` (v3 `6346`; v2 has no code list on EQD);
 * - `voyage.vessel.operator` list and agency (v2 `172`/`ZZZ`, v3 `LINES`/`306`); the code is kept;
 * - `DangerousGood.amendment` (v3 8092 is mandatory, v2 has none);
 * - `voyage.dates`: v2 DTM 201 has a 2-digit year and no `iso` (Q-V2-DTM-1). Compared separately:
 *   the v2 raw value must equal the v3 raw value without its century.
 */
const DROP = new Set([
  "source",
  "sourceGroups",
  "extensions",
  "declaredCount",
  "idList",
  "amendment",
]);

function canonical(plan: StowagePlan): unknown {
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") {
      return Object.fromEntries(
        Object.entries(v)
          .filter(([k]) => !DROP.has(k))
          .map(([k, x]) => [k, walk(x)]),
      );
    }
    return v;
  };
  const { meta: _meta, ...rest } = plan;
  const out = walk(rest) as {
    voyage: { dates?: unknown; vessel: { operator?: { code: string } } };
  };
  out.voyage.dates = undefined;
  const op = plan.voyage.vessel.operator;
  if (op) out.voyage.vessel.operator = { code: op.code };
  return out;
}

describe("cross-version equivalence: v2/08 and v3/06 describe the same stowage", () => {
  const v2 = run("v2/08-equivalence-with-v3-06.edi");
  const v3 = run("v3/06-equivalence-with-v2-08.edi");

  it("both map without error diagnostics and nothing unmapped", () => {
    for (const r of [v2, v3]) {
      expect(r.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
      expect(r.plan.extensions.unmapped).toBeUndefined();
    }
    expect([v2.plan.meta.family, v3.plan.meta.family]).toEqual(["v2", "v3"]);
  });
  it("the canonical models are equal", () => {
    expect(canonical(v2.plan)).toEqual(canonical(v3.plan));
  });
  it("is not vacuous: the model carries the stowage", () => {
    const eq = v2.plan.locations.flatMap((l) => l.equipment);
    expect(eq.map((e) => e.id)).toEqual([
      "KITU6000012",
      "KITU6000028",
      "KITU6000033",
      "KITU6000049",
      "KITU6000054",
    ]);
    expect(eq.map((e) => e.weights)).toEqual([
      { vgmKg: 18450 },
      { grossKg: 24800 },
      { grossKg: 21300 },
      { vgmKg: 22600 },
      { grossKg: 2250 },
    ]);
    expect(eq[0]).toMatchObject({
      bookingRefs: ["BKG6001"],
      freeTexts: [{ qualifier: "AAA", text: "KIT TEST GOODS" }],
      ports: { discharge: { unlocode: "NLRTM", terminal: "RWG" } },
    });
    expect(eq[1]?.reefer).toMatchObject({
      active: true,
      setTemp: { value: -18.5, unit: "CEL" },
      range: { unit: "CEL", min: -20, max: -16 },
    });
    expect(eq[1]?.ports.finalDestination).toEqual({ unlocode: "FRPAR" });
    expect(eq[2]?.dangerousGoods[0]).toMatchObject({
      imdgClass: "3",
      unNumber: "1263",
      packingGroup: "3",
      emsNumber: "F-E",
      mfag: "310",
      properShippingName: "PAINT",
    });
    expect(eq[3]?.oog).toEqual({ height: { value: 25, unit: "CMT" } });
    expect(eq[4]?.fullEmpty).toBe("empty");
  });
  it("the voyage dates agree; v2 keeps the 2-digit year raw", () => {
    for (const k of ["atd", "eta"] as const) {
      const a = v2.plan.voyage.dates[k];
      const b = v3.plan.voyage.dates[k];
      expect(a?.iso).toBeUndefined();
      expect(b?.iso).toBeDefined();
      expect(`20${a?.raw}`).toBe(b?.raw);
    }
  });
});
