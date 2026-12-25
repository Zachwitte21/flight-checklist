# Not a finding

Recorded decisions and known-noise patterns. A finding that matches an entry is retracted with the entry's name. Keep each entry narrow: the pattern, the reason, the source. A vague entry hides real bugs.

## Recorded decisions

- **No backend, accounts or sync.** On-device by decision. Source: `docs/decisions/0001-offline-first-no-backend.md`. Still a finding: any network call.
- **A real checklist failing CI before sign-off.** Intended. Source: `content/checklists/README.md`. Still a finding: any way to ship one unsigned.

## Known noise

- Style, naming, refactor suggestions, and missing tests on their own.
- Generic input validation with no shown harm.
