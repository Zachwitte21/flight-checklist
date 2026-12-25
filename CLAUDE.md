# Flight Checklist

An iOS + Android app for pilots to run aircraft checklists. Bundled checklists come from the aircraft's POH/AFM; pilots can copy them and write their own. Expo Router + React Native, TypeScript, no backend.

| Path | Holds |
| --- | --- |
| `src/app/` | Routes only. Every file is a screen or a `_layout.tsx` |
| `src/` (other) | Components, hooks, storage, constants |
| `content/checklists/` | Bundled checklist JSON, with source and sign-off (see its `README.md`) |
| `docs/` | `dependencies.md`, ADRs in `decisions/` |

- Before handing back: `npm run check` (types, lint, tests, repo checks). CI runs the same on every pull request.
- Deep-dive notes live in `.claude/rules/*.md` and load when you touch matching files. Read one by hand when a change reaches its topic from elsewhere.
- Tickets are GitHub issues.

## Hard rules

These are safety rules for a cockpit. Changing one takes the owner's explicit yes and an ADR.

- **Never write, edit, reorder or "fix" a real aircraft checklist item on your own.** Content comes only from a POH/AFM the owner supplies, copied exactly, with its document and revision. Never fill a gap from memory or training data. If the source looks wrong, say so and leave it. Never run `checklist:approve` or write an `approval` block.
- **Fully offline.** Every feature works in airplane mode. No screen waits on a network, no network calls, no analytics, ads, crash reporting or over-the-air updates.
- **Never lose or skip.** Progress through a checklist survives an app kill, a call and a restart. Nothing auto-checks, auto-advances past an unchecked item, or reorders. Content never changes under a checklist in progress, including after an app update or an edit.
- **Reference only.** The app says the POH/AFM governs (`REFERENCE_NOTICE`). No "FAA approved", "certified" or similar anywhere.
- **Cockpit readable.** Large touch targets, night mode, high contrast, system text size honored, screen stays awake during a checklist (`.claude/rules/ui.md`).
- **Never commit or push unless asked.** Make changes, run checks, summarize, stop. When asked, commit as `type: description` (feat, fix, refactor, docs, test, chore, perf, ci). Exception: a cloud session commits and pushes its own `ai/*` branch when its instructions ask; never push `main`, and open a PR only when asked.
- Stage explicit paths, never `git add -A` / `git add .`. Never commit a `.env*` file (`.env.example` excepted). No `--no-verify`, no force-push to `main`.
- **No new runtime dependency without the owner's yes** and a row in `docs/dependencies.md`.
- Never submit to a store or publish a build (`eas submit`, `eas update`) without being asked.

## How to work

- State assumptions, surface ambiguity and simpler options, ask when unclear. Push back when warranted.
- Minimum code that solves the problem. No speculative features, abstractions or configurability.
- Surgical diffs: match existing style, don't touch adjacent code. Remove only the orphans you created; mention unrelated dead code instead of deleting it.
- Turn tasks into verifiable goals (failing test, then fix). Reproduce a bug before fixing it; if you can't, say so.
- Verify third-party APIs against the installed source in `node_modules/` before writing against them. Training-data API shapes for Expo and React Native are unreliable.
- Install Expo packages with `npx expo install <pkg>`, so versions match the SDK. `ios/` and `android/` are generated; never edit them by hand.
- Type checks passing is not the feature working. Look at UI changes on a simulator or device; in a cloud session with neither, say the screen was not looked at.

## Code conventions

- **Comments: one `//` line, two only if it truly can't fit, the why only.** No `// ----` dividers, no filler. `check-conventions.mjs` fails stacked `//` lines and `/* */` prose.
- **No AI-tell prose** in code, comments, commits, PRs or app copy: no em dash or en dash (use `-`), no filler phrases. `check-conventions.mjs` holds the word list (`AI_TELLS`); commits and PRs are on you.
- Files stay under ~500 lines, split along a real boundary. CI fails any file over 600.
- `as const` for static config tables. `import type` for type-only imports. Match neighbors' import order.

## End of ticket

1. `/simplify` on the change.
2. `npm run check` passes.
3. Update `README.md` if commands or setup changed. Record a non-obvious gotcha here or in the matching `.claude/rules/` file.
4. Stored data shape changed: say how existing installs migrate.
5. Stop and summarize. List what needs a look on a device. Don't commit.

## Reviews and findings

Deliver Markdown, never a raw JSON blob. `/code-review` also applies `REVIEW.md`. For `/code-review`: a ranked list with severity, `file:line`, one-line issue, and failure scenario. Then verify each finding's load-bearing claim against the code and grade them in a table (`#`, verdict: ✅ Real / ⚠️ Minor edge / 🟡 Hygiene / ❌ Retract, one-line reason). End with a bottom line: what's worth acting on vs ignoring.
