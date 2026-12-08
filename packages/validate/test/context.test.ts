import { describe, expect, it } from "vitest";
import { createContext } from "../src/index.js";
import { parse } from "./helpers.js";

const cell = (pos: string, id: string) =>
  `LOC+147+${pos}:9711:5'EQD+CN+${id}:6346:5+22G1:6346:5+++5'NAD+CF+CMA:LINES:306'CNT+8:1'`;
const edi = (cells: string) =>
  `UNB+UNOA:2+A+B+261208:0930+1'UNH+1+BAPLIE:D:13B:UN:SMDG31'BGM+658+1+++38'UNS+D'${cells}UNT+9+1'UNZ+1+1'`;

describe("indexes", () => {
  const ctx = createContext(
    parse(
      edi(
        cell("0010282", "KITU0000015") +
          cell("0030282", "KITU0000020") +
          cell("0020282", "KITU0000036") +
          cell("0010284", "KITU0000041"),
      ),
    ),
  );
  it("byPosition, byEquipmentId, units", () => {
    expect(ctx.index.byPosition.get("0010282")?.equipment[0]?.id).toBe("KITU0000015");
    expect(ctx.index.byEquipmentId.get("KITU0000020")?.[0]?.location.position.iso9711).toBe(
      "0030282",
    );
    expect(ctx.index.units).toHaveLength(4);
  });
  it("byStack is tier-ascending", () => {
    expect(ctx.index.byStack.get("001:02")?.map((l) => l.position.tier)).toEqual([82, 84]);
  });
  it("overlap maps 20' cells to the 40' bay in between", () => {
    const o = ctx.index.overlap.get("002:02:82");
    expect(o?.forty?.equipment[0]?.id).toBe("KITU0000036");
    expect(o?.twenties.map((l) => l.position.bay)).toEqual([1, 3]);
    expect(ctx.index.overlap.get("002:02:84")?.twenties.map((l) => l.position.bay)).toEqual([1]);
  });
  it("is memoised", () => {
    expect(ctx.index.byStack).toBe(ctx.index.byStack);
  });
});
