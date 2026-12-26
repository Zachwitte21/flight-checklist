# 0002: SQLite on the device

Date: 2026-12-25. Status: accepted.

Lists and progress are stored in one SQLite file through `expo-sqlite`, chosen by the owner over a plain JSON file.

- `checklists`: `id`, `bundled_id`, `name`, `icon`, `is_sample`, `position`, `created_at`, `updated_at`.
- `checklist_items`: `id`, `checklist_id` (deleting a list deletes its items), `bundled_id`, `position`, `text`, `response`, `status` (`todo` or `done`), `created_at`, `updated_at`.

Ids are random UUIDs, so rows from two devices would not clash if lists ever sync. ADR 0001 still holds: nothing syncs now. Times are milliseconds since 1970, UTC.

Bundled checklists were copied in on first launch, with their permanent ids in `bundled_id`. After that the app never rewrites the text of a stored item, so an app update cannot change a checklist in progress.

Update 2026-12-26: the made-up sample lists are gone, and a new install starts empty. Schema version 3 deletes the samples (`is_sample = 1`) from older installs and leaves the pilot's own lists. `bundled_id` and `is_sample` stay for real bundled content, which needs its own step to copy it in.

Update 2026-12-26: the pilot can edit a saved list. Opening the editor changes nothing. Saving writes the new wording and clears every check in one transaction, so no check carries over to changed content; with items checked, the app asks first. Kept items keep their ids. The schema is unchanged.

Consequences:

- Progress is the `status` on each item. There is no history of past flights.
- Shipping changed or new bundled content needs its own step that leaves a checklist in progress alone. Once real bundled lists exist, the editor has to copy one instead of changing it.
- Section headings are not stored. A bundled checklist with more than one section needs a column for them first.
