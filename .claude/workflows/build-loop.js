export const meta = {
  name: 'build-loop',
  description: 'Plan, test, build, verify and review one feature or issue inside an existing worktree, up to 3 rounds',
  whenToUse: 'Started by /feature and /issue, not by hand. args: {mode: "feature"|"issue", worktree, branch, base, ticket? , issue?}',
  phases: [
    { title: 'Plan', detail: 'feature: Opus plan. issue: outline, three investigators, reproduce' },
    { title: 'Tests', detail: 'acceptance tests from the ticket, before the build', model: 'sonnet' },
    { title: 'Build', detail: 'build or fix, then commit', model: 'sonnet' },
    { title: 'Verify', detail: 'folder checks and criterion coverage', model: 'haiku' },
    { title: 'Review', detail: 'code review, then a refuter per blocking finding', model: 'sonnet' },
  ],
}

const A = args || {}
if (!['feature', 'issue'].includes(A.mode) || !A.worktree || !A.branch || !A.base) {
  throw new Error('Pass args: {mode: "feature"|"issue", worktree: "<abs path>", branch, base, ticket | issue: {ref, title, body}}')
}
if (A.mode === 'feature' && !A.ticket) throw new Error('feature mode needs args.ticket (path inside the worktree)')
if (A.mode === 'issue' && !(A.issue && A.issue.body)) throw new Error('issue mode needs args.issue: {ref, title, body}')

const MAX_ROUNDS = 3
const WT = A.worktree
const FOLDERS = ['app']
const CHECK = { app: 'npm run check' }

const WHERE = `Work only inside the git worktree ${WT} (branch ${A.branch}, based on ${A.base}). Use absolute paths under it for every Read, Edit and Write, and start every shell command with \`cd ${WT} &&\`. Never touch the main checkout, never push, never open a PR.`
const WRITER = `${WHERE} If node_modules is missing in the worktree, run npm ci there first. Never write or edit a real aircraft checklist item that the ticket or issue does not supply word for word, never run checklist:approve, never write an approval block.`

const checksFor = () => `- app (the whole repo): \`cd ${WT} && ${CHECK.app}\``
const json = (x) => JSON.stringify(x)

