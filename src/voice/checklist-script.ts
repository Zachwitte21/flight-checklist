import { findChecklist, setItemStatus } from '@/storage/store';
import { tapFeedback } from '@/utils/haptics';
import { answersFor } from '@/voice/answer';
import type { Script } from '@/voice/voice';

export function checklistScript(id: string): Script {
  const items = () => findChecklist(id)?.items ?? [];
  return {
    current: () => {
      const next = items().find(({ status }) => status === 'todo');
      if (!next) return null;
      return {
        id: next.id,
        speak: [next.text, next.response].filter(Boolean).join(', '),
        answers: answersFor(next.answer),
      };
    },
    answered: (answer, prompt) => {
      if (answer === 'check') {
        if (!setItemStatus(prompt.id, 'done')) return false;
        tapFeedback(items().every(({ status }) => status === 'done'));
      }
      if (answer === 'back') {
        const before = items()[items().findIndex((item) => item.id === prompt.id) - 1];
        return before ? setItemStatus(before.id, 'todo') : true;
      }
      return true;
    },
    farewell: `${findChecklist(id)?.name ?? 'Checklist'} complete`,
  };
}
