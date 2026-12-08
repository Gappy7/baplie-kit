import { expect, it } from "vitest";
import { VERSION } from "../src/index.js";

it("exports a placeholder", () => {
  expect(VERSION).toBeDefined();
});
