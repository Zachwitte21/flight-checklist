---
name: audit-code-health
description: Audit for dead code and stale docs and commands. Runs from its routine; also run by hand with /audit-code-health.
---

# Audit: code-health

Follow `.claude/audit/run.md` with these settings.

- cadence: every 2 weeks · full sweep: every run
- finder: sonnet · method: docs
- watch: `**/README.md`, `**/CLAUDE.md`, `.claude/rules/**`, `package.json`, `docs/**`, `src/**`
- reads: the watch paths
- tools: none

## Look for

- A command, script name or file path in a README, `CLAUDE.md` or rule that no longer exists.
- A doc that describes behaviour the code no longer has.
- An export or file that nothing imports (grep every import before claiming it).

## Skip

- Outdated packages (Dependabot owns them).
- Files loaded by convention (Expo Router routes, tests, config).
- Wording and style.
