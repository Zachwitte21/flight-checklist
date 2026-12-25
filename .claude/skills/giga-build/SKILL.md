---
name: giga-build
description: Build a large chunk of the app autonomously - plan it with the user, split it into features and issues, then run each as its own sub-session (/feature or /issue --auto, two at a time, local worktrees or cloud sessions), pacing launches so the 5-hour plan usage stops around 90%, checking in periodically, and ending with one summary page of draft PRs to review. Use when the user runs /giga-build.
disable-model-invocation: true
---

# Giga-build

`/giga-build <goal | #n ...> [--cap 90] [--hard 95] [--parallel 2] [--cloud] [--permission-mode auto]`
`/giga-build resume <manifest path>`

The main chat plans, launches, paces and checks in. It never does a unit's work itself, and reads only each unit's `RESULT` line, not its log or transcript, so it stays light for hours.

## 1. Where and how to pace

- **Where units run.** Local sub-sessions (`claude -p -w`) unless `CLAUDE_CODE_REMOTE=true` (this chat is itself a cloud session) or `--cloud`; then cloud sessions via `create_session`.
- **Pacing mode.** Run `.claude/scripts/usage.sh`. `known: true` gives **real** pacing: the status line reading covers cloud sessions too, since CLI and cloud share the 5-hour window. Otherwise use **estimate** pacing: ask the user for their current 5-hour and weekly % (`/usage` in the CLI, or the usage page in claude.ai settings) and count from there.
- **Limits.** `--cap` (default 90): no new unit starts if its estimate would cross it. `--hard` (default 95): running units are interrupted. A weekly reading at 95% or above also stops new launches.

## 2. Plan with the user

1. Agree on the goal and what is out of scope. Ask with `AskUserQuestion`, at most 4 questions at a time.
2. Split it into **units**. Each one is a single feature or issue, small enough for one PR:
   - **feature**: needs an approved issue. For each feature without one, run the `/feature-plan` steps with the user now. Planning is the only part that needs them.
   - **issue**: a GitHub bug issue number.
