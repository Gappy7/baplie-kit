<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-RFR-001 — Set temperature missing on active reefer

| | |
|---|---|
| Default severity | warning |
| Applies to | v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00370-00390, §5.7.1; 2.2.1 pp. 20-21; open questions Q-TMP-1, Q-TMP-2, Q-RFR-1 |

A reefer on a power plug (a temperature group is present) should say what it is set to. The MIG allows several constructs without a set temperature: a range only (RNG), -999 CEL for a plugged unit with unknown setting, and in time-dependent control a first instance sent without C239 on purpose (Q-TMP-1). Whether a bare TMP+2 is valid is not stated (Q-TMP-2, Q-RFR-1), so the default severity is warning. Only a reefer whose instances carry none of a set temperature, a range or -999 is reported. A dry or unplugged reefer has no TMP and is never reported. BAPLIE 2 makes the value mandatory (C239, 2.2.1 p. 20) and the parser then maps no reefer for a bare TMP, so the rule is v3 only.

## Configuration

```json
{ "rules": { "BPL-RFR-001": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-RFR-001/pass-v2-not-applicable.edi`
- pass: `fixtures/rules/BPL-RFR-001/pass-v3-set-range-unknown-or-dry.edi`
- fail: `fixtures/rules/BPL-RFR-001/fail-v3-active-without-set.edi`
