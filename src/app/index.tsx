import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ListRow } from '@/components/list-row';
import { StorageNotice } from '@/components/notice';
import { RoundButton } from '@/components/round-button';
import { Screen } from '@/components/screen';
import { REFERENCE_NOTICE } from '@/constants/legal';
import { useHeadingCap } from '@/hooks/use-heading-cap';
import { useSky } from '@/hooks/use-sky';
import { useChecklists } from '@/storage/store';

export default function ListsScreen() {
  const { ink } = useSky();
  const titleCap = useHeadingCap('Lists', 40, 72);
  const router = useRouter();
  const { checklists, problem } = useChecklists();

  return (
    <Screen
      header={
        <View style={styles.header}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={titleCap} style={[styles.title, { color: ink }]}>
            Lists
          </Text>
          <RoundButton icon="plus" label="New list" onPress={() => router.push('/new')} />
        </View>
      }
    >
      <StorageNotice />
      {checklists.length === 0 && problem !== 'unreadable' && (
        <Text style={[styles.empty, { color: ink }]}>No lists yet. Tap + to make your first one.</Text>
      )}
      {checklists.map((checklist, index) => (
        <ListRow
          key={checklist.id}
          checklist={checklist}
          index={index}
          onPress={() => router.push({ pathname: '/checklist/[id]', params: { id: checklist.id } })}
        />
      ))}
      <Text style={[styles.notice, { color: ink }]}>{REFERENCE_NOTICE}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  title: { flexShrink: 1, fontSize: 40, fontWeight: '700', letterSpacing: -1 },
  empty: { fontSize: 22, lineHeight: 30, paddingHorizontal: 26, paddingVertical: 24 },
  notice: { fontSize: 18, lineHeight: 25, paddingHorizontal: 26, paddingTop: 10 },
});
