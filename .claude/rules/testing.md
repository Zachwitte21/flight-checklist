---
paths:
  - "src/**"
  - "jest.config.js"
---
# Testing

- Jest with `jest-expo` and `@testing-library/react-native`. Tests live in `src/__tests__/`, never under `src/app/`.
- `render` and `fireEvent` are async in this version: `await` them.
- New behavior and every bug fix get a test. Test what the pilot sees and what is stored, not implementation details.
- A hard rule that a test can pin (progress restored, no auto-check, edit does not change a run) gets one when the feature lands.
- Repo scripts test with `node --test` next to the script.
