# Start and finish for /feature and /issue

Both skills run the same way around the `build-loop` workflow. `<kind>` is `feature` or `issue`.

Invoking `/feature` or `/issue` is the user asking for commits, a push and a PR on that unit's branch. It is never permission to merge, and every other hard rule in `CLAUDE.md` still holds: explicit paths when staging, `type: description` commits, no `.env*` files, no `--no-verify`.

## Start

1. **Flags.** `--auto` means a `/giga-build` unit: never stop to ask, open a draft PR, end with the `RESULT` line (Finish step 8). `--base <branch>` starts from that branch instead of `origin/main` (a unit that depends on another unit's work). `--size S|M|L` comes from the ticket or giga-build; default `M`.
2. **Usage before.** Standalone only (under giga-build, `/giga-build` logs usage, because it knows how many units ran at once): run `.claude/scripts/usage.sh` and keep the JSON. `known: false` is normal in a cloud session, and means there is nothing to log at the end.
3. **Worktree.** If `git rev-parse --git-dir` differs from `git rev-parse --git-common-dir`, you are already in a worktree (a giga-build unit started with `claude -w`): stay. Otherwise call `EnterWorktree` with the branch slug as its name.
4. **Branch.** If the session's instructions name a development branch (cloud sessions do), use that name. Otherwise `ai/<kind>-<id>-<slug>`, where `<id>` is the issue number. `git branch -m <name>`. With `--base`: `git fetch origin <base> && git reset --hard origin/<base>` (the branch is new, nothing is lost).
5. **Run the workflow.** Call the Workflow tool with `name: "build-loop"` and the args the skill gives, plus `worktree` (absolute path from `git rev-parse --show-toplevel`), `branch`, and `base` (`origin/main` or `origin/<base>`). This skill's instructions are the opt-in the Workflow tool asks for. While it runs, do nothing else in this unit.

## Finish

Read the workflow's result before anything else.

1. **Stopped early** (`ok: false`):
   - `blocked` or `not_reproduced`: the ticket or the bug needs a human. Standalone: show the reason and what was tried, ask how to proceed, open no PR. `--auto`: write the reason into the review page and still open the draft PR if there are commits, so the user sees it at the end; with no commits, skip the PR and report it in `RESULT`.
   - `max_rounds` or an agent that died: standalone, show what is still open (`openFindings`, failing checks or tests) and ask whether to keep going or hand back as is. `--auto`: continue to step 2 and list every open item in the review page and the PR's "Notes for review".
2. **Simplify.** Run `/simplify` on the branch's diff against its base. If it changed files, spawn an Agent (`model: "haiku"`) to run `npm run check` and report pass or fail with the failing output; fix what fails, then commit `refactor: simplify <what>`.
3. **End-of-ticket docs.** If commands or setup changed, update `README.md`. Record a non-obvious gotcha in `CLAUDE.md` or a `.claude/rules/` file. A stored-shape change is described in the PR.
4. **Human review page.** Spawn an Agent (`model: "sonnet"`, `subagent_type: "general-purpose"`) to build and publish it. Give it the branch, base, worktree path, the ticket or issue, and the workflow result as JSON. It loads the `artifact-design` skill, writes the page in the scratchpad and publishes it with the Artifact tool (icon `code`), then returns the URL. The page holds:
   - What changed and why, in two or three sentences, linking the ticket or issue.
   - Status: rounds, check results, and whether the run finished clean or stopped (and why).
   - Criteria: each criterion, its test, and pass, fail or manual. Manual checks list exactly what to look at.
   - Every hunk of `git diff <base>...HEAD`, grouped by file, each followed by a plain explanation of what it does and why it is needed. Test files are grouped after source files.
   - Review: open findings first, then refuted or unsure ones and minor ones in a collapsed section, so you can check the refuter's work.
5. **Human OK.** Standalone: give the link and wait. If they ask for changes, make them, rerun the checks (Haiku agent as in step 2), commit, and republish the page. `--auto`: don't wait.
6. **Push and PR.** `git push -u origin <branch>` (on a network error, retry up to 4 times with backoff 2, 4, 8, 16 seconds). Spawn an Agent (`model: "haiku"`) to draft the PR body from `.github/PULL_REQUEST_TEMPLATE.md`: keep its headings, link the review page and the ticket or issue (`Fixes #<n>`), and tick a checkbox only when the diff plainly shows it is true. Leave any other box unticked and say why under "Notes for review". Read the draft before you use it. Open the PR with base `main`, or the `--base` branch, titled `<type>: <what>`. Use `gh pr create`; where that is refused, `gh api repos/{owner}/{repo}/pulls` or the GitHub MCP tool. Use `--draft` with `--auto`. Never merge. When the diff touches `content/checklists/`, say so first: the owner compares it with the source and signs it off.
7. **Usage after.** If you kept a known start reading, read `usage.sh` again and run `.claude/scripts/usage.sh log <kind> <size> <before> <after> 1`.
8. **Hand back.** Standalone: summarize in a few lines (PR, review page, what is left, manual checks) and leave the worktree in place; it can be removed with `git worktree remove` after merge. `--auto`: the last line of your final message is exactly one line:
   `RESULT {"ok":<bool>,"stopped":<string|null>,"branch":"...","pr":"<url or empty>","review":"<url or empty>","open":<number of open items>}`
