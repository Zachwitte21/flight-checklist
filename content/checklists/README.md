# Bundled checklists

One JSON file per checklist, named `<id>.json`. `.github/scripts/check-checklists.mjs` validates every file in CI.

```json
{
  "id": "sample-trainer-preflight",
  "aircraft": "SAMPLE Trainer",
  "title": "Preflight",
  "sample": true,
  "sections": [
    { "id": "cabin", "title": "Cabin", "items": [{ "id": "docs", "challenge": "Documents", "response": "ON BOARD" }] }
  ]
}
```

- **Sample** (`"sample": true`): made-up data, `aircraft` starts with `SAMPLE`, shown in the app as a sample.
- **Real aircraft**: no `sample`, plus `"source": { "document": "...", "revision": "..." }` copied from the POH/AFM the owner supplied.

## Sign-off

A real checklist fails CI until a person approves it. Compare every item against the source document, then run:

```bash
npm run checklist:approve -- content/checklists/<id>.json "Your Name"
```

This records a hash of the content. Any later change to an item, its order or its source breaks CI until it is approved again. Agents never run this command.
