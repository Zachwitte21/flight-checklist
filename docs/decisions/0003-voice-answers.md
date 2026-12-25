# 0003: A spoken answer checks an item

Date: 2026-12-25. Status: accepted.

The owner asked for voice in real checklists. With voice on, the app reads the next unchecked item and the pilot's spoken answer checks it. That counts as the pilot's own check, so the rule that nothing auto-checks still holds.

- Voice is off until the pilot starts it, and stops for a call, a mic failure, leaving the app or leaving the checklist. It never restarts by itself.
- Silence, other talk and unclear speech never check anything. The app waits on the item for as long as it takes.
- The answer is "check" unless the item has its own (`checklist_items.answer`, commas between choices). "Repeat" and "say again" read the item again. "Go back" unchecks the item before and reads it.
- Each check is saved before it shows, the same as a tap. If it cannot be saved, voice stops and says so.
- Speech is recognized on the device only (`requiresOnDeviceRecognition`), and no audio is kept.
- The mic opens before the item is read, so an answer right after it is not lost. Words heard while the app is talking do not count. If an item's text holds its own answer, the mic stays shut until the app has finished reading.
- The item is read exactly as stored.

Consequences:

- A wrong check is possible if someone else says the answer while the app listens. Tests in a noisy cockpit decide whether this leaves testing.
- Schema version 2 adds `answer` to items and a `settings` table for the chosen mic. Older installs upgrade on first open and keep their lists and progress.
- The recognizer cannot list the connected devices, so the mic picker offers three routes and the system picks the actual headset.
