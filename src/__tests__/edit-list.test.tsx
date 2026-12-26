import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import RootLayout from '@/app/_layout';
import ChecklistScreen from '@/app/checklist/[id]';
import EditListScreen from '@/app/edit/[id]';
import ListsScreen from '@/app/index';
import NewListScreen from '@/app/new';
import * as database from '@/storage/database';
import { createChecklist } from '@/storage/store';
import * as voice from '@/voice/voice';

const ROUTES = { _layout: RootLayout, index: ListsScreen, new: NewListScreen, 'checklist/[id]': ChecklistScreen, 'edit/[id]': EditListScreen };

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);
const names = () => screen.getAllByRole('checkbox').map(({ props }) => props.accessibilityLabel);
const box = (name: string) => screen.getByRole('checkbox', { name });

async function openList(name: string) {
  createChecklist(name, ['One', 'Two', 'Three'].map((text) => ({ text, answer: null })));
  await renderRouter(ROUTES, { initialUrl: '/' });
  await press(new RegExp(`^${name}`));
}

const spyAlert = () => jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const choose = (alert: ReturnType<typeof spyAlert>, choice: string) =>
  act(async () => alert.mock.lastCall?.[2]?.find(({ text }) => text === choice)?.onPress?.());

afterEach(() => jest.restoreAllMocks());

test('the editor opens with what is saved, and shows the edited list after Save', async () => {
  const alert = spyAlert();
  await openList('Alpha');
  await press('Edit list');
  expect(screen.getByLabelText('List name').props.value).toBe('Alpha');
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

  await type('List name', 'Alpha two');
  await type('Item 1', 'One, reworded');
  await type('Answer for item 1', 'set');
  await press('Remove item 2');
  await type('Item 3', 'Four');
  await press('Save');

  expect(alert).not.toHaveBeenCalled();
  expect(screen.getByRole('header', { name: 'Alpha two' })).toBeTruthy();
  expect(names()).toEqual(['One, reworded', 'Three', 'Four']);
  await press('Edit list');
  expect(screen.getByLabelText('Answer for item 1').props.value).toBe('set');
});

test('Return on an item adds one below it', async () => {
  await openList('Bravo');
  await press('Edit list');

  await fireEvent(screen.getByLabelText('Item 1'), 'submitEditing', { nativeEvent: { text: 'One' } });
  expect(screen.getByLabelText('Item 2').props.value).toBe('');
  await type('Item 2', 'Between');
  await press('Save');

  expect(names()).toEqual(['One', 'Between', 'Two', 'Three']);
});

test('with items checked, only a confirmed Save clears the checks', async () => {
  const alert = spyAlert();
  await openList('Charlie');
  await fireEvent.press(box('One'));

  await press('Edit list');
  await press('Close');
  expect(alert).not.toHaveBeenCalled();
  expect(box('One')).toBeChecked();

  await press('Edit list');
  await type('Item 2', 'Two, reworded');
  await press('Close');
  expect(alert.mock.lastCall?.[0]).toBe('Discard your changes?');
  await choose(alert, 'Discard');
  expect(names()).toEqual(['One', 'Two', 'Three']);
  expect(box('One')).toBeChecked();

  await press('Edit list');
  await type('Item 2', 'Two, reworded');
  await press('Save');
  expect(alert.mock.lastCall?.[0]).toBe('Save and start over?');
  expect(database.readChecklists(database.openChecklistDatabase()).at(-1)?.items[0].status).toBe('done');
  await choose(alert, 'Save and start over');
  expect(names()).toEqual(['One', 'Two, reworded', 'Three']);
  expect(box('One')).not.toBeChecked();
});

test('an edit that could not be saved stays in the editor and says so', async () => {
  await openList('Delta');
  await press('Edit list');
  await type('Item 1', 'Changed');
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.spyOn(database, 'rewriteChecklist').mockImplementation(() => {
    throw new Error('disk full');
  });

  await press('Save');

  expect(screen.getByText(/could not be saved/)).toBeTruthy();
  expect(screen.getByLabelText('Item 1').props.value).toBe('Changed');
});

test('opening the editor stops voice', async () => {
  await openList('Echo');
  const stop = jest.spyOn(voice, 'stopVoice');

  await press('Edit list');

  expect(stop).toHaveBeenCalled();
});

test('editing a list id that does not exist shows a way back', async () => {
  await renderRouter(ROUTES, { initialUrl: '/edit/nope' });

  expect(screen.getByText(/was not found/)).toBeTruthy();
  await press('Back to lists');
  expect(screen).toHavePathname('/');
});
