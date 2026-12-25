// Fails on any source file over 600 physical lines.
// Run: node .github/scripts/check-file-length.mjs [file...]   (no files: every tracked source file)

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../../', import.meta.url).pathname;

export const MAX_LINES = 600;

// Counted as wc -l, which also covers lines inside template strings and block comments.
export const countLines = (text) => text.split('\n').length - (text.endsWith('\n') ? 1 : 0);

export const isChecked = (path) => !path.startsWith('node_modules/') && /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(path);

const trackedFiles = () =>
  execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    .split('\0')
    .filter(isChecked);

const main = () => {
  const args = process.argv.slice(2);
  const files = args.length ? args.map((a) => relative(ROOT, resolve(a))).filter(isChecked) : trackedFiles();
  const over = files
    .map((f) => ({ f, n: countLines(readFileSync(resolve(ROOT, f), 'utf8')) }))
    .filter(({ n }) => n > MAX_LINES);
  for (const { f, n } of over) console.error(`${f}  ${n} lines, over ${MAX_LINES}. Split it along a real boundary.`);
  if (over.length) process.exit(1);
  console.log(`file length ok (${files.length} files)`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