const RESULT = {
  type: 'object',
  properties: {
    ok: { type: 'boolean', description: 'true only if you finished the task and the checks you were told to run pass' },
    commit: { type: 'string', description: 'HEAD sha after your commit, empty if you made none' },
    notes: { type: 'string', description: 'deviations, skipped findings and why, tests you changed and why, failing output' },
  },
  required: ['ok', 'commit', 'notes'],
}
const CRITERION = {
  type: 'object',
  properties: {
    id: { type: 'string', description: 'AC1, AC2, ... (R1 for an issue repro)' },
    text: { type: 'string' },
    proof: { type: 'string', enum: ['test', 'manual'] },
    how: { type: 'string', description: 'which kind of test proves it, or the manual check (screen, state, what to look for)' },
  },
  required: ['id', 'text', 'proof', 'how'],
}
const FOLDER_LIST = { type: 'array', items: { type: 'string', enum: FOLDERS } }
const PLAN = {
  type: 'object',
  properties: {
    blocked: { type: 'string', description: 'non-empty only if the ticket is too ambiguous or contradicts a hard rule; say what must be decided' },
    plan: { type: 'string', description: 'files to add or change in order, data flow, anything the builder must not miss' },
    folders: FOLDER_LIST,
    criteria: { type: 'array', items: CRITERION },
  },
  required: ['blocked', 'plan', 'folders', 'criteria'],
}
const TEST_LIST = {
  type: 'array',
  items: {
    type: 'object',
    properties: { criterion: { type: 'string' }, file: { type: 'string' }, name: { type: 'string' } },
    required: ['criterion', 'file', 'name'],
  },
}
const TESTS = { ...RESULT, properties: { ...RESULT.properties, tests: TEST_LIST }, required: [...RESULT.required, 'tests'] }
const OUTLINE = {
  type: 'object',
  properties: {
    ran: { type: 'boolean', description: 'true once you completed the outline' },
    symptom: { type: 'string' },
    expected: { type: 'string' },
    repro: { type: 'string', description: 'steps to reproduce' },
    entryPoints: { type: 'string', description: 'screens, routes or functions a user hits, as file paths where known' },
    folders: FOLDER_LIST,
    notes: { type: 'string' },
  },
  required: ['ran', 'symptom', 'expected', 'repro', 'entryPoints', 'folders', 'notes'],
}
const HYPOTHESIS = {
  type: 'object',
  properties: {
    hypothesis: { type: 'string', description: 'the likely root cause, or "none fits"' },
    evidence: { type: 'array', items: { type: 'string', description: 'file:line plus the quoted line, or a commit sha' } },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
  },
  required: ['hypothesis', 'evidence', 'confidence'],
}
const REPRO = {
  type: 'object',
  properties: {
    reproduced: { type: 'boolean' },
    rootCause: { type: 'string' },
    evidence: { type: 'array', items: { type: 'string' } },
    fixPlan: { type: 'string' },
    folders: FOLDER_LIST,
    commit: { type: 'string' },
    tests: TEST_LIST,
    notes: { type: 'string', description: 'what you tried if it would not reproduce' },
  },
  required: ['reproduced', 'rootCause', 'evidence', 'fixPlan', 'folders', 'commit', 'tests', 'notes'],
}
const VERIFY = {
  type: 'object',
  properties: {
    ran: { type: 'boolean', description: 'true only if every check command ran to completion, pass or fail' },
    checksPass: { type: 'boolean' },
    checks: {
      type: 'array',
      items: {
        type: 'object',
        properties: { folder: { type: 'string' }, pass: { type: 'boolean' }, output: { type: 'string', description: 'first relevant error lines, at most 40' } },
        required: ['folder', 'pass', 'output'],
      },
    },
    coverage: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          criterion: { type: 'string' },
          test: { type: 'string' },
          status: { type: 'string', enum: ['pass', 'fail', 'missing', 'manual'] },
          changed: { type: 'boolean', description: 'the test file changed since the tests commit' },
        },
        required: ['criterion', 'test', 'status', 'changed'],
      },
    },
    notes: { type: 'string' },
  },
  required: ['ran', 'checksPass', 'checks', 'coverage', 'notes'],
}
const FINDINGS = {
  type: 'object',
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          severity: { type: 'string', enum: ['high', 'medium', 'low'] },
          file: { type: 'string' },
          line: { type: 'integer' },
          claim: { type: 'string', description: 'one sentence' },
          trigger: { type: 'string', description: 'who does what to make it happen' },
          harm: { type: 'string', description: 'what goes wrong, for whom' },
        },
        required: ['severity', 'file', 'line', 'claim', 'trigger', 'harm'],
      },
    },
  },
  required: ['findings'],
}
const VERDICT = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['real', 'refuted', 'unsure'] },
    reason: { type: 'string', description: 'refuted: the guarding file:line. real: the path from trigger to harm.' },
  },
  required: ['verdict', 'reason'],
}

// Cheap steps run on Haiku; two runs that cannot finish move the step to Sonnet so a confused agent never stalls the loop.
const CHEAP = ['haiku', 'haiku', 'sonnet']
async function cheap(prompt, opts) {
  for (let i = 0; i < CHEAP.length; i++) {
    const r = await agent(prompt, { ...opts, model: CHEAP[i], label: i ? `${opts.label} (retry ${i}, ${CHEAP[i]})` : opts.label })
    if (r && r.ran) return r
    if (i < CHEAP.length - 1) log(`${opts.label}: ${CHEAP[i]} did not finish${r && r.notes ? ` (${r.notes})` : ''}, retrying on ${CHEAP[i + 1]}`)
  }
  return null
}

let goal, folders, criteria, tests, testsCommit, firstJob, commitType, front

