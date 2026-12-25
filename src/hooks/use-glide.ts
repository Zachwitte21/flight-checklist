import { useEffect } from 'react';
import { Animated, Easing, useAnimatedValue } from 'react-native';
import type { EasingFunction } from 'react-native';

import { useReducedMotion } from '@/hooks/use-reduced-motion';

type Options = { from?: number; duration?: number; easing?: EasingFunction };

const EASE_OUT = Easing.out(Easing.cubic);

// Starts at the target unless `from` says otherwise, so a screen that opens with saved progress shows it at once.
export function useGlide(target: number, { from = target, duration = 260, easing = EASE_OUT }: Options = {}) {
  const reduced = useReducedMotion();
  const value = useAnimatedValue(from);

  useEffect(() => {
    const animation = Animated.timing(value, {
      toValue: target,
      duration: reduced ? 0 : duration,
      easing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [value, target, duration, easing, reduced]);

  return value;
}
