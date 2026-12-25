---
name: scan
description: End-to-end issue scan of a feature, folder or diff - specialist finders, then every finding is checked by independent refuters and, where cheap, a failing test - returning only the issues that need fixing. Use when asked to scan, audit or look for issues in code, to validate a list of findings from another agent or review bot (`/scan verify`).
---

# Scan

Find, verify, report. A finding is noise until it survives an attempt to disprove it, and the user only sees what survived.

Modes:
- `/scan <target>`: a path, feature name, or `diff` (working tree plus commits not on `origin/main`). Runs steps 1 to 6.
- `/scan verify`: the findings are in the message (pasted list, another agent's output, a PR bot). Skip step 2.

Read-only on the user's checkout: never edit, commit or push there. Proof tests run in a scratch worktree (step 4).

## 1. Scope

Resolve the target to a file list. Pick lenses from `lenses.md` by what the files touch:

| Files under | Lenses |
| --- | --- |
| `src/` | safety, correctness, client |
| `content/`, checklist scripts | safety |
| `package.json`, `app.json`, `.github/` | security |

Never scan `.claude/`, `node_modules/` or lockfiles.

## 2. Find

Spawn one `scan-finder` subagent per lens, all in one message so they run in parallel, with `effort: high` for safety. Give each: the file list, its lens section from `lenses.md`, the path to `not-a-finding.md`, and the claim format below. Nothing else, and no target count.

Claim format, one block per finding:

```
id: <lens>-<n>
claim: one sentence
trigger: who does what (a request, an input, a state)
path: file:line -> file:line -> ... (every hop, with the quoted line at each)
harm: what goes wrong, for whom
severity: critical | high | medium | low
proof: how a test would show it, in one line
```

Severity: **critical** = a pilot can see wrong, missing, reordered or falsely checked items, or loses their checklists. **high** = another hard rule broken (offline, reference-only, cockpit readability) or a check that lets bad content through. **medium** = a real bug with limited reach or unusual conditions. **low** = a concrete failure that is minor.

## 3. Normalize and check mechanically (no subagents)

For every finding:
1. **Shape.** No concrete trigger or harm: move to Suggestions, stop.
2. **Citations.** Read each cited `file:line`. Missing file, or quoted code that is not there: ❌ Retract (hallucinated citation).
3. **Known decisions.** Matches an entry in `not-a-finding.md`: ❌ Retract, name the entry.
4. **Duplicates.** Same root cause as another finding: merge, keep the clearest.

If more than 12 remain, verify the 12 highest-severity and list the rest under "Not verified".

## 4. Verify (one subagent per finding per role, all in parallel)

Give verifiers only the normalized claim block. Never the finder's reasoning or other findings.

| Role | When | Agent |
| --- | --- | --- |
| Maintainer refuter | Every finding | `scan-refuter` |
| Attacker (misuse) | safety or security findings rated critical or high | `scan-attacker`, `effort: high` |
| Prover | A test can show it | `scan-prover` |

Before the prover runs, create its worktree: `git worktree add --detach .claude/worktrees/scan-proof HEAD` (the path is git-ignored), then `npm ci` in it. Give each prover its own test file name. Remove the worktree after step 5 with `git worktree remove --force .claude/worktrees/scan-proof`.

A critical or high finding whose prover returns NOT_REPRODUCED gets one more prover run with `model: opus` before it can be retracted.

## 5. Judge

Read every guard line a refuter cites before accepting REFUTED. A refuter can invent a guard too.

| Verdict | Rule |
| --- | --- |
| ✅ Real | Prover REPRODUCED. Or: refuter NOT_REFUTED, and the attacker says EXPLOITABLE or no attacker ran and the path's caller is confirmed. |
| ⚠️ Minor edge | Real, but needs conditions a normal user or attacker will not meet, or the harm is trivial. |
| 🟡 Hygiene | True statement, no failure scenario. |
| ❌ Retract | Citation check failed, known decision, guard confirmed by reading it, unreachable, or a valid test did not reproduce it. |
| ❓ Your call | Verifiers disagree and the rules above do not settle it. |

Re-rate severity from the evidence, not the finder's label. Finders overrate.

A critical finding is never dropped silently: if retracted, it goes under "Refuted criticals" with the reason.

## 6. Report

Lead with what needs fixing. Everything filtered stays auditable, in one line each.

```markdown
## Fix these (N)
| # | Severity | Issue | Where | Evidence | Fix |
|---|---|---|---|---|---|
| 1 | Critical | A killed app restores the next item as checked | src/storage/progress.ts:52 | failing test: src/__tests__/scan-proof-1.test.ts (unchecked expected) | persist the index after the write |

## Your call (N)
One line each: the claim, then each side's evidence.

## Refuted criticals (N)
One line each: the claim and the guard that refuted it, so you can glance.

## Filtered out
- 15 raw -> 3 to fix · 2 minor edge · 1 hygiene · 6 retracted · 2 merged · 1 suggestion
- Retracted: <id> guard at file:line · <id> not-a-finding "No backend" · ...
- Minor edge and hygiene: <id> one line each

## Proposed additions to not-a-finding.md
Only for retractions likely to recur, each a specific pattern and the reason. Do not edit the file; the user decides.
```

If nothing survives, say "Nothing to fix" and still show the Filtered out block. Zero is a normal result.

Stop after the report. Fixing is a separate request.
