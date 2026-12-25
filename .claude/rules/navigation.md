---
paths:
  - "src/app/**"
---
# Navigation

- `src/app/` holds routes only; screens' logic and components live elsewhere under `src/`.
- Validate route params. A bad or stale id shows a way back, never a crash or a different checklist.
- Leaving a checklist and returning lands on the same item.
- The reference notice stays reachable from where a pilot starts a checklist.
