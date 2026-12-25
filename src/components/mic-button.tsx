import { StyleSheet, Text } from 'react-native';

import { Icon } from '@/components/icon';
import { PressScale } from '@/components/press-scale';
import { VOICE_TEXT_CAP } from '@/constants/layout';
import { useSky } from '@/hooks/use-sky';
import { MICS } from '@/voice/mic';
import type { Mic } from '@/voice/mic';

type Props = { mic: Mic; onPress: () => void };

export function MicButton({ mic, onPress }: Props) {
  const { ink, soft, surface, line } = useSky();
  const { icon, label } = MICS[mic];

  return (
    <PressScale accessibilityRole="button" accessibilityLabel={`Mic: ${label}. Change`} onPress={onPress} style={[styles.button, { backgroundColor: surface, borderColor: line }]}>
      <Icon name={icon} color={ink} size={22} />
      <Text maxFontSizeMultiplier={VOICE_TEXT_CAP} style={[styles.label, { color: ink }]}>{label}</Text>
      <Icon name="chevron-down" color={soft} size={20} />
    </PressScale>
  );
}

const styles = StyleSheet.create({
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
