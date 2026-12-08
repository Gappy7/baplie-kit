import { BENCH_PLAN } from "./bench.js";
import { generate, type SynthVersion } from "./generate.js";
import { MUTATORS, mutate } from "./mutate.js";

export interface ShowcaseFile {
  /** Relative to fixtures/mutations. */
  path: string;
  content: string;
}

/** Plan size of the showcase cases: small enough to read, large enough for every mutator. */
export const SHOWCASE_TEU = 60;
const FILE_NAME: Record<SynthVersion, string> = { "3.1": "v3", "2.2.1": "v2" };

/**
 * One small case per mutator and version: `<RULE-ID>/v3.edi`, `v2.edi` and `expected.json`.
 * The seed is the first from 42 up for which the mutator finds a place.
 */
export function buildShowcase(): ShowcaseFile[] {
  const out: ShowcaseFile[] = [];
  for (const m of MUTATORS) {
    const cases: unknown[] = [];
    for (const version of m.versions) {
      for (let seed = 42; seed < 142; seed++) {
        const g = generate({ ...BENCH_PLAN, teu: SHOWCASE_TEU, version, seed });
        const mu = mutate(g, m, seed);
        if (!mu) continue;
        const file = `${FILE_NAME[version]}.edi`;
        out.push({ path: `${m.id}/${file}`, content: `${mu.text}\n` });
        cases.push({ file, version, seed, expected: mu.expected });
        break;
      }
    }
    const meta = {
      synthetic: true,
      rule: m.id,
      description: m.describe,
      requires: m.requires ?? [],
      allowedKnockOn: m.allow ?? [],
      cases,
    };
    out.push({ path: `${m.id}/expected.json`, content: `${JSON.stringify(meta, null, 2)}\n` });
  }
  return out;
}
