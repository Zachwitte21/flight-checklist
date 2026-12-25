# flight-checklist

Aircraft checklists for pilots, on iOS and Android. Offline, reference only: the aircraft's POH/AFM governs.

## Run

```bash
npm ci
```

```bash
npm start
```

## Sound test

Voice needs a real device; the simulator often cannot run Apple's speech models. A Release build runs without the Mac, so it works in airplane mode.

```bash
npx expo run:ios --device --configuration Release
```

## Check

```bash
npm run check
```

## Working with Claude Code

- Rules: `CLAUDE.md`, `REVIEW.md`, `.claude/rules/`.
- `/feature-plan` writes an approved GitHub issue; `/feature <#n>` builds it; `/issue <#n>` fixes a bug.
- `/scan <path|diff>` hunts for issues; `/audit-safety`, `/audit-security`, `/audit-code-health` file what they find as issues (`.claude/audit/routines.md`).
- `/giga-build <goal>` runs several features and bugs as separate sessions.
- Bundled checklists and sign-off: `content/checklists/README.md`.
