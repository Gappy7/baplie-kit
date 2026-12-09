# baplie-kit

Command line for BAPLIE stowage plans (SMDG 2.2.1 and 3.1.x): validate, inspect, summarise and
export. Built on [`@baplie-kit/core`](https://www.npmjs.com/package/@baplie-kit/core) and
[`@baplie-kit/validate`](https://www.npmjs.com/package/@baplie-kit/validate). Files are read
locally; nothing is sent anywhere except the optional `refdata fetch`.

> **Not for operational safety decisions.** `baplie-kit` is a data-quality and visualization tool.
> It is not a loading computer, not a stability or lashing calculator, and not a substitute for
> approved onboard software, the IMDG Code, or the judgment of qualified vessel planners. Do not use
> it as the sole basis for operational safety decisions.

## Install

```sh
npx baplie-kit validate ./arrival.edi     # no install
npm install -g baplie-kit                 # or install it
```

Requires Node ≥ 22.

## Usage

```sh
baplie-kit validate <file...>        # parser and rule diagnostics ("-" reads stdin)
baplie-kit inspect <file>            # header, counts and anomalies
baplie-kit summary <file> --by pod,type
baplie-kit export <file> --format csv [--fields id,pod,vgmKg]
baplie-kit refdata fetch             # download UN/LOCODE and SMDG lists into your cache
baplie-kit refdata info              # which reference data is available
```

| Option | |
|---|---|
| `--format text\|json\|sarif` | `validate` output (SARIF for code-scanning in CI) |
| `--preset recommended\|strict` | rule preset; `--config` or a `.bapliekitrc.json` tunes single rules |
| `--fail-on error\|warning\|never` | exit code threshold (default `error`) |
| `--no-refdata` | skip rules that need reference data |
| `--verbose` / `--quiet` | also show infos / only errors |

Exit codes: `0` ok · `1` findings at or above `--fail-on` · `2` usage or config error · `3`
unreadable input · `4` reference data could not be fetched. Run `baplie-kit --help` for everything.

### Reference data

UN/LOCODE and the SMDG terminal and liner lists cannot be redistributed, so they are not in the
package. `baplie-kit refdata fetch` downloads them from their publishers into your user cache;
until then the rules that depend on them are skipped (and `validate` says so).

## Links

- [Project README](https://github.com/Gappy7/baplie-kit#readme) · [live demo](https://gappy7.github.io/baplie-kit/)
- [Rule catalogue](https://github.com/Gappy7/baplie-kit/blob/main/docs/rules/README.md) · [Issues](https://github.com/Gappy7/baplie-kit/issues) · MIT licence
