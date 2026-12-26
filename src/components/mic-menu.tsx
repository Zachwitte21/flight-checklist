import { useEffect, useState } from 'react';
import { Animated, Dimensions, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { useSky } from '@/hooks/use-sky';
import { MIC_IDS, MICS } from '@/voice/mic';
import type { Mic } from '@/voice/mic';

export type Anchor = { x: number; y: number; width: number; height: number };
type Props = { anchor: Anchor; shown: Animated.Value; mic: Mic; onPick: (mic: Mic) => void; onClose: () => void };

const EDGE = 12;
const GAP = 8;
const WIDTH = 360;
const BORDER = 1;

export function MicMenu({ anchor, shown, mic, onPick, onClose }: Props) {
  const { ink, line, menu, done } = useSky();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [height, setHeight] = useState(0);

  // The button moves when the screen turns, and the menu would be left behind.
  useEffect(() => {
    const turned = Dimensions.addEventListener('change', onClose);
    return () => turned.remove();
  }, [onClose]);

  const top = insets.top + EDGE;
  const left = insets.left + EDGE;
  const width = Math.min(WIDTH, window.width - left - insets.right - EDGE);
  const x = Math.max(left, Math.min(anchor.x, window.width - insets.right - EDGE - width));

  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'portrait-upside-down', 'landscape-left', 'landscape-right']}
      onRequestClose={onClose}
    >
      <Pressable accessibilityRole="button" accessibilityLabel="Close mic menu" onPress={onClose} style={StyleSheet.absoluteFill} />
      <View pointerEvents="box-none" style={[styles.place, { top, bottom: insets.bottom + EDGE, left: x, width }]}>
        {/* Gives way on a short screen, so the menu slides up to fit. */}
        <View pointerEvents="none" style={[styles.drop, { height: Math.max(0, anchor.y + anchor.height + GAP - top) }]} />
        <Animated.View
          style={[
            styles.menu,
            { backgroundColor: menu, borderColor: line },
            {
              opacity: shown.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
              height: shown.interpolate({ inputRange: [0, 1], outputRange: [0, height] }),
            },
          ]}
        >
          <ScrollView
            accessibilityRole="radiogroup"
            bounces={false}
            onContentSizeChange={(_, content) => setHeight(content + 2 * BORDER)}
            style={styles.window}
            contentContainerStyle={styles.rows}
          >
            {MIC_IDS.map((id) => (
              <Pressable
                key={id}
                accessibilityRole="radio"
                accessibilityState={{ checked: id === mic }}
                accessibilityLabel={MICS[id].label}
                onPress={() => onPick(id)}
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: line }]}
              >
                <Icon name={MICS[id].icon} color={ink} size={22} />
                <Text style={[styles.label, { color: ink }]}>{MICS[id].label}</Text>
                <View style={styles.mark}>{id === mic && <Icon name="check" color={done} size={22} />}</View>
              </Pressable>
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute' },
  drop: { flexShrink: 1 },
  menu: {
    maxHeight: '100%',
    borderRadius: 24,
    borderWidth: BORDER,
    boxShadow: '0 12px 32px rgba(0, 0, 0, 0.28)',
  },
  window: { borderRadius: 23 },
  rows: { padding: 6 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  label: { flex: 1, fontSize: 18, fontWeight: '600' },
  mark: { width: 22 },
});
