import { useRef, useState } from 'react';
import { Animated, Easing, useAnimatedValue, View } from 'react-native';
import type { ViewInstance } from 'react-native';

import { MicMenu } from '@/components/mic-menu';
import type { Anchor } from '@/components/mic-menu';
import { RoundButton } from '@/components/round-button';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useHeadset } from '@/voice/headset';
import { MICS } from '@/voice/mic';
import type { Mic } from '@/voice/mic';

type Props = { mic: Mic; onPick: (mic: Mic) => void };

const EASE = Easing.out(Easing.cubic);

// With nothing else connected, every choice is the device's own mic and speaker.
export function MicPicker(props: Props) {
  return useHeadset() ? <Picker {...props} /> : null;
}

function Picker({ mic, onPick }: Props) {
  const button = useRef<ViewInstance>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const reduced = useReducedMotion();
  const shown = useAnimatedValue(0);
  const { icon, label } = MICS[mic];

  const slide = (toValue: number, then?: () => void) =>
    Animated.timing(shown, { toValue, duration: reduced ? 0 : 240, easing: EASE, useNativeDriver: true }).start(then);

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