if (A.mode === 'feature') {
  phase('Plan')
  const plan = await agent(
    `${WHERE}\n\nRead the approved ticket ${WT}/${A.ticket} and the code it touches. Do not edit any file.\nWrite the implementation plan: files to add or change in order, and the data flow. Copy every acceptance criterion as written, numbered AC1, AC2, ... For each, say how a test proves it (unit, storage, component) or, only when no automated test can, the manual check. Set folders to ["app"]. If the ticket is too ambiguous to build or contradicts a CLAUDE.md hard rule, fill \`blocked\` and stop.`,
    { label: 'plan', phase: 'Plan', model: 'opus', schema: PLAN },
  )
  if (!plan) return { ok: false, stopped: 'plan_agent_died' }
  if (plan.blocked) return { ok: false, stopped: 'blocked', blocked: plan.blocked }
  goal = `Ticket ${A.ticket}. Plan:\n${plan.plan}`
  folders = plan.folders
  criteria = plan.criteria
  front = { plan: plan.plan }

  phase('Tests')
  const automated = criteria.filter((c) => c.proof === 'test')
  const written = automated.length
    ? await agent(
        `${WRITER}\n\nYou write the acceptance tests for ticket ${A.ticket} before anyone builds it. Criteria:\n${json(automated)}\n\nPlanned files, so you know where tests belong (not how to pass them):\n${plan.plan}\n\nWrite one test per criterion, its name starting with the criterion id ("AC3: ..."). Assert the behavior the criterion describes, not implementation details, so the test fails while the behavior is missing. Match the existing test setup. Run them once and confirm they fail for that reason, not a syntax or import error. Commit only these test files with explicit paths: \`test: acceptance tests for ${A.ticket}\`.`,
        { label: 'tests', phase: 'Tests', model: 'sonnet', schema: TESTS },
      )
    : { ok: true, commit: '', notes: 'no automated criteria', tests: [] }
  if (!written || !written.ok) return { ok: false, stopped: 'tests', front, criteria, tests: written }
  tests = written.tests
  testsCommit = written.commit
  commitType = 'feat'
  firstJob = `Build ticket ${A.ticket} following this plan:\n${plan.plan}\n\nMake these acceptance tests (committed in ${testsCommit || 'none'}) pass:\n${json(tests)}`
} else {
  const issueText = `Issue ${A.issue.ref}: ${A.issue.title || ''}\n${A.issue.body}`

  phase('Plan')
  const outline = await cheap(
    `${WHERE}\n\nOutline this issue. Do not edit any file; read only as much code as you need to name the entry points.\n\n${issueText}`,
    { label: 'outline', phase: 'Plan', schema: OUTLINE },
  )
  if (!outline) return { ok: false, stopped: 'outline' }
  const o = json({ symptom: outline.symptom, expected: outline.expected, repro: outline.repro, entryPoints: outline.entryPoints })

  const ANGLES = [
    { key: 'trace', model: 'sonnet', prompt: 'Trace the code path from the entry point to where the behavior goes wrong. Quote each hop as file:line.' },
    { key: 'surroundings', model: 'sonnet', prompt: 'Check what surrounds that path: tests that should have caught it, error handling, stored data shape and hydration order, app kill and restore, and Expo config.' },
    { key: 'history', model: 'haiku', prompt: 'Read the recent history of the suspect files (git log -p --since=90.days, git blame on the lines involved). Name the commit that most likely introduced it, if any.' },
  ]
  const found = await parallel(ANGLES.map((a) => () => agent(
    `${WHERE}\n\nRead-only: do not edit any file. Issue:\n${issueText}\n\nOutline:\n${o}\n\n${a.prompt}\nReturn your best hypothesis with evidence, or "none fits".`,
    { label: `discover:${a.key}`, phase: 'Plan', model: a.model, schema: HYPOTHESIS },
  )))
  const hypotheses = found.map((h, i) => (h ? { angle: ANGLES[i].key, ...h } : null)).filter(Boolean)

  const repro = await agent(
    `${WRITER}\n\nIssue:\n${issueText}\n\nOutline:\n${o}\n\nHypotheses from three investigators:\n${json(hypotheses)}\n\nPick the root cause the evidence supports best, and check it against the code yourself. Then write the smallest test that fails because of this bug, in the existing test setup, and run it to watch it fail for that reason. Do not fix the bug. If you cannot make it fail, set reproduced=false, commit nothing, and say what you tried. Otherwise commit only the test with an explicit path: \`test: reproduce ${A.issue.ref}\`. Name the test's criterion R1.`,
    { label: 'reproduce', phase: 'Plan', model: 'sonnet', schema: REPRO },
  )
  if (!repro) return { ok: false, stopped: 'reproduce_agent_died', outline, hypotheses }
  front = { outline, hypotheses, rootCause: repro.rootCause, evidence: repro.evidence, fixPlan: repro.fixPlan }
  if (!repro.reproduced) return { ok: false, stopped: 'not_reproduced', front, notes: repro.notes }
  goal = `Fix ${A.issue.ref}. Root cause: ${repro.rootCause}\nFix plan: ${repro.fixPlan}`
  folders = repro.folders.length ? repro.folders : outline.folders
  criteria = [{ id: 'R1', text: `The bug is gone: ${outline.expected}`, proof: 'test', how: 'the reproduction test passes' }]
  tests = repro.tests
  testsCommit = repro.commit
  commitType = 'fix'
  firstJob = `${goal}\n\nMake the reproduction test (committed in ${testsCommit}) pass with the smallest change that removes the root cause:\n${json(tests)}\nDo not refactor around it.`
}

