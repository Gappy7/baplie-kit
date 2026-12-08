import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseBaplie } from "../../src/index.js";

const root = fileURLToPath(new URL("../../../../fixtures/authored/v3/", import.meta.url));
const snap = (n: string) => fileURLToPath(new URL(`./__snapshots__/${n}.json`, import.meta.url));
const run = (n: string) => parseBaplie(new Uint8Array(readFileSync(`${root}${n}.edi`)));

// One snapshot per authored fixture. Existing names are kept: v3 `NN.json`, v2 `v2-NN.json`.
const v2root = fileURLToPath(new URL("../../../../fixtures/authored/v2/", import.meta.url));
const fixtures = (dir: string) =>
  readdirSync(dir)
    .filter((f) => f.endsWith(".edi"))
    .map((f) => f.slice(0, -4))
    .sort();

describe("golden: authored fixtures end to end", () => {
  it.each(fixtures(root).map((n) => [n, n.slice(0, 2)]))("v3 %s", async (n, id) => {
    await expect(`${JSON.stringify(run(n), null, 2)}\n`).toMatchFileSnapshot(snap(id as string));
  });
  it.each(fixtures(v2root).map((n) => [n, `v2-${n.slice(0, 2)}`]))("v2 %s", async (n, id) => {
    const r = parseBaplie(new Uint8Array(readFileSync(`${v2root}${n}.edi`)));
    await expect(`${JSON.stringify(r, null, 2)}\n`).toMatchFileSnapshot(snap(id as string));
  });
});

describe("authored v3 fixtures follow the reference", () => {
  const names = [
    "01-full-final-sizes-vgm-empty",
    "02-full-final-reefer",
    "03-full-final-dangerous-goods",
    "04-full-final-oog-blocked",
    "05-partial-draft-tbn-nonISO-vgm-docs",
  ];
  it.each(names)("%s: no diagnostics, nothing unmapped", (n) => {
    const r = run(n);
    expect(r.diagnostics).toEqual([]);
    expect(r.plan.extensions.unmapped).toBeUndefined();
    expect(r.plan.meta.family).toBe("v3");
    expect(r.plan.meta.bapliVersion).toBe("3.1");
  });
  it("counts match CNT+8 for every location", () => {
    for (const n of names) {
      for (const l of run(n).plan.locations) {
        expect(l.declaredCount).toBe(l.equipment.length);
      }
    }
  });
  it("02: reefer settings", () => {
    const eq = run("02-full-final-reefer").plan.locations.map((l) => l.equipment[0]);
    expect(eq.map((e) => e?.reefer?.setTemp?.value)).toEqual([-18, undefined, 5.5, undefined]);
    expect(eq[1]?.reefer?.range).toEqual({ unit: "CEL", min: -20, max: -16 });
    expect(eq[3]?.reefer).toMatchObject({ active: true, settingUnknown: true });
    expect(eq[2]?.handling).toEqual([{ code: "RFF", list: "HANDLING" }]);
    expect(eq[0]?.extensions?.hsCodes).toEqual(["02"]);
  });
  it("03: dangerous goods with attributes and contacts", () => {
    const dgs = run("03-full-final-dangerous-goods").plan.locations.flatMap((l) =>
      l.equipment.flatMap((e) => e.dangerousGoods),
    );
    expect(dgs.map((d) => d.unNumber)).toEqual(["1263", "1789", "3082"]);
    expect(dgs[1]).toMatchObject({
      properShippingName: "HYDROCHLORIC ACID",
      segregationGroups: [".1"],
      packingGroup: "2",
    });
    expect(dgs[2]).toMatchObject({ technicalName: "KIT TEST SOLVENT", specialHazards: ["P"] });
    expect(dgs[0]?.contacts[0]?.comms).toHaveLength(2);
  });
  it("04: blocked locations and out-of-gauge", () => {
    const r = run("04-full-final-oog-blocked").plan;
    const blocked = r.locations.filter((l) => l.status === "blocked");
    expect(blocked.map((l) => l.blockReason?.code)).toEqual([
      "LOST",
      "LOST",
      "ACCESS",
      "CONTAM",
      "DAMAGE",
      "RESRVD",
    ]);
    expect(blocked[0]?.blockedBy).toBe("DMYU2000087");
    expect(blocked[3]?.blockReason?.text).toBe("CLEANED IN SGSIN");
    expect(r.locations[0]?.equipment[0]?.oog).toEqual({
      height: { value: 28, unit: "CMT" },
      left: { value: 15, unit: "CMT" },
    });
  });
});
