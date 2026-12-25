import { useColorScheme } from 'react-native';

import { SKY } from '@/constants/sky';

export function useSky() {
  return SKY[useColorScheme() === 'dark' ? 'dark' : 'light'];
}
