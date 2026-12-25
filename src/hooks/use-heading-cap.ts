import { useWindowDimensions } from 'react-native';

import { COLUMN_WIDTH } from '@/constants/layout';

const GUTTERS = 40;
const LETTER_WIDTH = 0.62;

// How far a heading may grow with the system text size before its longest word breaks. `beside` is the room its neighbors take.
export function useHeadingCap(text: string, fontSize: number, beside: number) {
  const { width } = useWindowDimensions();
  const longest = Math.max(1, ...text.split(/[\s-]+/).map((word) => word.length));
  const room = Math.min(width - GUTTERS, COLUMN_WIDTH) - beside;
  return Math.max(1, room / (longest * fontSize * LETTER_WIDTH));
}
