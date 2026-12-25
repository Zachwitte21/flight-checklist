export type Answer = 'check' | 'repeat' | 'back' | 'ignored';

const MAX_WORDS = 4;
const MIN_CONFIDENCE = 0.3;

// The recognizer sometimes spells the spoken word "check" these ways.
const CHECK = new Set(['check', 'checked', 'cheque', 'czech']);
const HOLD = /\b(?:not|no|never|wait|hold|stop|stand ?by|don't|didn't|isn't|can't|cannot|haven't|won't|uncheck)\b/;

// A missed check costs a repeat, a false one marks an undone item, so anything unclear is ignored.
export function readAnswer(heard: string, confidence: number | null): Answer {
  const text = heard
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[^a-z' ]+/g, ' ')
    .replace(/ +/g, ' ')
    .trim();
  const words = text.split(' ');

  if (words.length > MAX_WORDS || HOLD.test(text)) return 'ignored';
  if (confidence !== null && confidence < MIN_CONFIDENCE) return 'ignored';
  if (text === 'repeat' || text === 'say again') return 'repeat';
  if (text === 'go back') return 'back';
  return words.some((word) => CHECK.has(word)) ? 'check' : 'ignored';
}
