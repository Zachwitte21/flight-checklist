---
name: feature-plan
description: Plan one feature with the user and write it as a PRD-style GitHub issue (description, testable acceptance criteria, required assets, safety gates, size), which /feature needs before it starts. Use when the user runs /feature-plan or asks to plan a feature for /feature or /giga-build.
---

# Feature plan

`/feature-plan [idea, or an existing #n to tighten]`

Runs in the main chat, with the user. Ask instead of guess; push back when the idea fights a hard rule or a simpler version would do.

## 1. Understand

- Ask what the user wants and when a pilot would use it (on the ground, in flight), unless the message already says.
- Read what it touches: `CLAUDE.md`, the matching `.claude/rules/` files, `docs/decisions/`, open GitHub issues.
- Check the hard rules it comes near, and say so early: checklist content and its source, offline, never lose or skip, reference only, cockpit readable, new dependencies.
- Ask the open questions with `AskUserQuestion`, at most 4 at a time, each one standing on its own, with the recommended option first.

## 2. Required assets

Ask for each asset the feature needs, and don't move on with one missing:
- **Mockup**, for any new or changed screen: a link, or "none" plus the existing screen it copies.
- **Checklist source**, for any real aircraft content: the POH/AFM file or typed items, with document and revision.
- **Copy**: exact strings for anything legal or safety related. Otherwise "drafted in build, reviewed in the PR".

## 3. Write the issue

Create it with `gh issue create` (or the GitHub API), labelled `draft` (create the label first if the repo lacks it: `gh api repos/{owner}/{repo}/labels -f name=draft -f color=ededed`). The body starts at the header line:

```markdown
**Status:** draft · **Size:** S|M|L

<Description: the problem and what changes for the pilot. Two short paragraphs at most.>

## Acceptance criteria

1. <One observable behavior a test can check: given <state>, when <action>, then <result>.>
2. ...

## Out of scope

- ...

## Required assets

- Mockup: <link | none: copies <screen>>
- Checklist source: <path, document, revision | none>
- Copy: <exact strings | drafted in build, reviewed in the PR>

## Safety

- Hard rules touched: <none | which, and how they stay true>
- New dependency: <none | name and why>
- Stored data: <unchanged | what changes and how old installs migrate>

## Notes

<Decisions made while planning, with their reason.>
```

Criteria rules: each one is a single behavior, phrased so a test can fail. "Works well" is not a criterion. A visual criterion names the screen, state and what to see, so it can be checked by hand. Interruption (app killed mid-checklist), empty and error states get their own criteria.

Size: **S** = about one screen or module. **M** = a new screen with storage, or a stored-shape change. **L** = a new flow. Offer to split an L into M issues with a dependency between them; `/giga-build` runs dependent ones in order.

## 4. Approve

Show the issue, iterate, and set `**Status:** approved` in the body and remove the `draft` label only when the user says it is ready. `/feature` refuses a draft.
