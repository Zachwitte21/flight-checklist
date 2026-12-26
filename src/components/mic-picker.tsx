import { useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import type { ViewInstance } from 'react-native';

import { Icon } from '@/components/icon';
import { MicMenu } from '@/components/mic-menu';
import type { Anchor } from '@/components/mic-menu';
import { PressScale } from '@/components/press-scale';
import { VOICE_TEXT_CAP } from '@/constants/layout';
import { useGlide } from '@/hooks/use-glide';
import { useSky } from '@/hooks/use-sky';
import { MICS } from '@/voice/mic';
import type { Mic } from '@/voice/mic';

type Props = { mic: Mic; onPick: (mic: Mic) => void };

export function MicPicker({ mic, onPick }: Props) {
  const { ink, soft, surface, line } = useSky();
  const button = useRef<ViewInstance>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const turn = useGlide(anchor ? 1 : 0, { duration: 180 });
  const { icon, label } = MICS[mic];

  const open = () => button.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
  const close = () => setAnchor(null);

  return (
    <View ref={button} collapsable={false} style={styles.place}>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={`Mic: ${label}. Change`}
        accessibilityState={{ expanded: anchor !== null }}
        onPress={open}
        style={[styles.button, { backgroundColor: surface, borderColor: line }]}
      >
        <Icon name={icon} color={ink} size={22} />
        <Text maxFontSizeMultiplier={VOICE_TEXT_CAP} style={[styles.label, { color: ink }]}>{label}</Text>
        <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
          <Icon name="chevron-down" color={soft} size={20} />
        </Animated.View>
      </PressScale>
      {anchor && (
        <MicMenu
          anchor={anchor}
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
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  label: { flexShrink: 1, fontSize: 18, fontWeight: '600' },
});
