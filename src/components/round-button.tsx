import { StyleSheet } from 'react-native';

import { Icon } from '@/components/icon';
import { PressScale } from '@/components/press-scale';
import type { IconName } from '@/constants/icons';
import { useSky } from '@/hooks/use-sky';

type Props = { icon: IconName; label: string; onPress: () => void; quiet?: boolean; disabled?: boolean };

export function RoundButton({ icon, label, onPress, quiet = false, disabled = false }: Props) {
  const { ink, soft, surface, line } = useSky();

  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      to={0.92}
      style={[styles.button, !quiet && [styles.outline, { backgroundColor: surface, borderColor: line }], disabled && styles.disabled]}
    >
      <Icon name={icon} color={quiet ? soft : ink} size={quiet ? 22 : 26} />
    </PressScale>
  );
}

const styles = StyleSheet.create({
  button: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: 1 },
  disabled: { opacity: 0.5 },
});