const RULES = `Rules: do not edit the acceptance or reproduction test files from commit ${testsCommit || '(none)'} unless a test is wrong; if you change one, say which and why in notes, because a reviewer will judge it. Before you finish, run:\n${checksFor(folders)}\nThen commit the round's changes with explicit paths (never \`git add -A\` or \`.\`) as \`${commitType}: <what changed>\`, and return the new HEAD sha.`

const verifyPrompt = `${WRITER}\n\nRun these checks and report exactly what happened. Do not edit any file.\n${checksFor(folders)}\n\nThen, for each test below, find it in the output: pass, fail, or missing (not found or not run). A criterion with proof "manual" has status manual and test "-". For each test file, \`cd ${WT} && git diff --quiet ${testsCommit || 'HEAD'} HEAD -- <file>\`: exit code 1 means changed.\nCriteria:\n${json(criteria)}\nTests:\n${json(tests)}\n\nSet ran=false only if a command could not run at all (missing tool, an install you could not fix) and say why in notes.`

const refutePrompt = (f) => `The code is branch ${A.branch}, checked out at ${WT}: read files under that path only. A known decision in ${WT}/.claude/skills/scan/not-a-finding.md or the "Not findings" part of ${WT}/REVIEW.md counts as refuted. Answer unsure only when you truly cannot tell.\n\n${json(f)}`

