// Fails on the copy and comment rules in the root CLAUDE.md: dashes, AI-tell words, stacked // lines, /* */ prose, banned certification claims.
// Run: node .github/scripts/check-conventions.mjs [file...]   (no files: every tracked source file)

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../../', import.meta.url).pathname;

const SOURCE = /\.(ts|tsx|js|jsx|mjs|cjs|css|html|json)$/;
// JSON is checked only where a pilot reads it.
const OTHER_JSON = /^(?!content\/|app\.json$).*\.json$/;
const SCRIPT = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const PLAIN_JS = /\.(js|jsx|mjs|cjs)$/;

// This script and its test quote every banned phrase on purpose.
const SKIP_DIRS = ['.claude/', '.github/scripts/', 'docs/'];

// Files that hold a banned pattern on purpose. Each entry says why, and which rules it is exempt from.
const ALLOW = [];

const DASH = /[–—]/;

const AI_TELLS = [
  /\badditionally\b/i,
  /\bit['’]s worth noting\b/i,
  /\bit['’]s important to\b/i,
  /\bbasically\b/i,
  /\bin order to\b/i,
  /\bleverag(?:e|es|ed|ing)\b/i,
  /\butiliz(?:e|es|ed|ing)\b/i,
  /\bseamless(?:ly)?\b/i,
  /\brobust(?:ly|ness)?\b/i,
  /\bdelv(?:e|es|ed|ing)\b/i,
  /\brealm\b/i,
  /\bwhen it comes to\b/i,
];

const CERTIFICATION_CLAIM = /\bFAA[\s-]+(?:approved|certified|compliant|accepted)\b/i;

// Strings are blanked first so a glob like '**/*.ts' or a URL is not read as a comment.
const STRING = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\\n])*`/g;
const blankStrings = (line) => line.replace(STRING, (m) => ' '.repeat(m.length));

// Tooling directives that must stay in block form.
const DIRECTIVE = /^\s*(?:#|eslint|global|prettier|istanbul|c8|webpack|@vite|@ts-)/;

const CODE_LINE = /(?:[;{}]\s*$|=>|^\s*(?:const|let|var|import|export|return|if|for|await|function|class|<\/?[A-Za-z])\b)/;
const looksLikeCode = (lines) => lines.some((l) => CODE_LINE.test(l.replace(/^\s*(?:\/\/|\*)\s?/, '')));

const TYPE_TAG = /@(?:type|typedef|satisfies)\b|@(?:param|returns?)\s*\{/;

/**
 * check-conventions: returns the violations in one file as {line, rule, message}
 * Pure, so the test can feed it planted text.
 */
export function checkText(path, text) {
  const out = [];
  const lines = text.split('\n');
  const exempt = new Set(ALLOW.filter((a) => a.path === path).flatMap((a) => a.rules));
  const add = (line, rule, message) => {
    if (!exempt.has(rule)) out.push({ line, rule, message });
  };

  lines.forEach((l, i) => {
    const n = i + 1;
    const dash = l.match(DASH);
    if (dash) add(n, 'dash', `"${dash[0]}" is banned. Use "-" or rewrite the sentence.`);
    for (const re of AI_TELLS) {
      const m = l.match(re);
      if (m) add(n, 'ai-tell-word', `"${m[0]}" is an AI-tell word. Say it plainly.`);
    }
    const claim = l.match(CERTIFICATION_CLAIM);
    if (claim) add(n, 'certification-claim', `"${claim[0]}" is a banned claim. The app is reference only.`);
  });

  if (!SCRIPT.test(path)) return out;

  // Stacked // Lines
  let run = [];
  const flush = () => {
    if (run.length >= 3 && !looksLikeCode(run.map((r) => r.text)) && !run.some((r) => DIRECTIVE.test(r.text.replace(/^\s*\/\/\s?/, ''))))
      add(run[0].n, 'stacked-comment', `${run.length} stacked // lines. Cut it to one line (two at most), the why only.`);
    run = [];
  };
  lines.forEach((l, i) => {
    const t = l.trim();
    if (t.startsWith('//') && !t.startsWith('///')) run.push({ n: i + 1, text: l });
    else flush();
  });
  flush();

  // Block Comments
  let open = null;
  lines.forEach((raw, i) => {
    let l = open ? raw : blankStrings(raw);
    let from = 0;
    for (;;) {
      if (!open) {
        const s = l.indexOf('/*', from);
        if (s === -1) break;
        const lineComment = l.indexOf('//');
        if (lineComment !== -1 && lineComment < s) break;
        open = { n: i + 1, before: l.slice(0, s), body: [] };
        from = s + 2;
      }
      const e = l.indexOf('*/', from);
      if (e === -1) {
        open.body.push(raw.slice(from));
        break;
      }
      open.body.push(raw.slice(from, e));
      const after = l.slice(e + 2);
      const jsx = /\{\s*$/.test(open.before) && /^\s*\}/.test(after);
      const body = open.body.join('\n');
      const typed = PLAIN_JS.test(path) && TYPE_TAG.test(body);
      const directive = DIRECTIVE.test(body.replace(/^\s+/, '')) && !body.includes('\n');
      if (!jsx && !typed && !directive && !looksLikeCode(open.body))
        add(open.n, 'block-comment', 'Block comment. Use a single-line // comment, the why only.');
      open = null;
      from = e + 2;
    }
  });

  return out;
}

const trackedFiles = () =>
  execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    .split('\0')
    .filter((p) => p && SOURCE.test(p) && !OTHER_JSON.test(p) && !SKIP_DIRS.some((d) => p.startsWith(d)));

const main = () => {
  const args = process.argv.slice(2);
  const files = args.length ? args.map((a) => relative(ROOT, resolve(a))) : trackedFiles();
  let bad = 0;
  for (const f of files) {
    for (const v of checkText(f, readFileSync(resolve(ROOT, f), 'utf8'))) {
      console.error(`${f}:${v.line}  [${v.rule}]  ${v.message}`);
      bad++;
    }
  }
  if (bad) {
    console.error(`\n${bad} convention violation${bad === 1 ? '' : 's'}. Rules: CLAUDE.md "Code conventions". Intentional exceptions go in ALLOW in .github/scripts/check-conventions.mjs.`);
    process.exit(1);
  }
  console.log(`conventions ok (${files.length} files)`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
