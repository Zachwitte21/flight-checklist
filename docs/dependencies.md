# Runtime dependencies

Every `dependencies` entry in `package.json` has a row here (`.github/scripts/check-deps.mjs`). Adding one is the owner's decision: say what it does and whether it opens a network connection.

| Package | Why | Network |
| --- | --- | --- |
| `expo` | SDK runtime | Dev server only |
| `expo-constants` | Required by Expo Router | None |
| `expo-haptics` | Light tap on each check | None |
| `expo-keep-awake` | Keep the screen on during a checklist | None |
| `expo-linking` | Required by Expo Router | None |
| `expo-router` | File-based navigation | None |
| `expo-speech` | Reads checklist items aloud when voice is on | None |
| `expo-speech-recognition` | Hears the spoken answer when voice is on | None as used: `requiresOnDeviceRecognition` is always on. iOS and Android download the speech files themselves, once |
| `expo-splash-screen` | Sky on the native loading screen | None |
| `expo-sqlite` | Lists, items and progress on the device | None |
| `expo-status-bar` | Status bar style | None |
| `react` | UI library | None |
| `react-dom` | Peer dependency of Expo Router | None |
| `react-native` | UI runtime | Dev server only |
| `react-native-safe-area-context` | Required by Expo Router | None |
| `react-native-screens` | Required by Expo Router | None |

`overrides` in `package.json` holds `react-native-reanimated` and `react-native-worklets` at the versions the Expo SDK lists. Expo Router pulls both in with an open range, and newer ones break the iOS build. Update them with each SDK upgrade; a test compares them with `expo/bundledNativeModules.json`.
