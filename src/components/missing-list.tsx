import { StyleSheet, Text, View } from 'react-native';

import { StorageNotice } from '@/components/notice';
import { RoundButton } from '@/components/round-button';
import { Screen } from '@/components/screen';
import { useBack } from '@/hooks/use-back';
import { useSky } from '@/hooks/use-sky';

export function MissingList() {
  const { ink } = useSky();
  const back = useBack();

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
