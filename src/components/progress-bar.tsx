import { Animated, StyleSheet, View } from 'react-native';

import { useGlide } from '@/hooks/use-glide';
import { useSky } from '@/hooks/use-sky';

type Props = { progress: number };

export function ProgressBar({ progress }: Props) {
  const { done, line } = useSky();
  const scaleX = useGlide(progress, { duration: 420 });

  return (
    <View style={[styles.track, { backgroundColor: line }]}>
      <Animated.View style={[styles.fill, { backgroundColor: done, transform: [{ scaleX }] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 5, borderRadius: 2.5, overflow: 'hidden' },
  fill: { height: 5, transformOrigin: 'left' },
});
