import { openDatabaseSync } from 'expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

import type { IconName } from '@/constants/icons';
import { BUNDLED } from '@/data/bundled';

export type ItemStatus = 'todo' | 'done';
export type ChecklistItem = { id: string; text: string; response: string | null; status: ItemStatus };
export type Checklist = { id: string; name: string; icon: IconName; sample: boolean; items: ChecklistItem[] };

type NewChecklist = {
  name: string;
  icon: IconName;
  sample: boolean;
  bundledId: string | null;
  items: { text: string; response: string | null; bundledId: string | null }[];
};
type ChecklistRow = { id: string; name: string; icon: IconName; is_sample: number };
type ItemRow = ChecklistItem & { checklist_id: string };

const SCHEMA_VERSION = 1;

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
  if (version === 0) {
    db.withTransactionSync(() => {
      db.execSync(SCHEMA);
      for (const { icon, checklist } of BUNDLED) {
        insertRows(db, {
          bundledId: checklist.id,
          name: checklist.title,
          icon,
          sample: checklist.sample === true,
          items: checklist.sections.flatMap((section) =>
            section.items.map(({ id, challenge, response }) => ({ bundledId: id, text: challenge, response })),
          ),
        });
      }
      db.execSync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
    });
  }
  return db;
}

export function readChecklists(db: SQLiteDatabase): Checklist[] {
  const items = db.getAllSync<ItemRow>(
    'SELECT checklist_id, id, text, response, status FROM checklist_items ORDER BY checklist_id, position',
  );
  return db
    .getAllSync<ChecklistRow>('SELECT id, name, icon, is_sample FROM checklists ORDER BY position')
    .map(({ id, name, icon, is_sample }) => ({
      id,
      name,
      icon,
      sample: is_sample === 1,
      items: items
        .filter((item) => item.checklist_id === id)
        .map((item) => ({ id: item.id, text: item.text, response: item.response, status: item.status })),
    }));
}

export function insertChecklist(db: SQLiteDatabase, checklist: NewChecklist) {
  db.withTransactionSync(() => insertRows(db, checklist));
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

function insertRows(db: SQLiteDatabase, { name, icon, sample, bundledId, items }: NewChecklist) {
  const checklistId = newId(db);
  const now = Date.now();
  db.runSync(
    `INSERT INTO checklists (id, bundled_id, name, icon, is_sample, position, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, (SELECT COALESCE(MAX(position) + 1, 0) FROM checklists), ?, ?)`,
    [checklistId, bundledId, name, icon, sample ? 1 : 0, now, now],
  );
  items.forEach((item, position) =>
    db.runSync(
      `INSERT INTO checklist_items (id, checklist_id, bundled_id, position, text, response, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId(db), checklistId, item.bundledId, position, item.text, item.response, now, now],
    ),
  );
}
