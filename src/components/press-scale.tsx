import type { ReactNode } from 'react';
import { useState } from 'react';
import { Animated, Pressable } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';

import { useGlide } from '@/hooks/use-glide';

type Props = Omit<PressableProps, 'children' | 'style'> & { children: ReactNode; style?: StyleProp<ViewStyle>; to?: number };

export function PressScale({ children, style, to = 0.97, ...pressable }: Props) {
  const [pressed, setPressed] = useState(false);
  const scale = useGlide(pressed ? to : 1, { duration: 140 });

  return (
    <Pressable {...pressable} onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
