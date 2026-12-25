import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { useSky } from '@/hooks/use-sky';
import { useChecklists } from '@/storage/store';

const MESSAGES = {
  unreadable: 'Your saved lists could not be opened. They are still on this device and nothing was changed. Use your paper checklist.',
  unsaved: 'That change could not be saved, so it was not made. Try again, or use your paper checklist.',
} as const;

export function StorageNotice() {
  const { ink, surface, alert } = useSky();
  const { problem } = useChecklists();
  if (!problem) return null;

  return (
    <View accessibilityRole="alert" style={[styles.box, { backgroundColor: surface, borderColor: alert }]}>
      <Icon name="circle-alert" color={alert} />
      <Text style={[styles.text, { color: ink }]}>{MESSAGES[problem]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 24, borderWidth: 2 },
  text: { flex: 1, fontSize: 18, lineHeight: 25 },
});
