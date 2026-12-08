/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseBaplie, type StowagePlan } from "@baplie-kit/core";
import type { RefData } from "../src/index.js";

export const FIXTURES = fileURLToPath(new URL("../../../fixtures/rules/", import.meta.url));
export const DOCS = fileURLToPath(new URL("../../../docs/rules/", import.meta.url));

export const parse = (text: string): StowagePlan => parseBaplie(text).plan;
export const readFixture = (rule: string, file: string) =>
  readFileSync(`${FIXTURES}${rule}/${file}`, "utf8");
export const fixtureFiles = (rule: string) =>
  readdirSync(`${FIXTURES}${rule}`)
    .filter((f) => f.endsWith(".edi"))
    .sort();
export const fixtureRules = () =>
  readdirSync(FIXTURES)
    .filter((d) => d.startsWith("BPL-"))
    .sort();

/** Tiny in-test reference data; the real datasets arrive in M4. */
const UNLOCODES: Record<string, { name: string; functions: string }> = {
  DEHAM: { name: "Hamburg", functions: "12345---" },
  NLRTM: { name: "Rotterdam", functions: "12345---" },
  DEMUC: { name: "Muenchen", functions: "--345---" },
};
const TERMINALS: Record<string, string[]> = { DEHAM: ["KITT1", "KITT2"], NLRTM: ["KITT3"] };
const LINERS = new Set(["CMA", "KIT"]);

export const REFDATA: RefData = {
  lookupUnlocode: (code) => UNLOCODES[code],
  lookupTerminal: (unlocode, code) => (TERMINALS[unlocode]?.includes(code) ? {} : undefined),
  lookupLiner: (code) => (LINERS.has(code) ? {} : undefined),
};
