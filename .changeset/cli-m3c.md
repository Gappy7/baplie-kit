---
"baplie-kit": minor
---

Add the command line: `validate` (text, JSON and SARIF 2.1.0 output, stdin with `-`, `--fail-on`,
`--preset`, `.bapliekitrc.json` discovery or `--config`), `inspect`, `summary --by` and
`export --format json|csv`. Exit codes: 0 ok, 1 findings, 2 usage or config error, 3 unreadable
input.

Node 20 is no longer supported: `engines` is `>=22`.
