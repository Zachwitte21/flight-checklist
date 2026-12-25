// The owner's sign-off on a bundled checklist, after comparing it with its POH/AFM. Agents never run this.
// Run: npm run checklist:approve -- content/checklists/<id>.json "Your Name"

import { readFileSync, writeFileSync } from 'node:fs';

import { contentHash } from '../.github/scripts/check-checklists.mjs';

const [file, by] = process.argv.slice(2);
if (!file || !by || !process.stdin.isTTY) {
  console.error('usage (in your own terminal): npm run checklist:approve -- content/checklists/<id>.json "Your Name"');
  process.exit(2);
}

const checklist = JSON.parse(readFileSync(file, 'utf8'));
checklist.approval = { by, date: new Date().toISOString().slice(0, 10), sha256: contentHash(checklist) };
writeFileSync(file, JSON.stringify(checklist, null, 2) + '\n');
console.log(`approved ${file} as ${by}`);
