---
paths:
  - "src/**/*{storage,store,progress,persist,db,migration}*"
  - "src/**/{storage,store,data}/**"
---
# Storage and progress

Lists, items and progress live in SQLite (`expo-sqlite`, ADR 0002). SQL stays in `src/storage/database.ts`; screens use `src/storage/store.ts`. Tests run the real SQL on Node's SQLite through `src/__mocks__/expo-sqlite.js`.

A schema change raises `SCHEMA_VERSION` and adds a step for each older version; never edit the version 1 tables or an older step in place: phones already hold them.

- Persist each check before showing it as checked. Never batch progress to save on background: the app can be killed without warning.
- A run of a checklist holds its own snapshot of the content, so edits and updates don't change it mid-run.
- Every stored shape carries a version. A migration has a test with the old shape.
- Data that fails to parse is kept and surfaced to the pilot, never overwritten with an empty value.
- Deleting a pilot's checklist asks first.
- Test: kill and reload restores the exact position.
