// Fails on a malformed bundled checklist, or a real-aircraft one with no source or a sign-off that no longer matches.
// Run: node .github/scripts/check-checklists.mjs

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = fileURLToPath(new URL('../../content/checklists/', import.meta.url));

const filled = (v) => typeof v === 'string' && v.trim() !== '';

export function contentHash({ id, aircraft, title, source, sections }) {
  return createHash('sha256').update(JSON.stringify({ id, aircraft, title, source, sections })).digest('hex');
}

export function checkChecklist(name, c) {
  const out = [];
  for (const key of ['id', 'aircraft', 'title']) if (!filled(c[key])) out.push(`missing ${key}`);
  if (`${c.id}.json` !== name) out.push(`file name must be ${c.id}.json`);

  if (!Array.isArray(c.sections) || !c.sections.length) return [...out, 'no sections'];
  const seen = new Set();
  const unique = (id) => {
    if (!filled(id)) out.push('a section or item has no id');
    else if (seen.has(id)) out.push(`duplicate id ${id}`);
    seen.add(id);
  };
  for (const s of c.sections) {
    unique(s.id);
    if (!filled(s.title)) out.push(`section ${s.id} has no title`);
    if (!Array.isArray(s.items) || !s.items.length) {
      out.push(`section ${s.id} has no items`);
      continue;
    }
    for (const item of s.items) {
      unique(item.id);
      if (!filled(item.challenge) || !filled(item.response)) out.push(`item ${item.id} needs a challenge and a response`);
    }
  }

  if (c.sample === true) {
    if (!c.aircraft?.startsWith('SAMPLE')) out.push('a sample aircraft name starts with SAMPLE');
    return out;
  }
  if (!filled(c.source?.document) || !filled(c.source?.revision)) out.push('missing source.document or source.revision');
  if (!filled(c.approval?.by) || !filled(c.approval?.date)) out.push('not signed off (see content/checklists/README.md)');
  else if (c.approval.sha256 !== contentHash(c)) out.push('content changed since sign-off; the owner must re-approve it');
  return out;
}

function main() {
  const files = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith('.json')) : [];
  let bad = 0;
  for (const f of files) {
    let problems;
    try {
      problems = checkChecklist(f, JSON.parse(readFileSync(join(DIR, f), 'utf8')));
    } catch (e) {
      problems = [`not readable as a checklist: ${e.message}`];
    }
    for (const p of problems) console.error(`content/checklists/${f}: ${p}`);
    bad += problems.length;
  }
  if (bad) process.exit(1);
  console.log(`checklists ok (${files.length} files)`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
