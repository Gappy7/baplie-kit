/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseBaplie, type StowagePlan } from "@baplie-kit/core";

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
