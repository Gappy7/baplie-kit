<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-EQD-005 — Reefer data on a non-reefer size-type

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00370, 00380 (§5.7); 2.2.1 p. 20–21 (§3.4); open question Q-EQD-8 |

Temperature data (TMP, RNG) on a unit whose size-type group is general (G), ventilated (V), bulk (B), open top (U) or platform (P) is usually a keying error in the size-type or the id. The design spec also lists "reefer type without reefer data", but the MIG makes that legitimate: a dry or unplugged reefer has no TMP (2.2.1 p. 20) and v3 SG9 only means the unit is plugged (pos 00370), so that half is not reported (Q-EQD-8). Thermal (H), tank (T) and other groups, partial size-types and break-bulk are skipped because the MIG does not say which groups may carry temperature data.

## Configuration

```json
{ "rules": { "BPL-EQD-005": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-EQD-005/pass-v2-reefer-and-dry-reefer.edi`
- pass: `fixtures/rules/BPL-EQD-005/pass-v3-reefer-dry-and-other-groups.edi`
- fail: `fixtures/rules/BPL-EQD-005/fail-v2-temperature-on-general.edi`
- fail: `fixtures/rules/BPL-EQD-005/fail-v3-range-only-on-open-top.edi`
- fail: `fixtures/rules/BPL-EQD-005/fail-v3-temperature-on-general.edi`