const notPassing = (v) => v.coverage.filter((c) => c.status !== 'pass' && c.status !== 'manual')
const reviewRules = `Zero findings is a normal, expected answer: do not pad. Report a finding only with a concrete trigger, the file:line where it goes wrong, and what fails for whom. No style nits, no extra-test requests, nothing CLAUDE.md or REVIEW.md lists as not a finding. Severity: high = wrong behavior, data exposure, a broken CLAUDE.md hard rule, or a weakened acceptance test. medium = a real bug under narrower conditions. low = minor or hygiene.`
// The first review covers the whole branch; later ones read only the new commits, plus whether the findings they fix are gone.
const reviewPrompt = (reviewedUpTo, fixing) => {
  const changed = verify.coverage.filter((c) => c.changed).map((c) => c.test)
  const scope = reviewedUpTo
    ? `the commits since the last review: \`cd ${WT} && git diff ${reviewedUpTo}..HEAD\`. Review them yourself against ${WT}/REVIEW.md. These commits were meant to fix the findings below: report one again only if it is still there, and nothing for one that is fixed:\n${json(fixing.map(({ severity, file, line, claim }) => ({ severity, file, line, claim })))}`
    : `everything \`cd ${WT} && git diff ${A.base}...HEAD\` shows. If you have the Skill tool, run the code-review skill at low on branch ${A.branch} and use its findings; otherwise review the diff yourself against ${WT}/REVIEW.md.`
  return `Read-only review of branch ${A.branch}, checked out at ${WT}: read files under that path only. Review ${scope}\n\nWhat the change is for:\n${goal}\n\nAcceptance tests:\n${json(verify.coverage)}\nFor each, check it would fail if the behavior were missing; a test that cannot fail is a high finding.${changed.length ? ` These tests changed after they were written: ${changed.join(', ')}. A change that weakens what its criterion asks is a high finding.` : ''}\n\n${reviewRules}`
}

let round = 0
let verify = null
let survived = []
let reviewedUpTo = null
let done = false
let stopped = null
const refuted = []
const minor = []
const builds = []

while (round < MAX_ROUNDS) {
  round++
  phase('Build')
  const job = round === 1
    ? firstJob
    : `Round ${round}. Fix exactly these, nothing else:\n${json({
        failingChecks: verify.checks.filter((c) => !c.pass),
        testsNotPassing: notPassing(verify),
        reviewFindingsThatSurvivedARefuter: survived.map(({ severity, file, line, claim, trigger, harm, reason }) => ({ severity, file, line, claim, trigger, harm, why: reason })),
      })}\nConfirm each finding against the code first; if one is wrong, skip it and say why in notes.\n\nContext: ${goal}`
  const built = await agent(`${WRITER}\n\n${job}\n\n${RULES}`, { label: `build:${round}`, phase: 'Build', model: 'sonnet', schema: RESULT })
  if (!built) { stopped = 'build_agent_died'; break }
  builds.push({ round, ok: built.ok, commit: built.commit, notes: built.notes })

  phase('Verify')
  verify = await cheap(verifyPrompt, { label: `verify:${round}`, phase: 'Verify', schema: VERIFY })
  if (!verify) { stopped = 'verify_could_not_run'; break }
  const failing = notPassing(verify)
  if (!verify.checksPass || failing.length) {
    log(`round ${round}: checks ${verify.checksPass ? 'pass' : 'fail'}, ${failing.length} criteria not passing; next round fixes them before review`)
    continue
  }

  phase('Review')
  const review = await agent(reviewPrompt(reviewedUpTo, survived), { label: `review:${round}`, phase: 'Review', model: 'sonnet', schema: FINDINGS })
  if (!review) { stopped = 'review_agent_died'; break }
  reviewedUpTo = built.commit || 'HEAD'
  const blocking = []
  for (const f of review.findings) (f.severity === 'low' ? minor : blocking).push({ ...f, round })
  const judged = await parallel(blocking.map((f, i) => () => agent(refutePrompt(f), { label: `refute:${round}.${i + 1}`, phase: 'Review', model: 'sonnet', agentType: 'scan-refuter', schema: VERDICT })
    .then((v) => ({ ...f, verdict: v ? v.verdict : 'unsure', reason: v ? v.reason : 'refuter died' }))))
  const results = judged.filter(Boolean)
  survived = results.filter((f) => f.verdict === 'real')
  refuted.push(...results.filter((f) => f.verdict !== 'real'))
  log(`round ${round}: ${review.findings.length} findings, ${blocking.length} blocking, ${survived.length} survived the refuter`)
  if (!survived.length) { done = true; break }
}
if (!done && !stopped) stopped = 'max_rounds'

return { ok: done, stopped, rounds: round, folders, front, criteria, tests, testsCommit, verify, openFindings: survived, refutedOrUnsure: refuted, minor, builds }
