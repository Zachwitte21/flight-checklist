import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule as Recognizer } from 'expo-speech-recognition';
import { AppState, View } from 'react-native';

import RootLayout from '@/app/_layout';
import ChecklistScreen from '@/app/checklist/[id]';
import ListsScreen from '@/app/index';
import NewListScreen from '@/app/new';
import * as database from '@/storage/database';
import { answersFor, readAnswer, soundsLikeAnswer } from '@/voice/answer';
import { ROUTES as MIC_ROUTES } from '@/voice/mic';

const mockHeadset = { connected: true, changed: () => undefined as void };
jest.mock('expo', () => ({
  ...jest.requireActual('expo'),
  requireOptionalNativeModule: () => ({
    hasHeadset: () => mockHeadset.connected,
    addListener: (_: string, listener: () => void) => {
      mockHeadset.changed = listener;
      return { remove: () => undefined };
    },
  }),
}));
const plug = (connected: boolean) =>
  act(async () => {
    mockHeadset.connected = connected;
    mockHeadset.changed();
  });

// The menu opens only once the button has a place on screen, which tests never give it.
const placeMicButton = () => {
  const place = View.prototype as unknown as { measureInWindow: (done: (...frame: number[]) => void) => void };
  jest.spyOn(place, 'measureInWindow').mockImplementation((done) => done(20, 200, 160, 56));
};

const ROUTES = { _layout: RootLayout, index: ListsScreen, new: NewListScreen, 'checklist/[id]': ChecklistScreen };

const native = Recognizer as unknown as { emit: (name: string, event?: unknown) => void };
const emit = (name: string, event?: unknown) => act(async () => native.emit(name, event));
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const item = (name: string) => screen.getByRole('checkbox', { name });
const spoken = () => jest.mocked(Speech.speak).mock.calls.map(([words]) => words);
const startTalking = (ms = 1000) =>
  act(async () => {
    jest.mocked(Speech.speak).mock.lastCall?.[1]?.onStart?.();
    jest.advanceTimersByTime(ms);
  });
const finishTalking = () => act(async () => jest.mocked(Speech.speak).mock.lastCall?.[1]?.onDone?.());
const hear = (transcript: string, isFinal = true) =>
  emit('result', { isFinal, results: [{ transcript, confidence: isFinal ? 0.9 : 0, segments: [] }] });

// Opens the mic, reads the item and leaves voice listening.
const readItem = async () => {
  await emit('start');
  await finishTalking();
};

async function openList(items: [text: string, answer?: string][]) {
  await renderRouter(ROUTES, { initialUrl: '/' });
  await press('New list');
  const name = `List ${Math.random()}`;
  await fireEvent.changeText(screen.getByLabelText('List name'), name);
  for (const [index, [text, answer]] of items.entries()) {
    await fireEvent.changeText(screen.getByLabelText(`Item ${index + 1}`), text);
    if (answer) await fireEvent.changeText(screen.getByLabelText(`Answer for item ${index + 1}`), answer);
  }
  await press('Save');
  await press(name);
  return name;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockHeadset.connected = true;
});
afterEach(() => jest.restoreAllMocks());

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
])('"%s" is read as %s', (heard, answer) => expect(readAnswer(heard, 0.9, ['check'])).toBe(answer));

test('an unsure result is ignored, an unknown confidence is not', () => {
  expect(readAnswer('check', 0.1, ['check'])).toBe('ignored');
  expect(readAnswer('check', null, ['check'])).toBe('check');
});

test('typed answers replace "check", and commas give a choice', () => {
  const answers = answersFor('Three green, not required,');
  expect(readAnswer('3 green', 0.9, answers)).toBe('check');
  expect(readAnswer('not required', 0.9, answers)).toBe('check');
  expect(readAnswer('check', 0.9, answers)).toBe('ignored');
  expect(answersFor(' , ')).toEqual(['check', 'complete']);
  expect(soundsLikeAnswer('Gear, three green', answers)).toBe(true);
});

