import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert, TextInput } from 'react-native';

import RootLayout from '@/app/_layout';
import ChecklistScreen from '@/app/checklist/[id]';
import EditListScreen from '@/app/edit/[id]';
import ListsScreen from '@/app/index';
import NewListScreen from '@/app/new';
import { REFERENCE_NOTICE } from '@/constants/legal';
import * as database from '@/storage/database';
import { createChecklist } from '@/storage/store';

const ROUTES = { _layout: RootLayout, index: ListsScreen, new: NewListScreen, 'checklist/[id]': ChecklistScreen, 'edit/[id]': EditListScreen };

const open = (initialUrl = '/') => renderRouter(ROUTES, { initialUrl });
const press = (name: string | RegExp, role = 'button') => fireEvent.press(screen.getByRole(role, { name }));
const item = (n: number) => screen.getByRole('checkbox', { name: `Item ${n}` });

const save = (name: string) => createChecklist(name, [1, 2, 3, 4, 5].map((n) => ({ text: `Item ${n}`, answer: null })));

afterEach(() => jest.restoreAllMocks());

test('a first launch has no lists, says how to make one, and shows the reference-only notice', async () => {
  await open();

  expect(screen.getByText(/^No lists yet/)).toBeTruthy();
  expect(screen.getByText(REFERENCE_NOTICE)).toBeTruthy();
});

test('a tap checks one item, a bounced second tap changes nothing, a later tap unchecks', async () => {
  save('Takeoff');
  await open();
  await press(/^Takeoff/);
  expect(item(1)).not.toBeChecked();

  await fireEvent.press(item(1));
  await fireEvent.press(item(1));
  expect(item(1)).toBeChecked();
  expect(item(2)).not.toBeChecked();
  expect(screen.getByText('1 of 5')).toBeTruthy();

  await act(async () => jest.advanceTimersByTime(1000));
  await fireEvent.press(item(1));
  expect(item(1)).not.toBeChecked();
});

test('an item that could not be saved does not look checked', async () => {
  save('Landing');
  await open();
  await press(/^Landing/);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.spyOn(database, 'writeItemStatus').mockImplementation(() => {
    throw new Error('disk full');
  });

  await fireEvent.press(item(1));

  expect(item(1)).not.toBeChecked();
  expect(screen.getByText(/could not be saved/)).toBeTruthy();
});

test('starting over clears an unfinished list at once', async () => {
  save('Pre-Flight');
  await open();
  await press(/^Pre-Flight/);
  expect(screen.getByRole('button', { name: 'Start over' })).toBeDisabled();
  await fireEvent.press(item(1));

  await press('Start over');
  expect(item(1)).not.toBeChecked();
});

test('a finished list says so to screen readers only', async () => {
  save('Emergency');
  await open();
  await press(/^Emergency/);
  for (const n of [1, 2, 3, 4, 5]) await fireEvent.press(item(n));

  expect(screen.getByRole('header', { name: 'Emergency, Complete' })).toBeTruthy();
  expect(screen.queryByText('Complete')).toBeNull();
});

test('the progress ring waits for the first check, and a finished list shows only its mark', async () => {
  save('Climb');
  await open();
  const row = () => within(screen.getByRole('button', { name: /^Climb/ }));
  expect(row().queryByTestId('ring')).toBeNull();

  await press(/^Climb/);
  await fireEvent.press(item(1));
  await press('Back to lists');
  expect(row().getByTestId('ring')).toBeTruthy();
  expect(row().getByText('1 of 5')).toBeTruthy();

  await press(/^Climb/);
  for (const n of [2, 3, 4, 5]) await fireEvent.press(item(n));
  await press('Back to lists');
  expect(screen.getByRole('button', { name: 'Climb, Complete' })).toBeTruthy();
  expect(row().queryByText('Complete')).toBeNull();
});

test('a new list is saved and shown last', async () => {
  await open();
  await press('New list');
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

  await fireEvent.changeText(screen.getByLabelText('List name'), 'Fuel stop');
  await fireEvent.changeText(screen.getByLabelText('Item 1'), 'First thing');
  await fireEvent.changeText(screen.getByLabelText('Item 2'), 'Second thing');
  await press('Save');

  expect(screen).toHavePathname('/');
  await press('Fuel stop');
  expect(screen.getByRole('checkbox', { name: 'First thing' })).toBeTruthy();
  expect(screen.getByRole('checkbox', { name: 'Second thing' })).toBeTruthy();
});

test('the answer box of an item stays hidden until something is typed in it', async () => {
  await open();
  await press('New list');
  expect(screen.queryByLabelText('Answer for item 1')).toBeNull();

  await fireEvent.changeText(screen.getByLabelText('Item 1'), 'F');
  expect(screen.getByLabelText('Answer for item 1')).toBeTruthy();
  expect(screen.queryByLabelText('Answer for item 2')).toBeNull();

  await fireEvent.changeText(screen.getByLabelText('Item 1'), '');
  expect(screen.queryByLabelText('Answer for item 1')).toBeNull();
});

test('Return moves to the next item even when it arrives before that row is drawn', async () => {
  await open();
  await press('New list');
  const { onChangeText, onSubmitEditing } = screen.getByLabelText('Item 1').props;

  await act(async () => {
    onChangeText('First thing');
    onSubmitEditing({ nativeEvent: { text: 'First thing' } });
  });

  const focus = (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype.focus;
  expect(focus.mock.contexts.map(({ props }) => props.accessibilityLabel)).toEqual(['Item 2']);
});

test('closing a started list asks before dropping it, and Discard leaves', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  await open();
  await press('New list');
  await fireEvent.changeText(screen.getByLabelText('List name'), 'Half typed');

  await press('Close');

  expect(alert.mock.calls[0][0]).toBe('Discard this list?');
  expect(screen).toHavePathname('/new');

  await act(async () => alert.mock.calls[0][2]?.find(({ text }) => text === 'Discard')?.onPress?.());
  expect(screen).toHavePathname('/');
  expect(alert).toHaveBeenCalledTimes(1);
});

test('a list id that does not exist shows a way back', async () => {
  await open('/checklist/nope');

  expect(screen.getByText(/was not found/)).toBeTruthy();
  await press('Back to lists');
  expect(screen).toHavePathname('/');
});
