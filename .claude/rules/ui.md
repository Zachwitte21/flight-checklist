---
paths:
  - "src/**/*.tsx"
---
# Cockpit UI

A pilot reads this in turbulence, in glare or at night, one-handed, with attention elsewhere.

- Touch targets at least 56x56 points for anything tapped during a checklist, 44x44 elsewhere. Space them so a bump can't hit two.
- Body text 18 points or more. Never `allowFontScaling={false}`, never clip or ellipsize an item; let it wrap and scroll.
- Light and dark both work. Night use means dark backgrounds, no bright flashes on transition.
- Text contrast 7:1 for checklist items. State is never color alone: pair it with a mark or a word.
- No gesture-only actions, no timed or auto-dismissing messages, no modal that hides the current item without being asked.
- The screen stays awake while a checklist is open (`expo-keep-awake`, installed).
- Every control has an accessibility label and role.
- Phone and tablet, portrait and landscape.
- The native loading screen (`expo-splash-screen` in `app.json`) uses the same sky as the app. Changing it needs a native rebuild. Android 12+ allows only a flat color and an icon there.
- White text on `sky-dark.jpg` is 7:1 at worst, and black on `sky.jpg` is 9.8:1. Re-check after changing either picture.
- iOS 26 adds its own blur at the edges of a `ScrollView`, and puts it in the wrong place when a parent is scaled. Keep scroll views out of scaled views.
