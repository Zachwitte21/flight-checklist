import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule as Recognizer } from 'expo-speech-recognition';
import type {
  ExpoSpeechRecognitionErrorCode,
  ExpoSpeechRecognitionResultEvent,
  SetCategoryOptions,
} from 'expo-speech-recognition';
import { Platform } from 'react-native';

import { readAnswer } from '@/voice/answer';
import { NO_RESULTS } from '@/voice/report';
import type { Entry, Mode, Results, Setup } from '@/voice/report';

export type Problem = 'permission' | 'offline' | 'audio' | 'interrupted' | 'failed';
type Phase = 'off' | 'talking' | 'opening' | 'listening' | 'closing';
type State = { phase: Phase; mode: Mode; setup: Setup; item: number; heard: string; problem: Problem | null; results: Results };

const PHRASES = ['check', 'checked', 'gear down, check', 'repeat', 'say again', 'go back'];
// Lets the last word leave a Bluetooth headset before the mic opens, so the app does not answer itself.
const QUIET_MS = 300;
// Older iOS versions give no final result while the mic stays open, so words that stop changing count as finished.
const SETTLE_MS = 1000;
const RETRY_MS = 300;
const CLOSE_LIMIT_MS = 1500;
const MAX_FAILURES = 5;

const ROUTES: Record<Setup, SetCategoryOptions> = {
  headset: { category: 'playAndRecord', categoryOptions: ['allowBluetooth'], mode: 'default' },
  split: { category: 'playAndRecord', categoryOptions: ['allowBluetoothA2DP', 'defaultToSpeaker'], mode: 'default' },
  device: { category: 'playAndRecord', categoryOptions: ['defaultToSpeaker'], mode: 'default' },
};

const FATAL: Partial<Record<ExpoSpeechRecognitionErrorCode, Problem>> = {
  'not-allowed': 'offline',
  'service-not-allowed': 'offline',
  'language-not-supported': 'offline',
  network: 'offline',
  'audio-capture': 'audio',
  interrupted: 'interrupted',
};

let state: State = { phase: 'off', mode: 'run', setup: 'headset', item: 1, heard: '', problem: null, results: NO_RESULTS };
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
let afterClose: (() => void) | undefined;
let session = 0;
let failures = 0;
let audioStartedAt: number | null = null;
let openedAt: number | null = null;

export const getSoundTest = () => state;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function set(change: Partial<State>) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

function later(ms: number, run: () => void) {
  clearTimeout(timer);
  timer = setTimeout(run, ms);
}

function record(entry: Pick<Entry, 'kind'> & Partial<Entry>) {
  const { mode, setup, results } = state;
  const full: Entry = { at: Date.now(), mode, setup, heard: '', confidence: null, replyMs: null, ...entry };
  set({ results: { ...results, log: [...results.log, full] } });
}

function countListening() {
  if (openedAt === null) return;
  const { mode, setup, results } = state;
  const ms = Date.now() - openedAt;
  openedAt = null;
  if (mode === 'listen') set({ results: { ...results, listenMs: { ...results.listenMs, [setup]: results.listenMs[setup] + ms } } });
}

export function chooseSetup(setup: Setup) {
  if (state.phase === 'off') set({ setup });
}

export async function start(mode: Mode) {
  if (state.phase !== 'off') return;
  const mine = ++session;
  failures = 0;
  set({ phase: 'opening', mode, item: 1, heard: '', problem: null });
  try {
    const { granted } = await Recognizer.requestMicrophonePermissionsAsync();
    if (mine !== session) return;
    if (!granted) return stop('permission');
    if (!Recognizer.supportsOnDeviceRecognition()) return stop('offline');
    if (Platform.OS === 'ios') {
      Recognizer.setCategoryIOS(ROUTES[state.setup]);
      Recognizer.setAudioSessionActiveIOS(true);
    }
  } catch (error) {
    console.error(error);
    if (mine === session) stop('audio');
    return;
  }
  if (mode === 'run') talk();
  else openMic();
}

