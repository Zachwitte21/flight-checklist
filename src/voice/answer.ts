export type Answer = 'check' | 'repeat' | 'back' | 'ignored';

// Room for a word or two around the answer, such as "gear down, check".
const EXTRA_WORDS = 3;
const MIN_CONFIDENCE = 0.3;

// The recognizer sometimes spells the spoken word "check" these ways.
const CHECK = ['check', 'checked', 'cheque', 'czech'];
const REPEAT = ['repeat', 'say again'];
const BACK = ['go back'];
const HOLD = /\b(?:not|no|never|wait|hold|stop|stand ?by|don't|didn't|isn't|can't|cannot|haven't|won't|uncheck)\b/;
const DIGITS: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
};

export function toWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => DIGITS[word] ?? word);
}

const plain = (text: string) => toWords(text).join(' ');
const holds = (text: string, phrase: string) => ` ${text} `.includes(` ${phrase} `);

// One item can take several answers, typed with commas between them. With none typed, the answer is "check".
export function answersFor(typed: string | null): string[] {
  const answers = (typed ?? '').split(',').map((answer) => answer.trim()).filter((answer) => plain(answer) !== '');
  return answers.length > 0 ? answers : ['check'];
}

const accepted = (answers: string[]) => answers.map(plain).flatMap((answer) => (answer === 'check' ? CHECK : [answer]));

export const phrasesFor = (answers: string[]) => [...new Set([...answers, ...REPEAT, ...BACK])];

export const isExactAnswer = (heard: string, answers: string[]) => accepted(answers).includes(plain(heard));

// True when reading this text aloud could be mistaken for the pilot's answer.
export const soundsLikeAnswer = (spoken: string, answers: string[]) =>
  [...accepted(answers), ...REPEAT, ...BACK].some((phrase) => holds(plain(spoken), phrase));

// Drops the app's own words from the front, but never the start of an answer.
export function withoutOwnWords(heard: string[], own: Set<string>, answers: string[]): string[] {
  let rest = heard;
  while (rest.length > 0 && own.has(rest[0])) {
    const text = `${rest.join(' ')} `;
    if (accepted(answers).some((answer) => text.startsWith(`${answer} `))) break;
    rest = rest.slice(1);
  }
  return rest;
}

// A missed answer costs a repeat, a false one marks an undone item, so anything unclear is ignored.
export function readAnswer(heard: string, confidence: number | null, answers: string[]): Answer {
  const text = plain(heard);
  if (confidence !== null && confidence < MIN_CONFIDENCE) return 'ignored';
  if (isExactAnswer(heard, answers)) return 'check';
  if (REPEAT.includes(text)) return 'repeat';
  if (BACK.includes(text)) return 'back';
  if (HOLD.test(text)) return 'ignored';

  const length = toWords(heard).length;
  const match = accepted(answers).some((answer) => holds(text, answer) && length <= toWords(answer).length + EXTRA_WORDS);
  return match ? 'check' : 'ignored';
}
