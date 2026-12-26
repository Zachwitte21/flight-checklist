import type { ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { useGlide } from '@/hooks/use-glide';

type Props = { progress: number; color: string; track: string; children: ReactNode };

const SIZE = 48;
const STROKE = 3;

// Each half is a half circle turned behind a window, which draws an arc without an SVG package.
export function ProgressRing({ progress, color, track, children }: Props) {
  const value = useGlide(progress, { duration: 420 });
  const right = value.interpolate({ inputRange: [0, 0.5], outputRange: ['-135deg', '45deg'], extrapolate: 'clamp' });
  const left = value.interpolate({ inputRange: [0.5, 1], outputRange: ['45deg', '225deg'], extrapolate: 'clamp' });
  const arc = { borderTopColor: color, borderRightColor: color };

  return (
    <View style={styles.ring}>
      {progress > 0 && (
        <>
          <View testID="ring" style={[styles.circle, { borderColor: track }]} />
          <View style={[styles.half, styles.rightHalf]}>
            <Animated.View style={[styles.circle, styles.rightArc, arc, { transform: [{ rotate: right }] }]} />
          </View>
          <View style={[styles.half, styles.leftHalf]}>
            <Animated.View style={[styles.circle, arc, { transform: [{ rotate: left }] }]} />
          </View>
        </>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  circle: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: STROKE,
    borderColor: 'transparent',
  },
  half: { position: 'absolute', top: 0, width: SIZE / 2, height: SIZE, overflow: 'hidden' },
  rightHalf: { left: SIZE / 2 },
  leftHalf: { left: 0 },
  rightArc: { left: -SIZE / 2 },
});
