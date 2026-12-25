import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule as Recognizer } from 'expo-speech-recognition';

import RootLayout from '@/app/_layout';
import ListsScreen from '@/app/index';
import NewListScreen from '@/app/new';
import SoundTestScreen from '@/app/sound-test';
import { readAnswer } from '@/voice/answer';
import { NO_RESULTS, reportText } from '@/voice/report';
import { clearResults, getSoundTest } from '@/voice/sound-test';

jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn(() => Promise.resolve()) }));
jest.mock('expo-speech-recognition', () => {
  const listeners: Record<string, (event: unknown) => void> = {};
  return {
    ExpoSpeechRecognitionModule: {
      addListener: (name: string, listener: (event: unknown) => void) => {
        listeners[name] = listener;
      },
      emit: (name: string, event?: unknown) => listeners[name](event),
      requestMicrophonePermissionsAsync: jest.fn(),
      supportsOnDeviceRecognition: jest.fn(),
      setCategoryIOS: jest.fn(),
      setAudioSessionActiveIOS: jest.fn(),
      start: jest.fn(),
      abort: jest.fn(),
    },
  };
});

const native = Recognizer as unknown as { emit: (name: string, event?: unknown) => void };
const emit = (name: string, event?: unknown) => act(async () => native.emit(name, event));
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const spoken = () => jest.mocked(Speech.speak).mock.calls.map(([words]) => words);

const finishTalking = async () => {
  await act(async () => jest.mocked(Speech.speak).mock.lastCall?.[1]?.onDone?.());
  await wait(300);
};
const openMic = async () => {
  await emit('start');
  await emit('audiostart', { uri: null, timestamp: Date.now() });
};
const hear = (transcript: string, isFinal = true, confidence = 0.9) =>
  emit('result', { isFinal, results: [{ transcript, confidence, segments: [] }] });

beforeEach(async () => {
  jest.clearAllMocks();
  jest.mocked(Recognizer.requestMicrophonePermissionsAsync).mockResolvedValue({ granted: true } as never);
  jest.mocked(Recognizer.supportsOnDeviceRecognition).mockReturnValue(true);
  clearResults();
  await renderRouter({ _layout: RootLayout, index: ListsScreen, new: NewListScreen, 'sound-test': SoundTestScreen }, { initialUrl: '/' });
  await press('Sound test');
});

test.each([
  ['Check.', 'check'],
  ['gear down, check', 'check'],
  ['Czech', 'check'],
  ['say again', 'repeat'],
  ['go back', 'back'],
  ['checklist', 'ignored'],
  ['not checked', 'ignored'],
  ['don’t check', 'ignored'],
  ['stand by, check', 'ignored'],
  ['can you check the weather', 'ignored'],
  ['gear down', 'ignored'],
])('"%s" is read as %s', (heard, answer) => expect(readAnswer(heard, 0.9)).toBe(answer));

test('an unsure result is ignored, an unknown confidence is not', () => {
  expect(readAnswer('check', 0.1)).toBe('ignored');
  expect(readAnswer('check', null)).toBe('check');
});

test('the mic opens only after the app stops talking, and always on the device', async () => {
  await press('Start check run');
  expect(spoken()).toEqual(['Sample item 1, check']);
  await hear('check');
  expect(Recognizer.start).not.toHaveBeenCalled();
  expect(getSoundTest().results.log).toEqual([]);

  await finishTalking();
  expect(Recognizer.start).toHaveBeenCalledWith(expect.objectContaining({ requiresOnDeviceRecognition: true }));
});

test('a check moves to the next item once, and anything else stays on the item', async () => {
  await press('Start check run');
  await finishTalking();
  await openMic();
  await hear('what was that noise over there');
  await emit('end');
  expect(getSoundTest().item).toBe(1);
  expect(spoken()).toHaveLength(1);

  await openMic();
  await hear('check');
  await hear('check');
  await emit('end');
  expect(spoken()).toEqual(['Sample item 1, check', 'Sample item 2, check']);
  expect(screen.getByText('Heard 1 of 1 checks')).toBeTruthy();
});

test('words that stop changing count as finished, silence never moves on', async () => {
  await press('Start check run');
  await finishTalking();
  await openMic();
  await wait(60_000);
  expect(getSoundTest().item).toBe(1);

  await hear('check', false, 0);
  await wait(500);
  expect(getSoundTest().phase).toBe('listening');
  await wait(500);
  await emit('end');
  expect(getSoundTest().item).toBe(2);
});

test('missed and wrong checks marked by hand count in the results', async () => {
  await press('Start check run');
  await finishTalking();
  await openMic();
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

test('a call stops the test and does not restart it by itself', async () => {
  await press('Start check run');
  await finishTalking();
  await openMic();
  await emit('error', { error: 'interrupted' });
  await emit('end');
  await wait(10_000);
  expect(screen.getByText(/^Stopped by a call/)).toBeTruthy();
  expect(Recognizer.start).toHaveBeenCalledTimes(1);
});

test('with no offline speech the mic never opens', async () => {
  jest.mocked(Recognizer.supportsOnDeviceRecognition).mockReturnValue(false);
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
  const entry = { at: 0, setup: 'headset', mode: 'run', kind: 'check', heard: 'check', confidence: 0.9, replyMs: 800 } as const;
  const report = reportText({ ...NO_RESULTS, log: [entry] }, 'ios 26');
  expect(report).toContain('Heard 1 of 1 checks');
  expect(report).toContain('1970-01-01T00:00:00.000Z, headset, run, check, 0.90, 800, "check"');
  expect(report).not.toContain('Device mic');
});
