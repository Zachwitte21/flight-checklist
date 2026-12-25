import { useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { Icon } from '@/components/icon';
import { useGlide } from '@/hooks/use-glide';
import { useSky } from '@/hooks/use-sky';
import type { ChecklistItem } from '@/storage/database';

type Props = {
  item: ChecklistItem;
  onToggle: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
};

const DOUBLE_TAP_MS = 500;
const POP = { duration: 280, easing: Easing.out(Easing.back(1.7)) };

export function ItemRow({ item, onToggle, onLayout }: Props) {
  const { ink, soft, done, onDone } = useSky();
  const lastTap = useRef(0);
  const checked = item.status === 'done';
  const mark = useGlide(checked ? 1 : 0, POP);

  // A bounced finger must not check an item and uncheck it again.
  const press = () => {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) return;
    lastTap.current = now;
    onToggle();
  };

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={[item.text, item.response].filter(Boolean).join(', ')}
      onPress={press}
      onLayout={onLayout}
      style={styles.row}
    >
      <View style={styles.mark}>
        <Animated.View
          style={[
            styles.layer,
            {
              opacity: mark.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }),
              transform: [
                { rotate: mark.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }) },
                { scale: mark.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] }) },
              ],
            },
          ]}
        >
          <Icon name="x" color={soft} size={26} />
        </Animated.View>
        <Animated.View
          style={[
            styles.layer,
            styles.disc,
            {
              backgroundColor: done,
              opacity: mark.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
              transform: [{ scale: mark.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }],
            },
          ]}
        >
          <Icon name="check" color={onDone} size={22} />
        </Animated.View>
      </View>
      <View style={styles.words}>
        <Text style={[styles.text, { color: ink }]}>{item.text}</Text>
        {item.response && <Text style={[styles.response, { color: soft }]}>{item.response}</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18, paddingVertical: 14 },
  mark: { width: 36, height: 36 },
  layer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  disc: { borderRadius: 18 },
  words: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 16 },
  text: { fontSize: 22, fontWeight: '500', letterSpacing: -0.2 },
  response: { fontSize: 18, fontWeight: '500' },
});
