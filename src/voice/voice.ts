import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule as Recognizer } from 'expo-speech-recognition';
import type { ExpoSpeechRecognitionErrorCode, ExpoSpeechRecognitionResultEvent } from 'expo-speech-recognition';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import {
  interruption,
  isExactAnswer,
  ownWordsOf,
  phrasesFor,
  readAnswer,
  soundsLikeAnswer,
  toWords,
  withoutOwnWords,
} from '@/voice/answer';
import type { Answer } from '@/voice/answer';
import { ROUTES } from '@/voice/mic';
import type { Mic } from '@/voice/mic';

export type Problem = 'permission' | 'offline' | 'audio' | 'interrupted' | 'failed' | 'unsaved';
export type Phase = 'off' | 'opening' | 'talking' | 'listening' | 'closing';
export type Prompt = { id: string; speak: string; answers: string[] };
export type Script = {
  // The item to read now, or null when nothing is left.
  current: () => Prompt | null;
  // Acts on what was heard. False means it could not be saved, which stops voice.
  answered: (answer: Exclude<Answer, 'ignored'>, prompt: Prompt) => boolean;
  farewell?: string;
};
type State = { phase: Phase; prompt: Prompt | null; heard: string; problem: Problem | null };

// Lets the last word leave a speaker or Bluetooth headset before the mic opens.
const QUIET_MS = 150;
// Older iOS versions give no final result while the mic stays open, so words that stop changing count as finished.
const SETTLE_MS = 1000;
const EXACT_SETTLE_MS = 300;
// An answer sooner than this is left over from the item before: nobody has heard this one yet.
const TOO_SOON_MS = 600;
const RETRY_MS = 300;
const CLOSE_LIMIT_MS = 1500;
const MAX_FAILURES = 5;

const FATAL: Partial<Record<ExpoSpeechRecognitionErrorCode, Problem>> = {
  'not-allowed': 'offline',
  'service-not-allowed': 'offline',
  'language-not-supported': 'offline',
  network: 'offline',
  'audio-capture': 'audio',
  interrupted: 'interrupted',
};

let state: State = { phase: 'off', prompt: null, heard: '', problem: null };
const listeners = new Set<() => void>();

let script: Script | undefined;
let mic: Mic = 'headset';
let timer: ReturnType<typeof setTimeout> | undefined;
let run = 0;
let turn = 0;
let failures = 0;
let micOpen = false;
let talked = false;
let readingSince: number | null = null;
let saying = false;
// Words of the unfinished sentence, and how many of them were already dealt with.
let words: string[] = [];
let used = 0;
let ownWords = new Set<string>();
let pending = '';

export const getVoice = () => state;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useVoice = () => useSyncExternalStore(subscribe, getVoice);

function set(change: Partial<State>) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

function later(ms: number, then: () => void) {
  clearTimeout(timer);
  timer = setTimeout(then, ms);
}

export async function startVoice(next: Script, chosen: Mic) {
  if (state.phase !== 'off') return;
  const mine = ++run;
  script = next;
  mic = chosen;
  failures = 0;
  Speech.stop().catch(() => undefined);
  set({ phase: 'opening', prompt: null, heard: '', problem: null });
  try {
    const { granted } = await Recognizer.requestMicrophonePermissionsAsync();
    if (mine !== run) return;
    if (!granted) return stopVoice('permission');
    if (!Recognizer.supportsOnDeviceRecognition()) return stopVoice('offline');
    if (Platform.OS === 'ios') {
      Recognizer.setCategoryIOS(ROUTES[mic]);
      Recognizer.setAudioSessionActiveIOS(true);
    }
  } catch (error) {
    console.error(error);
    if (mine === run) stopVoice('audio');
    return;
  }
  step();
}

export function stopVoice(problem: Problem | null = null) {
  if (state.phase === 'off') return;
  silence();
  micOpen = false;
  set({ phase: 'off', prompt: null, problem });
  Recognizer.abort();
}

export function clearProblem() {
  if (state.problem) set({ problem: null });
}

// Call when the item on screen may have changed by hand, so voice follows the pilot.
export function refreshVoice() {
  const { phase, prompt } = state;
  if (phase === 'off' || phase === 'closing' || !prompt || script?.current()?.id === prompt.id) return;
  silence();
  if (micOpen || phase === 'opening') closeMic();
  else step();
}

function silence() {
  run++;
  turn++;
  clearTimeout(timer);
  Speech.stop().catch(() => undefined);
}

function step() {
  const prompt = script?.current() ?? null;
  if (!prompt) {
    const farewell = script?.farewell;
    stopVoice();
    if (farewell) {
      saying = true;
      Speech.speak(farewell, { language: 'en-US', onDone: farewellDone, onStopped: farewellDone, onError: farewellDone });
    }
    return;
  }
  turn++;
  talked = false;
  set({ phase: 'opening', prompt, heard: '' });
  // An early mic lets an instant answer through. It stays shut when the app would say the answer itself.
  if (soundsLikeAnswer(prompt.speak, prompt.answers)) {
    ownWords = new Set();
    return talk(prompt.speak);
  }
  ownWords = ownWordsOf(prompt.speak);
  openMic();
}