test('an answer said right after the item counts, checks it, and reads the next one', async () => {
  const name = await openList([['First thing'], ['Second thing']]);
  await press('Start voice');
  expect(Recognizer.start).toHaveBeenCalledWith(expect.objectContaining({ requiresOnDeviceRecognition: true }));
  await readItem();

  await hear('thing check', false);
  expect(item('First thing')).not.toBeChecked();
  await wait(300);
  expect(item('First thing')).toBeChecked();
  await emit('end');
  await readItem();
  expect(spoken()).toEqual(['First thing', 'Second thing']);

  await hear('check');
  await emit('end');
  expect(item('Second thing')).toBeChecked();
  expect(spoken().at(-1)).toBe(`${name} complete`);
  expect(screen.queryByRole('button', { name: 'Stop voice' })).toBeNull();
  await finishTalking();
});

test('silence and other talk never check anything', async () => {
  await openList([['First thing'], ['Second thing']]);
  await press('Start voice');
  await emit('start');
  await finishTalking();
  await wait(60_000);
  await hear('check what was that noise over there');
  await wait(60_000);

  expect(item('First thing')).not.toBeChecked();
  expect(spoken()).toEqual(['First thing']);
  await press('Stop voice');
});

test('an answer in the middle of the reading checks the item, stops the reading and moves on', async () => {
  await openList([['First long thing'], ['Second thing']]);
  await press('Start voice');
  await emit('start');
  await startTalking();
  await hear('first long', false);
  await hear('first long complete', false);
  jest.mocked(Speech.stop).mockClear();
  await wait(300);
  expect(item('First long thing')).toBeChecked();
  expect(item('Second thing')).not.toBeChecked();
  expect(Speech.stop).toHaveBeenCalled();
  await emit('end');
  await emit('start');
  expect(spoken()).toEqual(['First long thing', 'Second thing']);

  // The same word again, before the second item can have been heard.
  await startTalking(200);
  await hear('check');
  await wait(1000);
  expect(item('Second thing')).not.toBeChecked();
  await press('Stop voice');
});

test('an answer that is still settling when the reading ends counts once', async () => {
  await openList([['First thing'], ['Second thing'], ['Third thing']]);
  await press('Start voice');
  await emit('start');
  await startTalking();
  await hear('first check', false);
  await finishTalking();
  await wait(300);
  expect(item('First thing')).toBeChecked();
  expect(item('Second thing')).not.toBeChecked();
  await press('Stop voice');
});

test('other talk, doubt and a word that turns into another never interrupt the reading', async () => {
  await openList([['Do not touch the lever'], ['Second thing']]);
  await press('Start voice');
  await emit('start');
  await startTalking();
  await hear('did you check', false);
  await wait(1000);
  await hear('do not check', false);
  await wait(1000);
  await hear('check', false);
  await wait(200);
  await hear('checklist', false);
  await wait(1000);
  await finishTalking();
  await wait(5000);
  expect(item('Do not touch the lever')).not.toBeChecked();
  expect(spoken()).toEqual(['Do not touch the lever']);
  await press('Stop voice');
});

test.each([['Clear the deck', true], ['Clock', true], ['Mags checked', true], ['Paperwork completed', true], ['Fuel pump', false]])(
  '"%s" read aloud could pass for an answer: %s',
  (text, close) => expect(soundsLikeAnswer(text, answersFor(null))).toBe(close),
);

test('the app never answers itself when an item holds its own answer', async () => {
  await openList([['Oil check'], ['Second thing']]);
  await press('Start voice');
  expect(spoken()).toEqual(['Oil check']);
  expect(Recognizer.start).not.toHaveBeenCalled();
  await hear('check');
  expect(item('Oil check')).not.toBeChecked();

  await finishTalking();
  await wait(150);
  await emit('start');
  await hear('check');
  expect(item('Oil check')).toBeChecked();
  await press('Stop voice');
});

test('an item with its own answer takes only that answer', async () => {
  await openList([['Gear', 'down, three green'], ['Second thing']]);
  await press('Start voice');
  await readItem();
  expect(screen.getByText('Say "down" or "three green"')).toBeTruthy();
  await hear('check');
  expect(item('Gear')).not.toBeChecked();
  await hear('3 green');
  expect(item('Gear')).toBeChecked();
  await press('Stop voice');
});

