# Diff engine (v0.2)

> Part of the [design spec](README.md). Section numbers (§N) are stable and cited across the repo.

## 12. Diff engine (v0.2)

`diff(a, b, { currentPort? })` → typed changeset:

- `discharged` (in A, not in B), `loaded` (in B, not in A)
- `restowed` (same ID, different position), `shifted` (same position, different ID)
- `changed` (same ID & position; field-level changes: weight, POD, reefer temp, DG, handling)
- `unmatched` (no ID: matched by position + attributes, flagged as heuristic)

Matching key: equipment ID; fallback to position. Output: JSON, Markdown summary, and viewer overlay (green = loaded, red = discharged, amber = restowed).
