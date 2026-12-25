import { Image } from 'react-native';

import { ICONS } from '@/constants/icons';
import type { IconName } from '@/constants/icons';

type Props = { name: IconName; color: string; size?: number };

export function Icon({ name, color, size = 28 }: Props) {
  return (
    <Image source={ICONS[name]} accessible={false} fadeDuration={0} style={{ width: size, height: size, tintColor: color }} />
  );
}
