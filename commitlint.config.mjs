/** @type {import('@commitlint/types').UserConfig} */
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [
      2,
      "always",
      [
        "core",
        "edifact",
        "baplie",
        "query",
        "refdata",
        "validate",
        "cli",
        "viewer",
        "synth",
        "data",
        "docs",
        "diff",
        "mcp",
        "skill",
        "deps",
        "deps-dev",
        "repo",
        "release",
      ],
    ],
    "subject-case": [2, "never", ["sentence-case", "start-case", "pascal-case", "upper-case"]],
    "header-max-length": [2, "always", 72],
    "body-max-line-length": [1, "always", 100],
  },
};
