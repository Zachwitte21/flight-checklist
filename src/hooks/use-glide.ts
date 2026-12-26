import { useEffect } from 'react';
import { Animated, Easing, useAnimatedValue } from 'react-native';
import type { EasingFunction } from 'react-native';

import { useReducedMotion } from '@/hooks/use-reduced-motion';

type Options = { from?: number; duration?: number; easing?: EasingFunction; native?: boolean };

const EASE_OUT = Easing.out(Easing.cubic);

// `native: false` is for height, which the native driver cannot animate.
// Starts at the target unless `from` says otherwise, so a screen that opens with saved progress shows it at once.
export function useGlide(target: number, { from = target, duration = 260, easing = EASE_OUT, native = true }: Options = {}) {
  const reduced = useReducedMotion();
  const value = useAnimatedValue(from);

  useEffect(() => {
    const animation = Animated.timing(value, {
      toValue: target,
      duration: reduced ? 0 : duration,
      easing,
      useNativeDriver: native,
    });
    animation.start();
    return () => animation.stop();
  }, [value, target, duration, easing, native, reduced]);

  return value;
}
