import { useRef, useState } from 'react';
import { Animated, Easing, useAnimatedValue, View } from 'react-native';
import type { ViewInstance } from 'react-native';

import { MicMenu } from '@/components/mic-menu';
import type { Anchor } from '@/components/mic-menu';
import { RoundButton } from '@/components/round-button';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { MICS } from '@/voice/mic';
import type { Mic } from '@/voice/mic';

type Props = { mic: Mic; onPick: (mic: Mic) => void };

const EASE = Easing.out(Easing.cubic);

export function MicPicker({ mic, onPick }: Props) {
  const button = useRef<ViewInstance>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const reduced = useReducedMotion();
  const shown = useAnimatedValue(0);
  const { icon, label } = MICS[mic];

  // Not on the native driver, which cannot animate the menu's height.
  const slide = (toValue: number, then?: () => void) =>
    Animated.timing(shown, { toValue, duration: reduced ? 0 : 240, easing: EASE, useNativeDriver: false }).start(then);

  const open = () =>
    button.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
      slide(1);
    });
  const close = () => slide(0, () => setAnchor(null));

  return (
    <View ref={button} collapsable={false}>
      <RoundButton icon={icon} label={`Mic: ${label}. Change`} onPress={open} />
      {anchor && (
        <MicMenu
          anchor={anchor}
          shown={shown}
          mic={mic}
          onClose={close}
          onPick={(picked) => {
            close();
            if (picked !== mic) onPick(picked);
          }}
        />
      )}
    </View>
  );
}
