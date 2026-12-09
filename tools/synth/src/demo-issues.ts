import { generate } from "./generate.js";
import { MUTATORS, type MultiMutation, mutateMany } from "./mutate.js";

/** Rules shown by the viewer's featured demo; none needs reference data beyond IMDG. */
export const ISSUES_RULES = [
  "BPL-HDR-002",
  "BPL-EQD-001",
  "BPL-EQD-004",
  "BPL-EQD-005",
  "BPL-POS-002",
  "BPL-POS-003",
  "BPL-POS-004",
  "BPL-POS-005",
  "BPL-POS-006",
  "BPL-POS-007",
  "BPL-RFR-001",
  "BPL-RFR-002",
  "BPL-WGT-002",
  "BPL-WGT-003",
  "BPL-DG-001",
] as const;

export const ISSUES_DEMO = { seed: 11, teu: 1000, name: "SYNTH FEEDER" } as const;

/** `fixtures/demo/feeder-1000teu-issues.edi`: the feeder demo with one defect per rule above. */
export function buildIssuesDemo(): MultiMutation {
  const g = generate({
    version: "3.1",
    seed: ISSUES_DEMO.seed,
    teu: ISSUES_DEMO.teu,
    vesselName: ISSUES_DEMO.name,
  });
  const ms = ISSUES_RULES.map((id) => {
    const m = MUTATORS.find((x) => x.id === id && x.plan);
    if (!m) throw new Error(`no plan mutator ${id}`);
    return m;
  });
  return mutateMany(g, ms, ISSUES_DEMO.seed);
}
