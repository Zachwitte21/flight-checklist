import type { Answer } from '@/voice/answer';

export const SETUPS = {
  headset: 'Headset mic and sound',
  split: 'Device mic, headset sound',
  device: 'Device mic and speaker',
} as const;

export type Setup = keyof typeof SETUPS;
export type Mode = 'run' | 'listen';
export type Entry = {
  at: number;
  setup: Setup;
  mode: Mode;
  kind: Answer | 'missed' | 'wrong';
  heard: string;
  confidence: number | null;
  replyMs: number | null;
};
export type Results = { log: Entry[]; listenMs: Record<Setup, number> };

export const NO_RESULTS: Results = { log: [], listenMs: { headset: 0, split: 0, device: 0 } };

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
}

export function summarize({ log, listenMs }: Results, setup: Setup) {
  const run = log.filter((entry) => entry.setup === setup && entry.mode === 'run');
  const count = (kind: Entry['kind']) => run.filter((entry) => entry.kind === kind).length;
  const wrong = count('wrong');
  const heard = count('check') - wrong;
  const checks = run.filter((entry) => entry.kind === 'check');
  return {
    heard,
    tries: heard + count('missed'),
    wrong,
    replyMs: median(checks.flatMap(({ replyMs }) => (replyMs === null ? [] : [replyMs]))),
    listenFalse: log.filter((entry) => entry.setup === setup && entry.mode === 'listen' && entry.kind === 'check').length,
    listenMinutes: listenMs[setup] / 60_000,
  };
}

export function summaryLines(results: Results, setup: Setup): string[] {
  const { heard, tries, wrong, replyMs, listenFalse, listenMinutes } = summarize(results, setup);
  return [
    `Heard ${heard} of ${tries} checks`,
    `False checks in the check run: ${wrong}`,
    `Middle reply time: ${replyMs === null ? 'not measured' : `${(replyMs / 1000).toFixed(1)} s`}`,
    `False checks while only listening: ${listenFalse} in ${listenMinutes.toFixed(1)} min`,
  ];
}

export function reportText(results: Results, device: string): string {
  const setups = (Object.keys(SETUPS) as Setup[]).filter(
    (setup) => results.listenMs[setup] > 0 || results.log.some((entry) => entry.setup === setup),
  );
  return [
    `Project Bo sound test, ${device}`,
    ...setups.flatMap((setup) => ['', SETUPS[setup], ...summaryLines(results, setup)]),
    '',
    'time, setup, mode, result, confidence, reply ms, heard',
    ...results.log.map(({ at, setup, mode, kind, confidence, replyMs, heard }) =>
      [new Date(at).toISOString(), setup, mode, kind, confidence?.toFixed(2) ?? '', replyMs ?? '', JSON.stringify(heard)].join(', '),
    ),
  ].join('\n');
}
