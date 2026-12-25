import type { ReactNode, Ref } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLUMN_WIDTH } from '@/constants/layout';

type Props = { header: ReactNode; children: ReactNode; scrollRef?: Ref<ScrollViewInstance> };

export function Screen({ header, children, scrollRef }: Props) {
  const insets = useSafeAreaInsets();
  const sides = { paddingLeft: Math.max(20, insets.left), paddingRight: Math.max(20, insets.right) };

  return (
    <View style={styles.screen}>
      <View style={[sides, { paddingTop: insets.top + 12 }]}>
        <View style={[styles.column, styles.header]}>{header}</View>
      </View>
      <ScrollView
        ref={scrollRef}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[sides, { paddingTop: 8, paddingBottom: insets.bottom + 32 }]}
      >
        <View style={[styles.column, styles.content]}>{children}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  column: { width: '100%', maxWidth: COLUMN_WIDTH, alignSelf: 'center' },
  header: { paddingBottom: 12, gap: 14 },
  content: { gap: 14 },
});
