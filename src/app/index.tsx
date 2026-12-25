import { ScrollView, StyleSheet, Text } from 'react-native';

import { REFERENCE_NOTICE } from '@/constants/legal';
import { useSky } from '@/hooks/use-sky';

export default function HomeScreen() {
  const { ink } = useSky();

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <Text style={[styles.notice, { color: ink }]}>{REFERENCE_NOTICE}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24 },
  notice: { fontSize: 18 },
});
