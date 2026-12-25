# Scan lenses

Each finder gets one section. A lens says where to look and what counts; the finder still reports only what it can trace end to end.

## safety

The hard rules in `CLAUDE.md`, as a pilot meets them.
- Displayed items differ from stored content: truncation, reformatting, wrong order, wrong checklist for the aircraft.
- Progress lost or wrong after a kill, call, restart, edit or app update. A double tap checking two items.
- Anything auto-checked, auto-advanced past an unchecked item, or reset without a deliberate action.
- A network call, or a screen that needs one.
- A certification or approval claim; a missing reference notice.
- A way for unsourced or unsigned content to ship (`.github/scripts/check-checklists.mjs`).

## correctness

Logic that produces the wrong result for a real input.
- Wrong branch, off-by-one, missing await, swallowed error that loses data, race between two writes.
- Stored-shape changes with no migration; a parse error that drops data.
- Not a finding: style, naming, refactors, missing tests on their own.

## client

- Accessibility and cockpit use (`.claude/rules/ui.md`): small targets, clipped text at large sizes, unreadable dark mode, state shown by color only, missing labels, screen sleeping mid-checklist.
- Deep-link or route params trusted without checks.

## security

- Secrets in the repo, the bundle or logs.
- A new dependency with no row in `docs/dependencies.md`, or a permission in `app.json` the app does not need.
- CI or hook changes that weaken a check.
