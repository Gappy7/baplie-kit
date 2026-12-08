/// <reference types="node" />
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseBaplie } from "../../src/index.js";

// Third-party samples: independent check of the mapper (docs/testing-strategy.md). Not
// redistributable, so they are fetched by `pnpm data:fetch`; absent locally → skipped.
const root = new URL("../../../../fixtures/public/", import.meta.url).pathname;
const load = (p: string) => new Uint8Array(readFileSync(`${root}${p}`));
const has = (p: string) => existsSync(`${root}${p}`);

describe.skipIf(!has("edifabric-baplie-sample/Bayplan.edi"))("EdiFabric BAPLIE 3.1 sample", () => {
  // Diagnostics reviewed by hand: the sample is MIG §5.12's example, so it carries its typos.
  // Read lazily: skipIf still runs this body when the file is absent.
  const run = () => parseBaplie(load("edifabric-baplie-sample/Bayplan.edi"));

  it("is detected as 3.1 and mapped", () => {
    const r = run();
    expect(r.plan.meta).toMatchObject({
      family: "v3",
      bapliVersion: "3.1",
      scope: "partial",
      scopeDetail: "LOADONLY",
      stage: "final",
      messageRef: "M-EX1/1",
    });
    expect(r.plan.voyage).toMatchObject({
      voyageNumber: "123W45",
      loadingVoyage: "123E38",
      vessel: { imo: "9354351", name: "ANINA", operator: { code: "HLC", list: "LINES" } },
      portOfDeparture: { unlocode: "BEANR" },
      nextPortOfCall: { unlocode: "FRLEH" },
    });
    expect(r.plan.voyage.dates.ata?.iso).toBe("2013-05-01T21:00");
  });
  it("maps one container and one blocked location", () => {
    const r = run();
    const [a, b] = r.plan.locations;
    expect(a?.position).toMatchObject({ iso9711: "0200688", deck: "deck" });
    expect(a?.equipment[0]).toMatchObject({
      id: "SUDU1234569",
      sizeType: "42U0",
      weights: { grossKg: 22600 },
      oog: { height: { value: 92, unit: "CMT" } },
    });
    expect(b).toMatchObject({
      status: "blocked",
      blockReason: { code: "LOST", list: "STOWLOC" },
      blockedBy: "SUDU123459",
    });
  });
  it("reports exactly the known example variants and the UNT typo (Q-EXM-1)", () => {
    const r = run();
    expect(r.diagnostics.map((d) => `${d.ruleId} ${d.migRef ?? ""}`.trim())).toEqual([
      "BPL-SYN-009 Q-UNB-1",
      "BPL-SYN-009 Q-BGM-2",
      "BPL-SYN-009 Q-BGM-2",
      "BPL-SYN-009 Q-TDT-1",
      "BPL-SYN-009 Q-TDT-1",
      "BPL-SYN-009 Q-BLK-1",
      "BPL-SYN-002",
    ]);
    expect(r.plan.extensions.unmapped).toBeUndefined();
  });
});

describe.each([
  ["exceledi-tests/BAPLIE_D95B.edi", "v2"],
  ["exceledi-tests/BAPLIE_D21B.edi", undefined],
  ["stowcheck-samples/broken-plan.edi", "v2"],
  ["stowcheck-samples/ai-review-cases.edi", "v2"],
] as const)("%s", (p, family) => {
  it.skipIf(!has(p))("does not throw and is recognised", () => {
    const r = parseBaplie(load(p));
    if (family) expect(r.plan.meta.family).toBe(family);
    expect(r.plan.meta.bapliVersion).not.toBe("3.1");
  });
});
