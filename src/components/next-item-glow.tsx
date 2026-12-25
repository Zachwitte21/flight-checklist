import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, useAnimatedValue } from 'react-native';

import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useSky } from '@/hooks/use-sky';

export type RowFrame = { y: number; height: number };

type Props = { frame: RowFrame | undefined };

// Slides behind the rows to the next unchecked item. The rows themselves never move.
export function NextItemGlow({ frame }: Props) {
  const { lift, line } = useSky();
  const reduced = useReducedMotion();
  const top = useAnimatedValue(0);
  const height = useAnimatedValue(0);
  const opacity = useAnimatedValue(0);
  const placed = useRef(false);
  const y = frame?.y;
  const rowHeight = frame?.height;

  useEffect(() => {
    const glide = (value: Animated.Value, toValue: number, duration: number) =>
      Animated.timing(value, {
        toValue,
        duration: reduced || !placed.current ? 0 : duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      });
    const animation = Animated.parallel(
      y === undefined || rowHeight === undefined
        ? [glide(opacity, 0, 180)]
        : [glide(top, y, 280), glide(height, rowHeight, 280), glide(opacity, 1, 180)],
    );
    animation.start();
    if (y !== undefined) placed.current = true;
    return () => animation.stop();
  }, [y, rowHeight, reduced, top, height, opacity]);

  return <Animated.View style={[styles.glow, { backgroundColor: lift, borderColor: line, top, height, opacity }]} />;
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', left: 6, right: 6, borderRadius: 28, borderWidth: 1 },
});
