import { expect, it } from "vitest";
import { TITLE } from "../src/App.js";

it("has a title", () => {
  expect(TITLE).toBe("baplie-kit viewer");
});
