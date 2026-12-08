/// <reference types="node" />
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RULES, renderRuleDoc, renderRuleIndex } from "../src/index.js";
import { DOCS, fixtureFiles } from "./helpers.js";

const update = process.env.UPDATE_RULE_DOCS === "1";
const files = () =>
  [
    ["README.md", renderRuleIndex(RULES)],
    ...RULES.map((r) => {
      const f = fixtureFiles(r.id);
      return [
        `${r.id}.md`,
        renderRuleDoc(r, {
          pass: f.filter((x) => x.startsWith("pass-")),
          fail: f.filter((x) => x.startsWith("fail-")),
        }),
      ];
    }),
  ] as [string, string][];

describe("generated rule docs", () => {
  if (update) {
    it("writes docs/rules", () => {
      mkdirSync(DOCS, { recursive: true });
      for (const [n, c] of files()) writeFileSync(`${DOCS}${n}`, c);
    });
    return;
  }
  for (const [n, c] of files()) {
    it(`${n} is up to date (run pnpm --filter @baplie-kit/validate docs:rules)`, () => {
      expect(existsSync(`${DOCS}${n}`)).toBe(true);
      expect(readFileSync(`${DOCS}${n}`, "utf8")).toBe(c);
    });
  }
});
