<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-WGT-003 — VGM missing on full export container

| | |
|---|---|
| Default severity | error |
| Applies to | v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00270 (MEA+AAE+VGM), §5.11 |

SOLAS requires a verified gross mass for every full container loaded on a vessel. In BAPLIE 3 the VGM is MEA+AAE+VGM. By default only containers loaded at the port of departure of this message are checked; set scope to all-full to check every full container. Containers without a port of loading are not checked in the default scope.

## Options

| Option | Default | Description |
|---|---|---|
| `scope` | `"loaded-here"` | loaded-here: full containers whose port of loading is the port of departure; all-full: every full container |

## Configuration

```json
{ "rules": { "BPL-WGT-003": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-WGT-003/pass-v2-not-applicable.edi`
- pass: `fixtures/rules/BPL-WGT-003/pass-vgm-present-and-empty.edi`
- fail: `fixtures/rules/BPL-WGT-003/fail-vgm-missing.edi`
