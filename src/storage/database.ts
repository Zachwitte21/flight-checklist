import { openDatabaseSync } from 'expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

import type { IconName } from '@/constants/icons';

export type ItemStatus = 'todo' | 'done';
export type ChecklistItem = { id: string; text: string; response: string | null; answer: string | null; status: ItemStatus };
export type Checklist = { id: string; name: string; icon: IconName; items: ChecklistItem[] };

type NewChecklist = {
  name: string;
  icon: IconName;
  items: { text: string; response: string | null; answer: string | null }[];
};
// An item with an id is already saved and keeps its row; one without is new.
export type ItemEdit = { id: string | null; text: string; answer: string | null };
type ChecklistRow = { id: string; name: string; icon: IconName };
type ItemRow = ChecklistItem & { checklist_id: string };

const SCHEMA_VERSION = 3;

const SCHEMA = `
  CREATE TABLE checklists (
    id TEXT PRIMARY KEY NOT NULL,
    bundled_id TEXT UNIQUE,
    name TEXT NOT NULL,
    icon TEXT NOT NULL,
    is_sample INTEGER NOT NULL DEFAULT 0,
    position INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE checklist_items (
    id TEXT PRIMARY KEY NOT NULL,
    checklist_id TEXT NOT NULL REFERENCES checklists (id) ON DELETE CASCADE,
    bundled_id TEXT,
    position INTEGER NOT NULL,
    text TEXT NOT NULL,
    response TEXT,
    status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'done')),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX checklist_items_by_checklist ON checklist_items (checklist_id, position);
`;

const TO_VERSION_2 = `
  ALTER TABLE checklist_items ADD COLUMN answer TEXT;
  CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
`;

// Version 1 and 2 installs hold made-up sample lists that the app no longer ships.
const TO_VERSION_3 = 'DELETE FROM checklists WHERE is_sample = 1';

// A random version 4 UUID from SQLite itself, so rows from two devices never clash if lists ever sync.
const NEW_ID = `
  SELECT lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-'
    || substr('89ab', 1 + (random() & 3), 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))) AS id
`;

export function openChecklistDatabase(): SQLiteDatabase {
  const db = openDatabaseSync('checklists.db');
  db.execSync('PRAGMA foreign_keys = ON');
  const version = db.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version ?? 0;
  if (version > SCHEMA_VERSION) throw new Error(`checklists.db has version ${version}, newer than this app`);
  if (version === SCHEMA_VERSION) return db;
  db.withTransactionSync(() => {
    if (version < 1) db.execSync(SCHEMA);
    if (version < 2) db.execSync(TO_VERSION_2);
    if (version < 3) db.execSync(TO_VERSION_3);
    db.execSync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
  return db;
}

export function readChecklists(db: SQLiteDatabase): Checklist[] {
  const items = db.getAllSync<ItemRow>(
    'SELECT checklist_id, id, text, response, answer, status FROM checklist_items ORDER BY checklist_id, position',
  );
  return db
    .getAllSync<ChecklistRow>('SELECT id, name, icon FROM checklists ORDER BY position')
    .map(({ id, name, icon }) => ({
      id,
      name,
      icon,
      items: items
        .filter((item) => item.checklist_id === id)
        .map((item) => ({ id: item.id, text: item.text, response: item.response, answer: item.answer, status: item.status })),
    }));
}

export function readSetting(db: SQLiteDatabase, key: string): string | undefined {
  return db.getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key)?.value;
}

export function writeSetting(db: SQLiteDatabase, key: string, value: string) {
  db.runSync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', key, value);
}

export function insertChecklist(db: SQLiteDatabase, checklist: NewChecklist) {
  db.withTransactionSync(() => insertRows(db, checklist));
}

// Checks belong to the old wording, so an edit ends that run: both change together or not at all.
export function rewriteChecklist(db: SQLiteDatabase, checklistId: string, name: string, items: ItemEdit[]) {
  db.withTransactionSync(() => {
    const now = Date.now();
    db.runSync('UPDATE checklists SET name = ?, updated_at = ? WHERE id = ?', name, now, checklistId);
    const kept = new Set(items.map(({ id }) => id));
    db.getAllSync<{ id: string }>('SELECT id FROM checklist_items WHERE checklist_id = ?', checklistId)
      .filter(({ id }) => !kept.has(id))
      .forEach(({ id }) => db.runSync('DELETE FROM checklist_items WHERE id = ?', id));
    items.forEach(({ id, text, answer }, position) => {
      if (id === null) return insertItem(db, checklistId, position, { text, answer, response: null }, now);
      db.runSync(
        `UPDATE checklist_items SET position = ?, text = ?, answer = ?, status = 'todo', updated_at = ?
         WHERE id = ? AND checklist_id = ?`,
        [position, text, answer, now, id, checklistId],
      );
    });
  });
}

export function writeItemStatus(db: SQLiteDatabase, itemId: string, status: ItemStatus) {
  db.runSync('UPDATE checklist_items SET status = ?, updated_at = ? WHERE id = ?', status, Date.now(), itemId);
}

export function clearItemStatuses(db: SQLiteDatabase, checklistId: string) {
  db.runSync(
    "UPDATE checklist_items SET status = 'todo', updated_at = ? WHERE checklist_id = ? AND status <> 'todo'",
    Date.now(),
    checklistId,
  );
}

function newId(db: SQLiteDatabase): string {
  const row = db.getFirstSync<{ id: string }>(NEW_ID);
  if (!row) throw new Error('SQLite returned no id');
  return row.id;
}

function insertRows(db: SQLiteDatabase, { name, icon, items }: NewChecklist) {
  const checklistId = newId(db);
  const now = Date.now();
  db.runSync(
    `INSERT INTO checklists (id, name, icon, position, created_at, updated_at)
     VALUES (?, ?, ?, (SELECT COALESCE(MAX(position) + 1, 0) FROM checklists), ?, ?)`,
    [checklistId, name, icon, now, now],
  );
  items.forEach((item, position) => insertItem(db, checklistId, position, item, now));
}

function insertItem(db: SQLiteDatabase, checklistId: string, position: number, item: NewChecklist['items'][number], now: number) {
  db.runSync(
    `INSERT INTO checklist_items (id, checklist_id, position, text, response, answer, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [newId(db), checklistId, position, item.text, item.response, item.answer, now, now],
  );
}
