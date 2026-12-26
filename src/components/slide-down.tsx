import type { ReactNode } from 'react';
import { useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { useGlide } from '@/hooks/use-glide';

type Props = { open: boolean; children: ReactNode };

// The content is measured while closed, so it opens to its full height at any text size.
export function SlideDown({ open, children }: Props) {
  const [height, setHeight] = useState(0);
  const progress = useGlide(open ? 1 : 0, { native: false });

  return (
    <Animated.View
      aria-hidden={!open}
      pointerEvents={open ? 'auto' : 'none'}
      style={[
        styles.window,
        { opacity: progress, height: progress.interpolate({ inputRange: [0, 1], outputRange: [0, height] }) },
      ]}
    >
      <View style={styles.content} onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}>
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  window: { overflow: 'hidden' },
  content: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
