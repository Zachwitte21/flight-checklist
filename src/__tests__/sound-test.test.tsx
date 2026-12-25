import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule as Recognizer } from 'expo-speech-recognition';

import RootLayout from '@/app/_layout';
import ListsScreen from '@/app/index';
import MicScreen from '@/app/mic';
import NewListScreen from '@/app/new';
import SoundTestScreen from '@/app/sound-test';
import { ROUTES } from '@/voice/mic';
import { NO_RESULTS, reportText } from '@/voice/report';
import { clearResults } from '@/voice/sound-test';

const native = Recognizer as unknown as { emit: (name: string, event?: unknown) => void };
const emit = (name: string, event?: unknown) => act(async () => native.emit(name, event));
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const spoken = () => jest.mocked(Speech.speak).mock.calls.map(([words]) => words);

const openMic = async () => {
  await emit('start');
  await emit('audiostart', { uri: null, timestamp: Date.now() });
};
const finishTalking = () => act(async () => jest.mocked(Speech.speak).mock.lastCall?.[1]?.onDone?.());
const hear = (transcript: string, isFinal = true, confidence = 0.9) =>
  emit('result', { isFinal, results: [{ transcript, confidence, segments: [] }] });

beforeEach(async () => {
  jest.clearAllMocks();
  clearResults();
  await renderRouter({ _layout: RootLayout, index: ListsScreen, mic: MicScreen, new: NewListScreen, 'sound-test': SoundTestScreen }, { initialUrl: '/' });
  await press('Sound test');
});

test('a check moves to the next sample item, and anything else stays on it', async () => {
  await press('Start check run');
  await openMic();
  await finishTalking();
  await hear('what was that noise over there');
  expect(spoken()).toEqual(['Sample item 1']);

  await hear('check');
  await emit('end');
  await openMic();
  expect(spoken()).toEqual(['Sample item 1', 'Sample item 2']);
  expect(screen.getByText('Heard 1 of 1 checks')).toBeTruthy();
});

test('missed and wrong checks marked by hand count in the results', async () => {
  await press('Start check run');
  await openMic();
  await finishTalking();
  await hear('check');
  await press('I did not say check');
  await press('It missed my check');
  expect(screen.getByText('Heard 0 of 1 checks')).toBeTruthy();
  expect(screen.getByText('False checks in the check run: 1')).toBeTruthy();
});

test('listening only never talks, times itself and counts every check as false', async () => {
  await press('Start listening only');
  await openMic();
  await wait(120_000);
  await hear('check');
  await emit('end');
  await press('Stop');
  expect(Speech.speak).not.toHaveBeenCalled();
  expect(screen.getByText('False checks while only listening: 1 in 2.0 min')).toBeTruthy();
});

test('the mic picked in the picker is used and named', async () => {
  await press('Mic: Headset. Change');
  await fireEvent.press(screen.getByRole('radio', { name: /^This device/ }));
  expect(screen).toHavePathname('/sound-test');
  await press('Start check run');
  expect(Recognizer.setCategoryIOS).toHaveBeenCalledWith(ROUTES.device);
  await press('Stop');
});

test('a call stops the test and does not restart it by itself', async () => {
  await press('Start check run');
  await openMic();
  await finishTalking();
  await emit('error', { error: 'interrupted' });
  await emit('end');
  await wait(10_000);
  expect(screen.getByText(/^Voice was stopped by a call/)).toBeTruthy();
  expect(Recognizer.start).toHaveBeenCalledTimes(1);
});

test('with no offline speech the mic never opens', async () => {
  jest.mocked(Recognizer.supportsOnDeviceRecognition).mockReturnValueOnce(false);
  await press('Start check run');
  expect(screen.getByText(/^Offline speech is not ready/)).toBeTruthy();
  expect(Speech.speak).not.toHaveBeenCalled();
  expect(Recognizer.start).not.toHaveBeenCalled();
});

test('repeated failures stop the test and say so', async () => {
  await press('Start listening only');
  for (let i = 0; i < 5; i++) {
    await emit('error', { error: 'unknown' });
    await wait(300);
  }
  expect(screen.getByText(/^Listening failed several times/)).toBeTruthy();
});

test('the shared report holds the summary and every line heard', () => {
  const entry = { at: 0, mic: 'headset', mode: 'run', kind: 'check', heard: 'check', confidence: 0.9, replyMs: 800 } as const;
  const report = reportText({ ...NO_RESULTS, log: [entry] }, 'ios 26');
  expect(report).toContain('Heard 1 of 1 checks');
  expect(report).toContain('1970-01-01T00:00:00.000Z, headset, run, check, 0.90, 800, "check"');
  expect(report).not.toContain('This device');
});
