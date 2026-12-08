<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-EQD-003 — Equipment id missing on occupied full container

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00250 (C237.8260 is required, §5.4.8); 2.2.1 p. 25 |

A full container in a location must be identified: the id is required in both versions, and a unit sent without one cannot be matched with bookings or other messages. A not yet known id is sent as TBNx in v3 (never as an empty element). Empty containers, break-bulk, blocks, chassis and on-board equipment are not checked here.

## Configuration

```json
{ "rules": { "BPL-EQD-003": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-EQD-003/pass-v2-ids-present-or-empty.edi`
- pass: `fixtures/rules/BPL-EQD-003/pass-v3-ids-present-or-empty.edi`
- fail: `fixtures/rules/BPL-EQD-003/fail-v2-full-without-id.edi`
- fail: `fixtures/rules/BPL-EQD-003/fail-v3-full-without-id.edi`
