# 0001: On-device only, no backend

Date: 2026-12-25. Status: accepted.

The app is used in flight, often with no signal. All checklists and progress live on the device. There are no accounts, sync, analytics or over-the-air updates.

Consequence: a lost phone loses pilot-made checklists, and content fixes ship through the app stores. Adding sync or any network feature needs a new ADR that keeps every checklist usable offline.
