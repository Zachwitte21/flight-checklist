import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { useSky } from '@/hooks/use-sky';

type Props = { children: ReactNode };

export function SkyBackdrop({ children }: Props) {
  const { image, ground, opacity } = useSky();

  return (
    <View style={[styles.screen, { backgroundColor: ground }]}>
      <Image
        testID="sky"
        source={image}
        resizeMode="cover"
        style={[styles.picture, { opacity }]}
        accessible={false}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // A bundled image's own size wins unless width and height are set.
  picture: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
});
