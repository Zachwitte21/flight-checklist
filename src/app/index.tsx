import { ScrollView, StyleSheet, Text, useColorScheme } from 'react-native';

import { REFERENCE_NOTICE } from '@/constants/legal';

export default function HomeScreen() {
  const color = useColorScheme() === 'dark' ? '#fff' : '#000';

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <Text style={[styles.notice, { color }]}>{REFERENCE_NOTICE}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24 },
  notice: { fontSize: 18 },
});
