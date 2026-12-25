// Fails on a runtime dependency with no row in docs/dependencies.md, or on a package that breaks the offline rule.
// Run: node .github/scripts/check-deps.mjs

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../../', import.meta.url);

// Analytics, ads, crash reporting, remote config, hosted backends, HTTP clients and over-the-air updates.
export const RESTRICTED = /^(?:@sentry\/|@react-native-firebase\/|@segment\/|@supabase\/|@amplitude\/|@datadog\/|firebase$|posthog|mixpanel|react-native-google-mobile-ads|react-native-fbsdk|axios$|expo-updates$|expo-insights$)/;

export function checkDeps(pkg, doc) {
  const listed = new Set([...doc.matchAll(/^\|\s*`([^`]+)`\s*\|/gm)].map((m) => m[1]));
  const runtime = Object.keys(pkg.dependencies ?? {});
  const all = [...runtime, ...Object.keys(pkg.devDependencies ?? {})];
  return [
    ...all.filter((n) => RESTRICTED.test(n)).map((n) => `${n}: restricted, the app is offline (CLAUDE.md hard rules)`),
    ...runtime.filter((n) => !listed.has(n)).map((n) => `${n}: no row in docs/dependencies.md`),
  ];
}

function main() {
  const read = (p) => readFileSync(new URL(p, ROOT), 'utf8');
  const problems = checkDeps(JSON.parse(read('package.json')), read('docs/dependencies.md'));
  for (const p of problems) console.error(p);
  if (problems.length) process.exit(1);
  console.log('dependencies ok');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
