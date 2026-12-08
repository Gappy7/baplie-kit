# ADR 0002 — Spec precedence: normative reference over examples

- Status: accepted
- Date: 2026-12-08

## Context

Both SMDG manuals contradict themselves. Examples and use-case chapters show segments that the
segment reference forbids or spells differently: wrong separators, missing agencies, other
qualifiers, ids with invalid check digits (open questions Q-GEN-1, Q-EXM-1, Q-V2-EXM-1 and many
`Q-…` items). The authored fixtures and the future parser come from the same reading of the spec,
so the project needs one rule that decides which text is the reference.

## Decision

1. **Normative reference wins.** When texts disagree, the per-segment reference section is the
   source of truth:
   - BAPLIE 3.1.1: MIG §4.4 (segment positions 00005–00535) and its structure (§4.4 tables,
     pp. 15–18 tree).
   - BAPLIE 2.2.1: chapter 4 "Description" (pp. 1–33), with the chapter 7 diagram for structure.
   Use-case chapters (3.1.1 §5, 2.2.1 ch. 5) are normative only where they add a rule that the
   reference does not contradict (e.g. VGM evidence codes, break-bulk linking). Examples are
   illustrations.
2. **Every deviation is recorded.** A disagreement found between reference and example goes into
   `docs/mig/open-questions.md`. A fixture that follows one reading says so in its sibling `.md`
   with the question id.
3. **Tolerant on input, strict on output.** The parser accepts known example variants (for
   instance `RNG+5` in 2.2.1, `TSR+++1::306` in 3.1.1, a missing `LOC+147` agency) and maps them
   with an `info` diagnostic that names the question id. The validator reports only what follows
   the reference as valid. Variants that are neither in the reference nor in a known example
   go to `extensions.unmapped` with a diagnostic (CLAUDE.md).

## Consequences

- Q-GEN-1 (3.1.1) is settled as a policy; the individual contradictions stay open until SMDG or a
  partner sample answers them.
- A fixture can be valid against the reference and still differ from the MIG's own examples;
  that is expected.
- Shared misreadings are not caught by this rule. Third-party samples are the independent check
  (see `docs/testing-strategy.md`).
