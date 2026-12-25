import { useSyncExternalStore } from 'react';

import type { Mic } from '@/voice/mic';
import { NO_RESULTS } from '@/voice/report';
import type { Entry, Mode, Results } from '@/voice/report';
import { getVoice, startVoice, stopVoice } from '@/voice/voice';
import type { Script } from '@/voice/voice';

type State = { mode: Mode; mic: Mic; results: Results };

let state: State = { mode: 'run', mic: 'headset', results: NO_RESULTS };
let item = 1;
let startedAt = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useSoundTest = () => useSyncExternalStore(subscribe, () => state);

function set(change: Partial<State>) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

function record(entry: Pick<Entry, 'kind'> & Partial<Entry>) {
  const { mode, mic, results } = state;
  const full: Entry = { at: Date.now(), mode, mic, heard: '', confidence: null, replyMs: null, ...entry };
  set({ results: { ...results, log: [...results.log, full] } });
}

const script: Script = {
  current: () =>
    state.mode === 'run'
      ? { id: String(item), speak: `Sample item ${item}`, answers: ['check'] }
      : { id: 'listen', speak: null, answers: ['check'] },
  answered: (kind, _prompt, heard) => {
    record({ kind, ...heard });
    if (kind === 'check') item += 1;
    if (kind === 'back') item = Math.max(1, item - 1);
    return true;
  },
};

export async function startSoundTest(mode: Mode, mic: Mic) {
  if (getVoice().phase !== 'off') return;
  item = 1;
  set({ mode, mic });
  await startVoice(script, mic);
  if (getVoice().phase !== 'off') startedAt = Date.now();
}

// Runs when voice stops for any reason, so a call or a lost headset still counts the time before it.
export function endSoundTest() {
  if (startedAt === 0) return;
  const { mode, mic, results } = state;
  const ms = Date.now() - startedAt;
  startedAt = 0;
  if (mode === 'listen') set({ results: { ...results, listenMs: { ...results.listenMs, [mic]: results.listenMs[mic] + ms } } });
}

export const stopSoundTest = () => stopVoice();
export const markMissed = () => record({ kind: 'missed' });
export const markWrong = () => record({ kind: 'wrong' });
export const clearResults = () => set({ results: NO_RESULTS });