export function stop(problem: Problem | null = null) {
  if (state.phase === 'off') return;
  session++;
  clearTimeout(timer);
  afterClose = undefined;
  countListening();
  set({ phase: 'off', problem });
  Speech.stop().catch(() => undefined);
  Recognizer.abort();
}

function talk() {
  const mine = session;
  set({ phase: 'talking' });
  Speech.speak(`Sample item ${state.item}, check`, {
    language: 'en-US',
    onDone: () => {
      if (mine === session) later(QUIET_MS, openMic);
    },
    onError: () => {
      if (mine === session) stop('audio');
    },
  });
}

function openMic() {
  audioStartedAt = null;
  set({ phase: 'opening' });
  Recognizer.start({
    lang: 'en-US',
    requiresOnDeviceRecognition: true,
    continuous: true,
    interimResults: true,
    maxAlternatives: 1,
    contextualStrings: PHRASES,
    iosTaskHint: 'confirmation',
    iosCategory: ROUTES[state.setup],
  });
}

function closeMic(next: () => void) {
  countListening();
  set({ phase: 'closing' });
  afterClose = next;
  later(CLOSE_LIMIT_MS, closed);
  Recognizer.abort();
}

function closed() {
  clearTimeout(timer);
  const next = afterClose;
  afterClose = undefined;
  next?.();
}

function settle(heard: string, confidence: number | null, replyMs: number | null) {
  const kind = readAnswer(heard, confidence);
  record({ kind, heard, confidence, replyMs });
  if (state.mode === 'listen' || kind === 'ignored') return closeMic(openMic);
  closeMic(() => {
    if (kind === 'check') set({ item: state.item + 1 });
    if (kind === 'back') set({ item: Math.max(1, state.item - 1) });
    talk();
  });
}

function onResult({ isFinal, results }: ExpoSpeechRecognitionResultEvent) {
  const best = results[0];
  const heard = best?.transcript.trim();
  if (state.phase !== 'listening' || !heard) return;
  failures = 0;

  const spokenUntil = best.segments[best.segments.length - 1]?.endTimeMillis;
  // iOS gives unfinished words a confidence of 0, which means unknown.
  const confidence = best.confidence > 0 ? best.confidence : null;
  const finish = () => {
    const replyMs = audioStartedAt && spokenUntil ? Math.round(Date.now() - audioStartedAt - spokenUntil) : null;
    settle(heard, confidence, replyMs !== null && replyMs >= 0 ? replyMs : null);
  };

  if (isFinal) {
    clearTimeout(timer);
    return finish();
  }
  if (heard === state.heard) return;
  set({ heard });
  later(SETTLE_MS, finish);
}

function onError(error: ExpoSpeechRecognitionErrorCode) {
  if (state.phase !== 'opening' && state.phase !== 'listening') return;
  const problem = FATAL[error];
  if (problem) return stop(problem);
  if (error !== 'no-speech' && ++failures >= MAX_FAILURES) return stop('failed');
  if (state.phase === 'opening') later(RETRY_MS, openMic);
}

function onEnd() {
  if (state.phase === 'closing') return closed();
  if (state.phase !== 'listening') return;
  countListening();
  set({ phase: 'opening' });
  later(RETRY_MS, openMic);
}

Recognizer.addListener('start', () => {
  if (state.phase !== 'opening') return;
  openedAt = Date.now();
  set({ phase: 'listening', heard: '' });
});
Recognizer.addListener('audiostart', ({ timestamp }) => {
  audioStartedAt = timestamp;
});
Recognizer.addListener('result', onResult);
Recognizer.addListener('error', ({ error }) => onError(error));
Recognizer.addListener('end', onEnd);

export const markMissed = () => record({ kind: 'missed' });
export const markWrong = () => record({ kind: 'wrong' });
export const clearResults = () => set({ results: NO_RESULTS, heard: '' });