3. For each unit, record:
   - size (S, M or L)
   - estimate: `.claude/scripts/usage.sh estimate <kind> <size>` (the median of past runs, or a default until 3 runs are logged)
   - the files or areas it will touch
   - the units it depends on (it starts from that unit's branch, so it waits for it)
4. **Conflicts.** Two units may not run at the same time when they are likely to edit the same files: the same screen or route, the same stored data shape, or the same `package.json` or lockfile. Sharing a folder alone is fine.
5. **Show the budget**: a table of the units with their estimates and order, the headroom (cap minus current usage), which units fit in this window, and which wait for a `resume`. Get one approval. **From here on nothing stops to ask:** units run with `--auto`, open draft PRs, and the user reviews everything at the end.

## 3. Manifest

Write `.claude/giga/<run>/manifest.md` (git-ignored), where `<run>` is a short slug of the goal. Keep it current after every change. It is the run's memory if the context is summarized, and the input to `resume`.

```markdown
# Giga-build <run>
Goal: ... · Where: local|cloud · Pacing: real|estimate · Cap: 90 · Hard: 95 · Parallel: 2
Usage at start: 5h 12% (resets <local time>), 7d 30%

| id | kind | input | size | est % | depends | status | where | before % | after % | ran with | branch | PR | review |
| -- | ---- | ----- | ---- | ----- | ------- | ------ | ----- | -------- | ------- | -------- | ------ | -- | ------ |
| u1 | feature | #n | M | 20 | - | queued | | | | | | | |
```

Status: `queued`, `running`, `done`, `stopped` (finished with open items, or not reproduced), `failed` (no `RESULT` line), `interrupted` (hard limit), `skipped` (a dependency failed). `ran with` is the highest number of units that were running at once during its run.

## 4. Launch

A unit is **ready** when it is queued, its dependencies are `done` or `stopped` with a branch, and it does not conflict with a running unit. While fewer than `--parallel` units run, take the next ready unit in plan order and check the gate:

- **Headroom** = cap minus current 5-hour usage, minus what running units are still expected to use: each running unit's estimate, less its share of usage since it started (current minus its `before`, divided by the number running), never below 0. In estimate mode, current = start usage plus the estimates of every unit launched so far.
- Launch only if the unit's estimate fits within the headroom. If it doesn't, try no smaller unit out of order; wait for running units to finish. With nothing running and nothing fitting, go to step 6.

The unit's command is `/feature <#n> --auto --size <S|M|L>` or `/issue <ref> --auto --size <S|M|L>`, plus `--base <dependency's branch>` when it has one.

- **Local:** `.claude/scripts/giga-run.sh launch .claude/giga/<run>/<id>.log -- claude -p -w giga-<run>-<id> --permission-mode <mode> -n "giga <run> <id>" "<command>"`. It prints the pid; record it in `where`. A headless unit can't answer permission prompts, so `auto` is the default mode.
- **Cloud:** `create_session` with:
  - `source_url`: this repository's URL, from `git remote get-url origin`
  - `source_revision`: the base branch
  - `outcome_branch`: `ai/<kind>-<id>-<slug>`
  - `title`: `giga <run> <id>`
  - `tags`: `["giga-build:<run>"]`
  - `prompt`: the command.

  Record the session id in `where`.

Write `before` (the current 5-hour %) and `status: running` into the manifest.

## 5. Check in

After launching, end the turn on a timer, so the session wakes on its own:
- Local: Bash with `run_in_background: true`, `.claude/scripts/giga-run.sh wait 1500 <running pids>`. It returns when a unit exits, or after 25 minutes.
- Cloud: `send_later` with `delay_minutes: 25` and a message naming the manifest. A cloud unit that fails also wakes you, with a child-session event.

On every wake:
1. Read the manifest, then `usage.sh` (real mode). If 5-hour usage has reached `--hard`, interrupt every running unit: `kill <pid>` locally, `interrupt_session` in the cloud. Mark them `interrupted`, keep their branches, and go to step 6.
2. For each running unit, see whether it finished:
   - Local: `.claude/scripts/giga-run.sh status .claude/giga/<run>/<id>.log <pid>` prints `{state, exit, result}`. `state` is `running`, `exited`, or `gone` (the process died without an exit code). `result` is the parsed `RESULT` line, or `null`.
   - Cloud: `get_session` shows `status_bucket` `completed`, `review_ready` or `failed`. Spawn an Agent (`model: "haiku"`) to read its last events with `list_events` (`kinds: ["assistant","result"]`) and return the `RESULT` line, or the last error.
   - Finished with no `RESULT`, a non-zero exit, or `gone`: read why from `tail -n 30 <id>.log` locally, or from the cloud agent's answer. Mark the unit `failed`, and mark any unit that depends on it `skipped`.
3. Record `after`, `branch`, `PR`, `review` and `status`. In real mode run `usage.sh log <kind> <size> <before> <after> <ran with>` for each unit that finished.
4. Launch whatever is now ready (step 4), then set the next timer. Once nothing runs and nothing more will launch, go to step 6.

## 6. Finish

Spawn an Agent (`model: "sonnet"`, `subagent_type: "general-purpose"`) to load `artifact-design` and publish one summary page (icon `checklist`) from the manifest. The page holds:
- the goal
- usage at start and end
- per unit: status, draft PR, review page, open items, manual checks
- what was skipped, interrupted or left for the next window, with the time the window resets and the resume command

Give the user the link and one line per unit. List the local worktrees (`git worktree list`) so they can remove them after merging. Never merge, and never mark a draft PR ready yourself.

## Resume

`/giga-build resume <manifest>`: read it, take a fresh usage reading (or ask for one in estimate mode), and requeue `interrupted` units from their base. Their old branch stays as a reference and is named in the summary. Units that were `running` when the session ended: a local unit whose `status` is `gone` is requeued; a cloud unit is checked with `get_session` first. Show the budget for the remaining units, get one approval, then continue at step 4.
