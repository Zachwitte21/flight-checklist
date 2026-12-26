import type { SQLiteDatabase } from 'expo-sqlite';
import { useSyncExternalStore } from 'react';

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
import type { Checklist, ItemEdit, ItemStatus } from '@/storage/database';
import { DEFAULT_MIC, isMic } from '@/voice/mic';
import type { Mic } from '@/voice/mic';

type State = { checklists: Checklist[]; mic: Mic; problem: 'unreadable' | 'unsaved' | null };

const MIC = 'mic';

function read(open: SQLiteDatabase): State {
  const mic = readSetting(open, MIC);
  return { checklists: readChecklists(open), mic: isMic(mic) ? mic : DEFAULT_MIC, problem: null };
}

let db: SQLiteDatabase | undefined;
let state: State | undefined;
const listeners = new Set<() => void>();

function getState(): State {
  if (!state) {
    try {
      db = openChecklistDatabase();
      state = read(db);
    } catch (error) {
      console.error(error);
      db = undefined;
      state = { checklists: [], mic: DEFAULT_MIC, problem: 'unreadable' };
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
    state = read(db);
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

export const useChecklist = (id: string) => useChecklists().checklists.find((checklist) => checklist.id === id);

export const findChecklist = (id: string) => getState().checklists.find((checklist) => checklist.id === id);

export const saveMic = (mic: Mic) => save((open) => writeSetting(open, MIC, mic));

export const setItemStatus = (itemId: string, status: ItemStatus) =>
  save((open) => writeItemStatus(open, itemId, status));

export const startOver = (checklistId: string) => save((open) => clearItemStatuses(open, checklistId));

export const createChecklist = (name: string, items: { text: string; answer: string | null }[]) =>
  save((open) =>
    insertChecklist(open, {
      name,
      icon: 'list-checks',
      items: items.map(({ text, answer }) => ({ text, answer, response: null })),
    }),
  );

export const updateChecklist = (checklistId: string, name: string, items: ItemEdit[]) =>
  save((open) => rewriteChecklist(open, checklistId, name, items));
