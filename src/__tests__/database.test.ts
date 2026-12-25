import {
  clearItemStatuses,
  insertChecklist,
  openChecklistDatabase,
  readChecklists,
  readSetting,
  writeItemStatus,
  writeSetting,
} from '@/storage/database';
import { BUNDLED } from '@/data/bundled';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test('a first launch holds the bundled lists, emergency first, with nothing checked', () => {
  const lists = readChecklists(openChecklistDatabase());

  expect(lists.map(({ name }) => name)).toEqual(['Emergency', 'Takeoff', 'Landing', 'Pre-Flight']);
  expect(lists[0].items.map(({ text }) => text)).toEqual(['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Item 5']);
  expect(lists.flatMap(({ items }) => items).every(({ status }) => status === 'todo')).toBe(true);
});

test('every list and item gets its own random id', () => {
  const lists = readChecklists(openChecklistDatabase());
  const ids = lists.flatMap(({ id, items }) => [id, ...items.map((item) => item.id)]);

  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) expect(id).toMatch(UUID_V4);
});

test('checked items and ids survive the app being killed and reopened', () => {
  const before = openChecklistDatabase();
  const takeoff = readChecklists(before)[1];
  writeItemStatus(before, takeoff.items[1].id, 'done');

  const reopened = readChecklists(openChecklistDatabase());

  expect(reopened).toHaveLength(4);
  expect(reopened[1].id).toBe(takeoff.id);
  expect(reopened[1].items.map(({ status }) => status)).toEqual(['todo', 'done', 'todo', 'todo', 'todo']);
});

test('starting over clears one list and leaves the others', () => {
  const db = openChecklistDatabase();
  const [emergency, takeoff] = readChecklists(db);
  writeItemStatus(db, emergency.items[0].id, 'done');
  writeItemStatus(db, takeoff.items[0].id, 'done');

  clearItemStatuses(db, takeoff.id);

  const after = readChecklists(db);
  expect(after[0].items[0].status).toBe('done');
  expect(after[1].items.every(({ status }) => status === 'todo')).toBe(true);
});

test('deleting a list deletes its items', () => {
  const db = openChecklistDatabase();
  insertChecklist(db, {
    name: 'Mine',
    icon: 'list-checks',
    sample: false,
    bundledId: null,
    items: [{ text: 'One', response: null, answer: null, bundledId: null }],
  });
  const mine = readChecklists(db).at(-1)!;
  expect(mine.name).toBe('Mine');

  db.runSync('DELETE FROM checklists WHERE id = ?', mine.id);

  expect(db.getAllSync('SELECT id FROM checklist_items WHERE checklist_id = ?', mine.id)).toEqual([]);
});

test('a database from a newer app version is refused, not rewritten', () => {
  const db = openChecklistDatabase();
  db.execSync('PRAGMA user_version = 99');

  expect(() => openChecklistDatabase()).toThrow('newer than this app');
  expect(readChecklists(db).length).toBeGreaterThan(0);
  db.execSync('PRAGMA user_version = 2');
});

test('a version 1 database keeps its lists, ids and progress, and takes answers and settings after the upgrade', () => {
  const db = openChecklistDatabase();
  writeItemStatus(db, readChecklists(db)[1].items[2].id, 'done');
  db.execSync('ALTER TABLE checklist_items DROP COLUMN answer; DROP TABLE settings; PRAGMA user_version = 1');
  const old = db.getAllSync('SELECT * FROM checklist_items ORDER BY id');

  const upgraded = openChecklistDatabase();

  expect(upgraded.getAllSync('SELECT * FROM checklist_items ORDER BY id')).toEqual(old.map((row) => ({ ...(row as object), answer: null })));
  expect(readChecklists(upgraded)).toHaveLength(4);
  writeSetting(upgraded, 'mic', 'device');
  writeSetting(upgraded, 'mic', 'split');
  expect(readSetting(openChecklistDatabase(), 'mic')).toBe('split');
});

// The tables have no section column yet, so a second section would lose its heading.
test('each bundled checklist has one section', () => {
  for (const { checklist } of BUNDLED) expect(checklist.sections).toHaveLength(1);
});
