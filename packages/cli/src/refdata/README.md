Node-only reference-data builders: raw publisher files in, compact JSON out (design §17.4).

They are shared by `data/scripts/build-refdata.ts` (run by Node's native type stripping) and by
`baplie-kit refdata fetch`. Relative imports therefore use the `.ts` extension in this folder.
