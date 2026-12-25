import type { ImageSourcePropType } from 'react-native';

export const ICONS = {
  'arrow-left': require('../../assets/icons/arrow-left.png'),
  check: require('../../assets/icons/check.png'),
  'circle-alert': require('../../assets/icons/circle-alert.png'),
  'clipboard-check': require('../../assets/icons/clipboard-check.png'),
  'list-checks': require('../../assets/icons/list-checks.png'),
  'plane-landing': require('../../assets/icons/plane-landing.png'),
  'plane-takeoff': require('../../assets/icons/plane-takeoff.png'),
  play: require('../../assets/icons/play.png'),
  plus: require('../../assets/icons/plus.png'),
  'rotate-ccw': require('../../assets/icons/rotate-ccw.png'),
  siren: require('../../assets/icons/siren.png'),
  x: require('../../assets/icons/x.png'),
} as const satisfies Record<string, ImageSourcePropType>;

export type IconName = keyof typeof ICONS;
