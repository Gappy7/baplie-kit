# Security and privacy

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

## 23. Security & privacy

- Viewer and libraries perform **no network requests** with file contents. Optional online enrichment (BIC API) is opt-in, explicit, and sends only the minimal identifier.
- Parsing is **bounded**: max segment length, max segments, max nesting, timeouts in workers — to resist malicious/oversized inputs.
- MCP server is **read-only**, reads only user-provided paths, never executes content.
- Supply chain: minimal dependencies, lockfile, npm provenance, Dependabot, CodeQL.