function farewellDone() {
  saying = false;
  releaseAudio();
}

// Gives the headset back to music and calls once nothing is being said or heard.
function releaseAudio() {
  if (state.phase !== 'off' || saying || Platform.OS !== 'ios') return;
  try {
    Recognizer.setAudioSessionActiveIOS(false, { notifyOthersOnDeactivation: true });
    // Back to the category the app opened with, so a Bluetooth headset can be seen again.
    Recognizer.setCategoryIOS({ category: 'soloAmbient', categoryOptions: [], mode: 'default' });
  } catch (error) {
    console.warn(error);
  }
}

function talk(speak: string) {
  const mine = turn;
  readingSince = null;
  set({ phase: 'talking' });
  Speech.speak(speak, {
    language: 'en-US',
    onStart: () => {
      if (mine === turn) readingSince = Date.now();
    },
    onDone: () => {
      if (mine !== turn) return;
      talked = true;
      if (!micOpen) return later(QUIET_MS, openMic);
      // An answer still settling counts. Anything else heard during the reading does not.
      if (!pending) used = words.length;
      set({ phase: 'listening' });
    },
    onError: () => {
      if (mine === turn) stopVoice('audio');
    },
  });
}

function openMic() {
  set({ phase: 'opening' });
  Recognizer.start({
    lang: 'en-US',
    requiresOnDeviceRecognition: true,
    continuous: true,
    interimResults: true,
    maxAlternatives: 1,
    contextualStrings: phrasesFor(state.prompt?.answers ?? []),
    iosTaskHint: 'confirmation',
    iosCategory: ROUTES[mic],
  });
}

function closeMic() {
  micOpen = false;
  set({ phase: 'closing' });
  later(CLOSE_LIMIT_MS, closed);
  Recognizer.abort();
}

function closed() {
  clearTimeout(timer);
  step();
}

function onStart() {
  if (state.phase !== 'opening') return;
  micOpen = true;
  words = [];
  used = 0;
  pending = '';
  const speak = state.prompt?.speak;
  if (talked || !speak) set({ phase: 'listening' });
  else talk(speak);
}

function onResult({ isFinal, results }: ExpoSpeechRecognitionResultEvent) {
  const best = results[0];
  if (!micOpen || !best || (state.phase !== 'talking' && state.phase !== 'listening')) return;
  failures = 0;
  words = toWords(best.transcript);
  const total = words.length;
  const reading = state.phase === 'talking';
  const answers = state.prompt?.answers ?? [];
  if (reading && (readingSince === null || Date.now() - readingSince < TOO_SOON_MS)) used = total;
  const fresh = words.slice(used);
  // The tail of the app's own voice can still arrive after it has stopped.
  const heard = reading ? (interruption(fresh, ownWords, answers) ?? '') : withoutOwnWords(fresh, ownWords, answers).join(' ');
  // iOS gives unfinished words a confidence of 0, which means unknown.
  const confidence = best.confidence > 0 ? best.confidence : null;
  const finish = () => {
    clearTimeout(timer);
    pending = '';
    if (state.phase !== 'talking') ownWords = new Set();
    used = isFinal ? 0 : total;
    if (isFinal) words = [];
    if (heard) decide(heard, confidence);
  };

  if (isFinal) return finish();
  if (reading && !heard && pending) {
    clearTimeout(timer);
    pending = '';
  }
  if (!heard || heard === pending) return;
  pending = heard;
  set({ heard });
  later(reading || isExactAnswer(heard, answers) ? EXACT_SETTLE_MS : SETTLE_MS, finish);
}

function decide(heard: string, confidence: number | null) {
  const { prompt } = state;
  if (!prompt || !script) return;
  const answer = readAnswer(heard, confidence, prompt.answers);
  set({ heard });
  // The item can have been checked by hand a moment ago, and this answer was not for the next one.
  if (script.current()?.id !== prompt.id) return refreshVoice();
  if (answer !== 'ignored') closeMicAfter(() => script?.answered(answer, prompt) ?? false);
}

function closeMicAfter(act: () => boolean) {
  // Cuts the reading short when the answer came in the middle of it.
  turn++;
  Speech.stop().catch(() => undefined);
  // Closing comes first, so the screen update that follows a save does not restart this item.
  set({ phase: 'closing' });
  if (act()) closeMic();
  else stopVoice('unsaved');
}

function onError(error: ExpoSpeechRecognitionErrorCode) {
  if (state.phase === 'off' || state.phase === 'closing') return;
  const problem = FATAL[error];
  if (problem) return stopVoice(problem);
  if (error !== 'no-speech' && ++failures >= MAX_FAILURES) return stopVoice('failed');
  if (state.phase === 'opening') later(RETRY_MS, openMic);
}

function onEnd() {
  if (state.phase === 'off') return releaseAudio();
  if (state.phase === 'closing') return closed();
  if (state.phase === 'talking') micOpen = false;
  if (state.phase !== 'listening') return;
  micOpen = false;
  set({ phase: 'opening' });
  later(RETRY_MS, openMic);
}

Recognizer.addListener('start', onStart);
Recognizer.addListener('result', onResult);
Recognizer.addListener('error', ({ error }) => onError(error));
Recognizer.addListener('end', onEnd);
