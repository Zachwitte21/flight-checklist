import { screen } from '@testing-library/react-native';
import * as SQLite from 'expo-sqlite';
import { renderRouter } from 'expo-router/testing-library';

import ListsScreen from '@/app/index';

type TestFiles = { readTestFile: (name: string) => string; writeTestFile: (name: string, text: string) => void };
const { readTestFile, writeTestFile } = SQLite as unknown as TestFiles;

test('a damaged database is reported to the pilot and left as it was', async () => {
  const damaged = 'not a database '.repeat(100);
  writeTestFile('checklists.db', damaged);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);

  await renderRouter({ index: ListsScreen });

  expect(screen.getByText(/could not be opened/)).toBeTruthy();
  expect(screen.queryByText(/^No lists yet/)).toBeNull();
  expect(readTestFile('checklists.db')).toBe(damaged);
});
