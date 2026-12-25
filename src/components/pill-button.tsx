import { StyleSheet, Text } from 'react-native';

import { Icon } from '@/components/icon';
import { PressScale } from '@/components/press-scale';
import type { IconName } from '@/constants/icons';
import { useSky } from '@/hooks/use-sky';

type Props = { label: string; onPress: () => void; icon?: IconName; filled?: boolean; disabled?: boolean };

export function PillButton({ label, onPress, icon, filled = false, disabled = false }: Props) {
  const { ink, surface, line, done, onDone } = useSky();
  const color = filled && !disabled ? onDone : ink;

  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        filled && !disabled
          ? { backgroundColor: done, borderColor: done }
          : { backgroundColor: surface, borderColor: line },
        disabled && styles.disabled,
      ]}
    >
      {icon && <Icon name={icon} color={color} size={22} />}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: 28,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  disabled: { opacity: 0.5 },
  label: { flexShrink: 1, fontSize: 18, fontWeight: '600' },
});
