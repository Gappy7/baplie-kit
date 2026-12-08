import { expect, it } from "vitest";
import { VALIDATE_PLACEHOLDER } from "../src/index.js";

it("exports a placeholder", () => {
  expect(VALIDATE_PLACEHOLDER).toBeDefined();
});
