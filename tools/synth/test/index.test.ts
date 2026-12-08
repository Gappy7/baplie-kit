import { expect, it } from "vitest";
import { SYNTH_PLACEHOLDER } from "../src/index.js";

it("exports a placeholder", () => {
  expect(SYNTH_PLACEHOLDER).toBeDefined();
});
