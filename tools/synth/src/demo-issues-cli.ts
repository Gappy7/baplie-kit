import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildIssuesDemo } from "./demo-issues.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const { text, applied } = buildIssuesDemo();
writeFileSync(join(root, "fixtures", "demo", "feeder-1000teu-issues.edi"), text);
for (const a of applied) {
  const e = a.expected[0];
  console.log(
    `| ${a.mutator.id} | ${a.mutator.describe} | ${e?.position ?? "header"} | ${e?.equipmentId ?? ""} |`,
  );
}
