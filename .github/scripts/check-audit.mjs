// Usage: node .github/scripts/check-audit.mjs [--update]
// Fails on a high or critical advisory that is not in .github/audit-baseline.json.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const BASELINE = fileURLToPath(new URL('../audit-baseline.json', import.meta.url));

// Returns the high or critical advisory ids; throws when the report is not a real audit result.
export function collect(report) {
  if (report?.error) throw new Error(`npm audit reported an error: ${report.error.summary ?? report.error.code}`);
  const vulns = report?.vulnerabilities;
  if (!vulns || typeof vulns !== 'object' || Array.isArray(vulns)) throw new Error('npm audit output has no vulnerabilities object');
  const found = new Set();
  for (const v of Object.values(vulns)) {
    for (const via of v.via) {
      if (typeof via === 'object' && (via.severity === 'high' || via.severity === 'critical') && via.url) found.add(via.url.split('/').pop());
    }
  }
  return found;
}

function main() {
  const run = spawnSync('npm', ['audit', '--omit=dev', '--json'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  let found;
  try {
    found = collect(JSON.parse(run.stdout.slice(run.stdout.indexOf('{'))));
  } catch (e) {
    console.error(`not run: ${e.message}`);
    process.exit(2);
  }

  if (process.argv.includes('--update')) {
    writeFileSync(BASELINE, JSON.stringify([...found].sort(), null, 2) + '\n');
    console.log(`baseline set to ${found.size} advisories`);
    return;
  }

  const known = new Set(JSON.parse(readFileSync(BASELINE, 'utf8')));
  const fresh = [...found].filter((id) => !known.has(id)).sort();
  console.log(`${found.size} high or critical advisories, ${known.size} in the baseline`);
  if (fresh.length) {
    for (const id of fresh) console.error(`NEW: https://github.com/advisories/${id}`);
    process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
