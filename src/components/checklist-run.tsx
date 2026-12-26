import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { LayoutChangeEvent, ScrollViewInstance } from 'react-native';

import { ItemRow } from '@/components/item-row';
import { NextItemGlow } from '@/components/next-item-glow';
import type { RowFrame } from '@/components/next-item-glow';
import { StorageNotice } from '@/components/notice';
import { PillButton } from '@/components/pill-button';
import { ProgressBar } from '@/components/progress-bar';
import { RoundButton } from '@/components/round-button';
import { Screen } from '@/components/screen';
import { VoiceBar } from '@/components/voice-bar';
import { VoiceProblem } from '@/components/voice-problem';
import { useHeadingCap } from '@/hooks/use-heading-cap';
import { useSky } from '@/hooks/use-sky';
import type { Checklist, ChecklistItem } from '@/storage/database';
import { setItemStatus, startOver } from '@/storage/store';
import { tapFeedback } from '@/utils/haptics';
import { checklistScript } from '@/voice/checklist-script';
import { refreshVoice, useVoice } from '@/voice/voice';

type Props = { checklist: Checklist; onBack: () => void; onEdit: () => void };

export function ChecklistRun({ checklist, onBack, onEdit }: Props) {
  useKeepAwake();
  const { ink, soft, surface, line } = useSky();
  const [frames, setFrames] = useState<Record<string, RowFrame>>({});
  const scroll = useRef<ScrollViewInstance>(null);

  const { items, name } = checklist;
  const titleCap = useHeadingCap(name, 32, 144);
  const checked = items.filter((item) => item.status === 'done').length;
  const complete = checked === items.length;
  const next = items.find((item) => item.status === 'todo');
  const resumeAt = useRef(checked > 0 ? next?.id : undefined);

  const voiceOn = useVoice().phase !== 'off';
  const nextId = next?.id;
  const nextFrame = next && frames[next.id];
  const nextTop = nextFrame && Math.max(0, nextFrame.y - nextFrame.height);

  // A check, uncheck or start over by hand moves voice to the item that is now next.
  useEffect(refreshVoice, [nextId]);

  useEffect(() => {
    if (voiceOn && nextTop !== undefined) scroll.current?.scrollTo({ y: nextTop, animated: true });
  }, [voiceOn, nextTop]);

  const place = (id: string, { nativeEvent }: LayoutChangeEvent) => {
    const { y, height } = nativeEvent.layout;
    setFrames((before) => ({ ...before, [id]: { y, height } }));
    if (resumeAt.current !== id) return;
    resumeAt.current = undefined;
    // One row above stays in view, so the pilot sees what was checked last.
    scroll.current?.scrollTo({ y: Math.max(0, y - height), animated: false });
  };

  const toggle = (item: ChecklistItem) => {
    const status = item.status === 'done' ? 'todo' : 'done';
    if (setItemStatus(item.id, status)) tapFeedback(status === 'done' && checked + 1 === items.length);
  };

  const restart = () => startOver(checklist.id);

  return (
    <Screen
      scrollRef={scroll}
      header={
        <>
          <View style={styles.header}>
            <RoundButton icon="arrow-left" label="Back to lists" onPress={onBack} />
            <View style={styles.words}>
              {/* The label is on a View because iOS keeps a Text's old label until its words change. */}
              <View
                accessible
                accessibilityRole="header"
                accessibilityLabel={complete ? `${name}, Complete` : name}
                accessibilityLiveRegion="polite"
              >
                <Text maxFontSizeMultiplier={titleCap} style={[styles.title, { color: ink }]}>{name}</Text>
              </View>
              {!complete && (
                <Text accessibilityLiveRegion="polite" style={[styles.count, { color: soft }]}>
                  {`${checked} of ${items.length}`}
                </Text>
              )}
            </View>
            <RoundButton icon="pencil" label="Edit list" onPress={onEdit} />
          </View>
          <ProgressBar progress={checked / items.length} />
        </>
      }
      footer={
        <>
          <VoiceProblem />
          {complete && !voiceOn ? (
            <PillButton icon="rotate-ccw" label="Start over" filled onPress={restart} />
          ) : (
            <View style={styles.controls}>
              <RoundButton icon="rotate-ccw" label="Start over" disabled={checked === 0} onPress={restart} />
              <View style={styles.voice}>
                <VoiceBar script={() => checklistScript(checklist.id)} />
              </View>
            </View>
          )}
        </>
      }
    >
      <StorageNotice />
      <View style={[styles.card, { backgroundColor: surface, borderColor: line }]}>
        <NextItemGlow frame={next && frames[next.id]} />
        {items.map((item) => (
          <ItemRow key={item.id} item={item} onToggle={() => toggle(item)} onLayout={(event) => place(item.id, event)} />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  words: { flex: 1 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  voice: { flex: 1 },
  title: { fontSize: 32, fontWeight: '700', letterSpacing: -0.7 },
  count: { fontSize: 18, fontWeight: '600', fontVariant: ['tabular-nums'] },
  card: { borderRadius: 34, borderWidth: 1, padding: 6 },
});
