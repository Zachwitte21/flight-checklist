import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { StorageNotice } from '@/components/notice';
import { RoundButton } from '@/components/round-button';
import { Screen } from '@/components/screen';
import { useHeadingCap } from '@/hooks/use-heading-cap';
import { useSky } from '@/hooks/use-sky';
import { saveMic, useChecklists } from '@/storage/store';
import { MIC_IDS, MICS } from '@/voice/mic';

export default function MicScreen() {
  const { ink, soft, surface, line, done, onDone } = useSky();
  const titleCap = useHeadingCap('Mic and sound', 32, 72);
  const router = useRouter();
  const { mic } = useChecklists();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen
      header={
        <View style={styles.header}>
          <RoundButton icon="x" label="Close" onPress={close} />
          <Text accessibilityRole="header" maxFontSizeMultiplier={titleCap} style={[styles.title, { color: ink }]}>
            Mic and sound
          </Text>
        </View>
      }
    >
      <StorageNotice />
      <View accessibilityRole="radiogroup" style={[styles.card, { backgroundColor: surface, borderColor: line }]}>
        {MIC_IDS.map((id, index) => (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ checked: id === mic }}
            accessibilityLabel={`${MICS[id].label}. ${MICS[id].detail}`}
            onPress={() => saveMic(id) && close()}
            style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: line }]}
          >
            <Icon name={MICS[id].icon} color={ink} size={28} />
            <View style={styles.words}>
              <Text style={[styles.label, { color: ink }]}>{MICS[id].label}</Text>
              <Text style={[styles.detail, { color: soft }]}>{MICS[id].detail}</Text>
            </View>
            <View style={[styles.mark, id === mic ? { backgroundColor: done } : { borderWidth: 2, borderColor: soft }]}>
              {id === mic && <Icon name="check" color={onDone} size={20} />}
            </View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  title: { flex: 1, fontSize: 32, fontWeight: '700', letterSpacing: -0.7 },
  card: { borderRadius: 34, borderWidth: 1, paddingHorizontal: 22 },
  row: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16 },
  words: { flex: 1, gap: 4 },
  label: { fontSize: 22, fontWeight: '600' },
  detail: { fontSize: 18, lineHeight: 25 },
  mark: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
