import type { SQLiteDatabase } from 'expo-sqlite';
import { useSyncExternalStore } from 'react';

import {
  clearItemStatuses,
  insertChecklist,
  openChecklistDatabase,
  readChecklists,
  writeItemStatus,
} from '@/storage/database';
import type { Checklist, ItemStatus } from '@/storage/database';

type State = { checklists: Checklist[]; problem: 'unreadable' | 'unsaved' | null };

let db: SQLiteDatabase | undefined;
let state: State | undefined;
const listeners = new Set<() => void>();

function getState(): State {
  if (!state) {
    try {
      db = openChecklistDatabase();
      state = { checklists: readChecklists(db), problem: null };
    } catch (error) {
      console.error(error);
      db = undefined;
      state = { checklists: [], problem: 'unreadable' };
    }
  }
  return state;
}

// The screen shows what was read back from disk, so nothing looks checked before it is saved.
function save(write: (db: SQLiteDatabase) => void): boolean {
  const before = getState();
  if (!db) return false;
  try {
    write(db);
    state = { checklists: readChecklists(db), problem: null };
  } catch (error) {
    console.error(error);
    state = { ...before, problem: 'unsaved' };
  }
  listeners.forEach((listener) => listener());
  return state.problem === null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useChecklists = (): State => useSyncExternalStore(subscribe, getState);

export const setItemStatus = (itemId: string, status: ItemStatus) =>
  save((open) => writeItemStatus(open, itemId, status));

export const startOver = (checklistId: string) => save((open) => clearItemStatuses(open, checklistId));

export const createChecklist = (name: string, items: string[]) =>
  save((open) =>
    insertChecklist(open, {
      name,
      icon: 'list-checks',
      sample: false,
      bundledId: null,
      items: items.map((text) => ({ text, response: null, bundledId: null })),
    }),
  );
