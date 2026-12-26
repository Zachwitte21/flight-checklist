import { useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, useAnimatedValue, View } from 'react-native';
import type { ViewInstance } from 'react-native';

import { Icon } from '@/components/icon';
import { MicMenu } from '@/components/mic-menu';
import type { Anchor } from '@/components/mic-menu';
import { PressScale } from '@/components/press-scale';
import { VOICE_TEXT_CAP } from '@/constants/layout';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useSky } from '@/hooks/use-sky';
import { MICS } from '@/voice/mic';
import type { Mic } from '@/voice/mic';

type Props = { mic: Mic; onPick: (mic: Mic) => void };

const EASE = Easing.out(Easing.cubic);

export function MicPicker({ mic, onPick }: Props) {
  const { ink, soft, surface, line } = useSky();
  const button = useRef<ViewInstance>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const reduced = useReducedMotion();
  const shown = useAnimatedValue(0);
  const { label, short } = MICS[mic];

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
    <View ref={button} collapsable={false} style={styles.place}>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={`Mic: ${label}. Change`}
        accessibilityState={{ expanded: anchor !== null }}
        onPress={open}
        style={[styles.button, { backgroundColor: surface, borderColor: line }]}
      >
        <Text maxFontSizeMultiplier={VOICE_TEXT_CAP} style={[styles.label, { color: ink }]}>{short}</Text>
        <Animated.View style={{ transform: [{ rotate: shown.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
          <Icon name="chevron-down" color={soft} size={20} />
        </Animated.View>
      </PressScale>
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

const styles = StyleSheet.create({
  place: { maxWidth: '100%' },
  button: {
    minHeight: 56,
    borderRadius: 28,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  label: { flexShrink: 1, fontSize: 18, fontWeight: '600' },
});
