import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildShowcase } from "./showcase.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
for (const f of buildShowcase()) {
  const path = join(root, "fixtures", "mutations", f.path);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, f.content);
}
console.log("fixtures/mutations regenerated");
