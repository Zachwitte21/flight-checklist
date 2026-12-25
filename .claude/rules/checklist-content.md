---
paths:
  - "content/**"
  - "scripts/approve-checklist.mjs"
  - ".github/scripts/check-checklists*"
---
# Checklist content

- A request to add an aircraft needs the owner's POH/AFM file or typed items. With neither, stop and ask. A web search result is not a source.
- Copy challenge and response text exactly, including units and speeds. Never normalize, expand abbreviations or correct spelling.
- After adding or changing a real checklist, list every item next to its source page so the owner can compare, then ask them to run `checklist:approve`. CI stays red until they do; that is the intended state.
- Made-up data is a sample: `"sample": true`, aircraft name starting `SAMPLE`, visibly labeled in the app.
- Emergency procedures are content too, under the same rules.
- Ids are permanent. Saved progress and pilot copies point at them.
