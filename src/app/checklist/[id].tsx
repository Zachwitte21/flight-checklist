import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ChecklistRun } from '@/components/checklist-run';
import { StorageNotice } from '@/components/notice';
import { RoundButton } from '@/components/round-button';
import { Screen } from '@/components/screen';
import { useSky } from '@/hooks/use-sky';
import { useChecklists } from '@/storage/store';

export default function ChecklistScreen() {
  const { ink } = useSky();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const checklist = useChecklists().checklists.find((candidate) => candidate.id === id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (checklist) return <ChecklistRun checklist={checklist} onBack={back} />;

  return (
    <Screen
      header={
        <View style={styles.header}>
          <RoundButton icon="arrow-left" label="Back to lists" onPress={back} />
        </View>
      }
    >
      <StorageNotice />
      <Text style={[styles.missing, { color: ink }]}>This list was not found. Go back and pick it again.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row' },
  missing: { fontSize: 22, lineHeight: 30 },
});
