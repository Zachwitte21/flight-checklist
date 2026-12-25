---
name: audit-safety
description: Audit that checks the app still keeps the cockpit hard rules and files a GitHub issue for each verified problem. Runs from its routine; also run by hand with /audit-safety.
---

# Audit: safety

Follow `.claude/audit/run.md` with these settings.

- cadence: every 2 weeks · full sweep: every run
- finder: opus · method: code, lenses `safety` and `client`
- watch: `src/**`, `content/**`, `.github/scripts/**`, `app.json`
- reads: the watch paths
- tools: `npm run check`

## Look for

The hard rules in `CLAUDE.md`: content shown as stored, progress never lost or skipped, offline, reference only, cockpit readable.

## Skip

- Features that do not exist yet. An empty app has nothing to report.
- Comparing checklist items with memory of an aircraft: only the owner and the source document can judge content.
