<!-- Generated from the rule metadata (pnpm --filter @baplie-kit/validate docs:rules). Do not edit. -->
# BPL-PRT-003 — Port of discharge equals the current port

| | |
|---|---|
| Default severity | warning |
| Applies to | v2, v3 |
| Requires | nothing |
| MIG reference | 3.1.1 pos 00170 (LOC 5), pos 00340 (LOC 11); 2.2.1 p. 9 (LOC 5), p. 22 (LOC 11); open question Q-PRT-1 |

A BAPLIE describes the vessel as it leaves the port in LOC+5 ("place of departure" in 3.1.1 pos 00170, "sender's port" in 2.2.1 p. 9, with ETD and ATD); that port is the current port in both versions. A unit still on board whose port of discharge (LOC+11) is that same port should have been discharged. The rule is skipped when the message has no LOC+5. Only the UN/LOCODE is compared, not the terminal. The MIG does not say whether a message sent before the call completes (stage draft) shows the state before or after discharge (Q-PRT-1), hence the warning.

## Configuration

```json
{ "rules": { "BPL-PRT-003": "warning" } }
```

## Fixtures

- pass: `fixtures/rules/BPL-PRT-003/pass-v2-later-discharge-port.edi`
- pass: `fixtures/rules/BPL-PRT-003/pass-v3-current-port-unknown.edi`
- pass: `fixtures/rules/BPL-PRT-003/pass-v3-later-discharge-port.edi`
- fail: `fixtures/rules/BPL-PRT-003/fail-v2-discharge-at-current-port.edi`
- fail: `fixtures/rules/BPL-PRT-003/fail-v3-discharge-at-current-port.edi`
