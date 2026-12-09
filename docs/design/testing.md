# Testing strategy

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

## 19. Testing strategy

| Level | Tooling | What |
|---|---|---|
| Unit | Vitest | Tokenizer edge cases, check digits, position parsing, each rule |
| Golden | Vitest snapshots | Public samples → canonical JSON (reviewed by hand once) |
| Property-based | fast-check | `parse(write(model)) ≡ model`; tokenizer never throws on arbitrary bytes; position normalization idempotent |
| Mutation fixtures | custom runner | For each mutated file: **expected rule fires, no unexpected errors** → precision/recall report per rule |
| Fuzzing | fast-check / jsfuzz | Malformed EDIFACT, huge segments, wrong charsets |
| Performance | Vitest bench | 24 000-TEU plan: tokenize, parse, validate budgets enforced in CI |
| E2E viewer | Playwright | Drop file → render → click diagnostic → camera focuses slot; screenshot diffs |
| MCP | MCP Inspector + scripted client | Each tool schema, pagination, error cases |
| Skill | Eval prompts | Trigger accuracy + correct workflow on sample files |

Coverage target: ≥ 90 % for `edifact`, `core`, `validate`.
