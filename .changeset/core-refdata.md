---
"@baplie-kit/core": minor
---

Add `createRefData(datasets)` and the `@baplie-kit/core/refdata` subpath. The object it returns
satisfies the `RefData` interface of `@baplie-kit/validate` (UN/LOCODE, SMDG terminal and liner
lookups, IMDG classes), with a lookup only for the datasets given. The subpath embeds the IMDG
classes (ODC-PDDL-1.0) and a manifest of every dataset's version and count; UN/LOCODE and the SMDG
lists are not redistributable and are built on the user's machine instead.
