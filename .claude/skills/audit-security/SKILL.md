---
name: audit-security
description: Audit for secrets, risky dependencies, unneeded permissions and weakened CI. Runs from its routine; also run by hand with /audit-security.
---

# Audit: security

Follow `.claude/audit/run.md` with these settings.

- cadence: monthly · full sweep: every run
- finder: sonnet · method: code, lens `security`
- watch: `package.json`, `package-lock.json`, `app.json`, `.github/**`, `.claude/settings.json`, `.claude/hooks/**`, `src/**`
- reads: the watch paths
- tools: `node .github/scripts/check-audit.mjs`

## Look for

The `security` lens.

## Skip

- Moderate and low advisories, and build-time-only packages.
