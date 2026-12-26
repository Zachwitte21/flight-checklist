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

const ROUTES = { _layout: RootLayout, index: ListsScreen, new: NewListScreen, 'checklist/[id]': ChecklistScreen };

const native = Recognizer as unknown as { emit: (name: string, event?: unknown) => void };
const emit = (name: string, event?: unknown) => act(async () => native.emit(name, event));
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const item = (name: string) => screen.getByRole('checkbox', { name });
const spoken = () => jest.mocked(Speech.speak).mock.calls.map(([words]) => words);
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

beforeEach(() => jest.clearAllMocks());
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
  expect(answersFor(' , ')).toEqual(['check']);
  expect(soundsLikeAnswer('Gear, three green', answers)).toBe(true);
});

test('an answer said right after the item counts, checks it, and reads the next one', async () => {
  const name = await openList([['First thing'], ['Second thing']]);
  await press('Start voice');
  expect(Recognizer.start).toHaveBeenCalledWith(expect.objectContaining({ requiresOnDeviceRecognition: true }));
  await readItem();

  await hear('thing check', false);
  expect(item('First thing')).not.toBeChecked();
  await wait(400);
  expect(item('First thing')).toBeChecked();
  await emit('end');
  await readItem();
  expect(spoken()).toEqual(['First thing', 'Second thing']);

  await hear('check');
  await emit('end');
  expect(item('Second thing')).toBeChecked();
  expect(spoken().at(-1)).toBe(`${name} complete`);
  expect(screen.queryByRole('button', { name: 'Stop voice' })).toBeNull();
});

test('silence, other talk and words said while the item is read never check anything', async () => {
  await openList([['First thing'], ['Second thing']]);
  await press('Start voice');
  await emit('start');
  await hear('check', false);
  await finishTalking();
  await hear('check', false);
  await wait(60_000);
  await hear('check what was that noise over there');
  await wait(60_000);

  expect(item('First thing')).not.toBeChecked();
  expect(spoken()).toEqual(['First thing']);
  await press('Stop voice');
});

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
  await wait(400);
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
  const place = View.prototype as unknown as { measureInWindow: (done: (...frame: number[]) => void) => void };
  jest.spyOn(place, 'measureInWindow').mockImplementation((done) => done(20, 200, 160, 56));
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
