# Review checklist

What `/code-review` checks beyond generic bugs. A finding needs a trigger and a `file:line`; skip style and missing-test nits. Rules and their reasons are in `CLAUDE.md` and `.claude/rules/`.

## Checklist content

- A change under `content/checklists/` matches a source the owner supplied. Any item, order or wording the diff invents is the highest severity.
- No diff writes or edits an `approval` block.
- Displayed text is the stored text: no truncation, ellipsis, auto-capitalization or reformatting that could change an item's meaning.

## Never lose or skip

- Progress is written before the UI says an item is checked, and restored after a kill.
- No path checks, skips, reorders or resets items without a deliberate pilot action. A double tap checks one item, not two.
- An edit or app update cannot change a checklist in progress.
- A stored-shape change migrates old data; a parse failure never silently drops a pilot's checklists.

## Offline and cockpit

- No network call, and no new dependency without a row in `docs/dependencies.md`.
- Touch targets, contrast, night mode and large text hold on the changed screen.

## Not findings

- No accounts, sync or backend: the app is on-device by decision.
- The dev server's own network use.
