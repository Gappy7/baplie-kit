# Design spec

The design of baplie-kit: what it is, how the packages fit together, the canonical model, the
parser, the rules catalog, data strategy, testing and the roadmap. It was the project README until
v0.1 and is now split by topic. Section numbers (§N) are unchanged, so references such as
"design §11.4" in code, rule docs and ADRs stay valid.

The **MIG of each BAPLIE version is the only source of truth** for segment semantics; this spec
summarizes it (see [`docs/mig`](../mig) and [ADR 0002](../adr/0002-spec-precedence.md)). Where an
ADR and this spec disagree, the ADR wins.

| Section | File |
|---|---|
| §1–3 | [Background](background.md) |
| §4–5 | [Features and quick start (original target)](features.md) |
| §6–7 | [Architecture and repository layout](architecture.md) |
| §8–9 | [Domain primer and canonical model](domain-model.md) |
| §10 | [Parser specification](parser.md) |
| §11 | [Validation rules catalog](rules-catalog.md) |
| §12 | [Diff engine (v0.2)](diff-engine.md) |
| §13 | [CLI specification](cli.md) |
| §14 | [3D / 2D viewer](viewer.md) |
| §15–16 | [MCP server and Agent Skill (v0.2)](mcp-and-skill.md) |
| §17 | [Data strategy](data-strategy.md) |
| §18 | [Synthetic plan generator and mutation engine](synthetic-data.md) |
| §19 | [Testing strategy](testing.md) |
| §20 | [Tooling, conventions and CI](tooling-ci.md) |
| §21 | [Roadmap and milestones](roadmap.md) |
| §22 | [Implementation guide](implementation-guide.md) |
| §23 | [Security and privacy](security-privacy.md) |
| §24 | [Licensing of code and data](licensing.md) |
| §25–26 | [Disclaimer and references](disclaimer-references.md) |

User-facing documentation is in the [project README](../../README.md); the per-rule pages are in
[`docs/rules`](../rules/README.md).
