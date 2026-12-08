import { expect, it } from "vitest";
import { CORE_PLACEHOLDER } from "../src/index.js";

it("exports a placeholder", () => {
  expect(CORE_PLACEHOLDER).toBeDefined();
});
