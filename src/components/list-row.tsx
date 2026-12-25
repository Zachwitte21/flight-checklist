import { Animated, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/icon';
import { PressScale } from '@/components/press-scale';
import { ProgressRing } from '@/components/progress-ring';
import { useGlide } from '@/hooks/use-glide';
import { useHeadingCap } from '@/hooks/use-heading-cap';
import { useSky } from '@/hooks/use-sky';
import type { Checklist } from '@/storage/database';

type Props = { checklist: Checklist; index: number; onPress: () => void };

export function ListRow({ checklist, index, onPress }: Props) {
  const { ink, soft, surface, line, done, alert } = useSky();
  const { width, fontScale } = useWindowDimensions();
  // Large text needs the room more than the picture does.
  const roomy = width / fontScale >= 320;
  const enter = useGlide(1, { from: 0, duration: 260 + Math.min(index, 5) * 60 });

  const { name, icon, sample, items } = checklist;
  const nameCap = useHeadingCap(name, 24, roomy ? 146 : 102);
  const checked = items.filter((item) => item.status === 'done').length;
  const complete = checked === items.length;
  const progress = complete ? 'Complete' : checked > 0 ? `${checked} of ${items.length}` : null;
  const detail = [sample ? 'Sample' : null, progress].filter(Boolean).join(' · ');

  return (
    <Animated.View
      style={{
        opacity: enter,
        transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
      }}
    >
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={[name, detail].filter(Boolean).join(', ')}
        onPress={onPress}
        style={[styles.row, { backgroundColor: surface, borderColor: line }]}
      >
        {roomy && <Icon name={icon} color={icon === 'siren' ? alert : ink} size={30} />}
        <View style={styles.words}>
          <Text maxFontSizeMultiplier={nameCap} style={[styles.name, { color: ink }]}>{name}</Text>
          {detail !== '' && <Text style={[styles.detail, { color: soft }]}>{detail}</Text>}
        </View>
        <ProgressRing progress={checked / items.length} color={done} track={line}>
          <View style={!complete && styles.play}>
            <Icon name={complete ? 'check' : 'play'} color={complete ? done : ink} size={complete ? 24 : 20} />
          </View>
        </ProgressRing>
      </PressScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 84,
    borderRadius: 42,
    borderWidth: 1,
    paddingLeft: 22,
    paddingRight: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  words: { flex: 1 },
  name: { fontSize: 24, fontWeight: '600', letterSpacing: -0.3 },
  detail: { fontSize: 18 },
  // A triangle's visual center sits left of its box center.
  play: { marginLeft: 3 },
});
