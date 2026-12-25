---
paths:
  - "src/**/*{storage,store,progress,persist,db,migration}*"
  - "src/**/{storage,store,data}/**"
---
# Storage and progress

No storage library is chosen yet. Choosing one is a dependency decision plus an ADR.

- Persist each check before showing it as checked. Never batch progress to save on background: the app can be killed without warning.
- A run of a checklist holds its own snapshot of the content, so edits and updates don't change it mid-run.
- Every stored shape carries a version. A migration has a test with the old shape.
- Data that fails to parse is kept and surfaced to the pilot, never overwritten with an empty value.
- Deleting a pilot's checklist asks first.
- Test: kill and reload restores the exact position.