test('"go back" unchecks the item before and reads it again', async () => {
  await openList([['First thing'], ['Second thing']]);
  await fireEvent.press(item('First thing'));
  await press('Start voice');
  await readItem();
  await hear('go back');
  await emit('end');
  await readItem();
  expect(item('First thing')).not.toBeChecked();
  expect(spoken()).toEqual(['Second thing', 'First thing']);
  await press('Stop voice');
});

test('a check by hand moves voice on, and a late answer does not check the next item', async () => {
  await openList([['First thing'], ['Second thing'], ['Third thing']]);
  await press('Start voice');
  await readItem();
  await hear('check', false);
  await fireEvent.press(item('First thing'));
  await wait(300);
  await hear('check');
  expect(item('Second thing')).not.toBeChecked();
  await emit('end');
  await readItem();
  expect(spoken()).toEqual(['First thing', 'Second thing']);
  await press('Stop voice');
});

test('a check that cannot be saved is not shown, and voice stops and says so', async () => {
  await openList([['First thing'], ['Second thing']]);
  await press('Start voice');
  await readItem();
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.spyOn(database, 'writeItemStatus').mockImplementation(() => {
    throw new Error('disk full');
  });
  await hear('check');
  expect(item('First thing')).not.toBeChecked();
  expect(screen.getByText(/^That check could not be saved/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Start voice' })).toBeTruthy();
});

test('leaving the app or the checklist turns the mic off', async () => {
  const watch = jest.spyOn(AppState, 'addEventListener');
  await openList([['First thing'], ['Second thing']]);
  await press('Start voice');
  await readItem();
  await act(async () => watch.mock.calls.filter(([type]) => type === 'change').forEach(([, listener]) => listener('background')));
  expect(Recognizer.abort).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/^Voice was stopped by a call/)).toBeTruthy();

  await press('Start voice');
  await readItem();
  await press('Back to lists');
  expect(Recognizer.abort).toHaveBeenCalledTimes(2);
});

test('the mic drops down over the checklist, and a pick is kept and used', async () => {
  placeMicButton();
  const name = await openList([['First thing'], ['Second thing']]);

  await press('Mic: Headset. Change');
  expect(screen.getByRole('radio', { name: 'Headset' })).toBeChecked();
  await press('Close mic menu');
  await wait(300);
  expect(screen.queryByRole('radio')).toBeNull();

  await press('Mic: Headset. Change');
  await fireEvent.press(screen.getByRole('radio', { name: 'This device' }));
  await wait(300);
  expect(screen.queryByRole('radio')).toBeNull();
  await press('Back to lists');
  await press(name);
  expect(screen.getByRole('button', { name: 'Mic: This device. Change' })).toBeTruthy();

  await press('Start voice');
  expect(Recognizer.setCategoryIOS).toHaveBeenCalledWith(MIC_ROUTES.device);
  await press('Stop voice');
});

test('the mic button is there only while a headset is connected, and a pick survives unplugging', async () => {
  placeMicButton();
  mockHeadset.connected = false;
  await openList([['First thing']]);
  const micButton = () => screen.queryByRole('button', { name: /^Mic: / });
  expect(micButton()).toBeNull();
  expect(screen.getByRole('button', { name: 'Start voice' })).toBeTruthy();
  expect(screen.getByTestId('mic-slot')).toHaveStyle({ width: 56 });

  await plug(true);
  await press(/^Mic: /);
  await fireEvent.press(screen.getByRole('radio', { name: 'Headset sound, device mic' }));
  await wait(300);
  await press(/^Mic: /);
  await plug(false);
  expect(micButton()).toBeNull();
  expect(screen.queryByRole('radio')).toBeNull();

  await plug(true);
  expect(screen.queryByRole('radio')).toBeNull();
  expect(screen.getByRole('button', { name: 'Mic: Headset sound, device mic. Change' })).toBeTruthy();
});

test('stopping voice puts the audio route back, so a Bluetooth headset can be seen again', async () => {
  await openList([['First thing']]);
  await press('Start voice');
  await readItem();
  await press('Stop voice');
  expect(Recognizer.setCategoryIOS).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'playAndRecord' }));
  await emit('end');
  expect(Recognizer.setCategoryIOS).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'soloAmbient' }));
});
