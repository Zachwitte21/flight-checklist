export type Answer = 'check' | 'repeat' | 'back' | 'ignored';

// Room for a word or two around the answer, such as "gear down, check".
const EXTRA_WORDS = 3;
const MIN_CONFIDENCE = 0.3;

// The recognizer sometimes spells the spoken word "check" these ways.
const SPELLINGS: Record<string, string[]> = {
  check: ['check', 'checked', 'cheque', 'czech'],
  complete: ['complete', 'completed'],
};
const DEFAULT_ANSWERS = ['check', 'complete'];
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

// One item can take several answers, typed with commas between them. With none typed, "check" and "complete" both work.
export function answersFor(typed: string | null): string[] {
  const answers = (typed ?? '').split(',').map((answer) => answer.trim()).filter((answer) => plain(answer) !== '');
  return answers.length > 0 ? answers : DEFAULT_ANSWERS;
}

const accepted = (answers: string[]) => answers.map(plain).flatMap((answer) => SPELLINGS[answer] ?? [answer]);

export const phrasesFor = (answers: string[]) => [...new Set([...answers, ...REPEAT, ...BACK])];

export const isExactAnswer = (heard: string, answers: string[]) => accepted(answers).includes(plain(heard));

// How many letters differ between two words.
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    row = next;
  }
  return row[b.length];
}

// True when the mic could take this text, read aloud, for the pilot's answer. Close words count, since it can mishear.
export function soundsLikeAnswer(spoken: string, answers: string[]): boolean {
  const words = toWords(spoken);
  return [...accepted(answers), ...REPEAT, ...BACK].some((phrase) => {
    const size = phrase.split(' ').length;
    const near = Math.floor(phrase.length * 0.4);
    return words.some((_, i) => i + size <= words.length && distance(words.slice(i, i + size).join(' '), phrase) <= near);
  });
}

// "Not" in an item is still a reason to doubt what follows it, so it never counts as the app's own word.
export const ownWordsOf = (spoken: string) => new Set(toWords(spoken).filter((word) => !HOLD.test(word)));

// The answer that ends what was heard, if all before it is the app's own reading. Null when anything is unclear.
export function interruption(heard: string[], own: Set<string>, answers: string[]): string | null {
  for (const phrase of [...accepted(answers), ...REPEAT, ...BACK]) {
    const said = phrase.split(' ');
    const before = heard.slice(0, -said.length);
    if (heard.slice(-said.length).join(' ') === phrase && before.every((word) => own.has(word) || said.includes(word))) return phrase;
  }
  return null;
}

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
