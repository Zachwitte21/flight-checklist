import {
  clearItemStatuses,
  insertChecklist,
  openChecklistDatabase,
  readChecklists,
  readSetting,
  rewriteChecklist,
  writeItemStatus,
  writeSetting,
} from '@/storage/database';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const add = (db: ReturnType<typeof openChecklistDatabase>, name: string) =>
  insertChecklist(db, { name, icon: 'list-checks', items: ['One', 'Two', 'Three'].map((text) => ({ text, response: null, answer: null })) });

afterEach(() => openChecklistDatabase().runSync('DELETE FROM checklists'));

test('a first launch holds no lists', () => expect(readChecklists(openChecklistDatabase())).toEqual([]));

test('every list and item gets its own random id', () => {
  const db = openChecklistDatabase();
  add(db, 'First');
  add(db, 'Second');
  const ids = readChecklists(db).flatMap(({ id, items }) => [id, ...items.map((item) => item.id)]);

  expect(ids).toHaveLength(8);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) expect(id).toMatch(UUID_V4);
});

test('checked items and ids survive the app being killed and reopened', () => {
  const before = openChecklistDatabase();
  add(before, 'Mine');
  const [mine] = readChecklists(before);
  writeItemStatus(before, mine.items[1].id, 'done');

  const [reopened, ...others] = readChecklists(openChecklistDatabase());

  expect(others).toEqual([]);
  expect(reopened.id).toBe(mine.id);
  expect(reopened.items.map(({ status }) => status)).toEqual(['todo', 'done', 'todo']);
});

test('starting over clears one list and leaves the others', () => {
  const db = openChecklistDatabase();
  add(db, 'First');
  add(db, 'Second');
  const [first, second] = readChecklists(db);
  writeItemStatus(db, first.items[0].id, 'done');
  writeItemStatus(db, second.items[0].id, 'done');

  clearItemStatuses(db, second.id);

  const after = readChecklists(db);
  expect(after[0].items[0].status).toBe('done');
  expect(after[1].items.every(({ status }) => status === 'todo')).toBe(true);
});

test('an edit renames, rewords, adds, removes and clears checks on one list only, and kept items keep their ids', () => {
  const db = openChecklistDatabase();
  add(db, 'First');
  add(db, 'Second');
  const [first, second] = readChecklists(db);
  for (const { items } of [first, second]) writeItemStatus(db, items[2].id, 'done');
  const untouched = readChecklists(db)[1];

  rewriteChecklist(db, first.id, 'Renamed', [
    { id: first.items[0].id, text: 'One', answer: 'set' },
    { id: null, text: 'Between', answer: null },
    { id: first.items[2].id, text: 'Three, reworded', answer: null },
  ]);

  const [edited, other] = readChecklists(openChecklistDatabase());
  expect(edited).toEqual({
    ...first,
    name: 'Renamed',
    items: [
      { ...first.items[0], answer: 'set' },
      { id: expect.stringMatching(UUID_V4), text: 'Between', response: null, answer: null, status: 'todo' },
      { ...first.items[2], text: 'Three, reworded' },
    ],
  });
  expect(other).toEqual(untouched);
});

test('an edit that fails halfway changes nothing', () => {
  const db = openChecklistDatabase();
  add(db, 'Mine');
  writeItemStatus(db, readChecklists(db)[0].items[0].id, 'done');
  const before = readChecklists(db);

  expect(() =>
    rewriteChecklist(db, before[0].id, 'Renamed', [
      { id: before[0].items[1].id, text: 'Reworded', answer: null },
      { id: null, text: null as unknown as string, answer: null },
    ]),
  ).toThrow();

  expect(readChecklists(db)).toEqual(before);
});

test('deleting a list deletes its items', () => {
  const db = openChecklistDatabase();
  add(db, 'Mine');

  db.runSync('DELETE FROM checklists');

  expect(db.getAllSync('SELECT id FROM checklist_items')).toEqual([]);
});

test('a database from a newer app version is refused, not rewritten', () => {
  const db = openChecklistDatabase();
  add(db, 'Mine');
  db.execSync('PRAGMA user_version = 99');

  expect(() => openChecklistDatabase()).toThrow('newer than this app');
  expect(readChecklists(db)).toHaveLength(1);
  db.execSync('PRAGMA user_version = 3');
});

const OLDER = {
  1: 'ALTER TABLE checklist_items DROP COLUMN answer; DROP TABLE settings; PRAGMA user_version = 1',
  2: 'PRAGMA user_version = 2',
} as const;

test.each([1, 2] as const)('a version %i database loses only the sample lists and keeps the pilot\'s own, with ids and progress', (version) => {
  const db = openChecklistDatabase();
  for (const name of ['Emergency', 'Mine', 'Takeoff', 'Mine too']) add(db, name);
  db.runSync("UPDATE checklists SET is_sample = 1, bundled_id = name WHERE name IN ('Emergency', 'Takeoff')");
  writeItemStatus(db, readChecklists(db)[1].items[2].id, 'done');
  const own = readChecklists(db).filter(({ name }) => name.startsWith('Mine'));
  db.execSync(OLDER[version]);

  const upgraded = openChecklistDatabase();

  expect(readChecklists(upgraded)).toEqual(own);
  expect(upgraded.getAllSync('SELECT id FROM checklist_items')).toHaveLength(6);
  writeSetting(upgraded, 'mic', 'device');
  writeSetting(upgraded, 'mic', 'split');
  expect(readSetting(openChecklistDatabase(), 'mic')).toBe('split');
});
