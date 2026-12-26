import type { ImageSourcePropType } from 'react-native';

export const ICONS = {
  'arrow-left': require('../../assets/icons/arrow-left.png'),
  check: require('../../assets/icons/check.png'),
  'chevron-down': require('../../assets/icons/chevron-down.png'),
  'circle-alert': require('../../assets/icons/circle-alert.png'),
  headphones: require('../../assets/icons/headphones.png'),
  'list-checks': require('../../assets/icons/list-checks.png'),
  mic: require('../../assets/icons/mic.png'),
  play: require('../../assets/icons/play.png'),
  plus: require('../../assets/icons/plus.png'),
  'rotate-ccw': require('../../assets/icons/rotate-ccw.png'),
  smartphone: require('../../assets/icons/smartphone.png'),
  x: require('../../assets/icons/x.png'),
} as const satisfies Record<string, ImageSourcePropType>;

export type IconName = keyof typeof ICONS;
