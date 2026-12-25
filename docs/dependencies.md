# Runtime dependencies

Every `dependencies` entry in `package.json` has a row here (`.github/scripts/check-deps.mjs`). Adding one is the owner's decision: say what it does and whether it opens a network connection.

| Package | Why | Network |
| --- | --- | --- |
| `expo` | SDK runtime | Dev server only |
| `expo-constants` | Required by Expo Router | None |
| `expo-keep-awake` | Keep the screen on during a checklist (not used yet) | None |
| `expo-linking` | Required by Expo Router | None |
| `expo-router` | File-based navigation | None |
| `expo-splash-screen` | Sky on the native loading screen | None |
| `expo-status-bar` | Status bar style | None |
| `react` | UI library | None |
| `react-dom` | Peer dependency of Expo Router | None |
| `react-native` | UI runtime | Dev server only |
| `react-native-safe-area-context` | Required by Expo Router | None |
| `react-native-screens` | Required by Expo Router | None |
