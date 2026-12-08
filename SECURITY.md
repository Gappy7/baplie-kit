# Security policy

## Supported versions

Only the latest minor release line receives security fixes.

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private reporting:
**Security → Advisories → Report a vulnerability** on this repository.

Include: affected package and version, a minimal reproduction (anonymized input), and impact.
We aim to acknowledge within 72 hours and to publish a fix or mitigation within 30 days.

## Scope

In scope: parser crashes or hangs on crafted input (DoS), excessive memory use, path traversal in the CLI/MCP server, any network transmission of file contents, supply-chain issues in published packages.
