import { usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import type { TextInputInstance, TextInputSubmitEditingEvent } from 'react-native';

import { StorageNotice } from '@/components/notice';
import { PillButton } from '@/components/pill-button';
import { RoundButton } from '@/components/round-button';
import { Screen } from '@/components/screen';
import { SlideDown } from '@/components/slide-down';
import { useBack } from '@/hooks/use-back';
import { useHeadingCap } from '@/hooks/use-heading-cap';
import { useSky } from '@/hooks/use-sky';
import type { Checklist, ItemEdit } from '@/storage/database';

type Props = { title: string; checklist?: Checklist; onSave: (name: string, items: ItemEdit[]) => boolean };
type Draft = { key: number; id: string | null; text: string; answer: string };

const blank = (key: number): Draft => ({ key, id: null, text: '', answer: '' });
const newKey = (drafts: Draft[]) => Math.max(...drafts.map(({ key }) => key)) + 1;

const toItems = (drafts: Draft[]): ItemEdit[] =>
  drafts
    .map(({ id, text, answer }) => ({ id, text: text.trim(), answer: answer.trim() || null }))
    .filter(({ text }) => text !== '');

// An empty row always waits at the end, so there is no "add item" button to reach for.
const toDrafts = (items: ItemEdit[]): Draft[] => [
  ...items.map(({ id, text, answer }, key) => ({ key, id, text, answer: answer ?? '' })),
  blank(items.length),
];

export function ListForm({ title, checklist, onSave }: Props) {
  const { ink, soft, surface, line } = useSky();
  const { fontScale } = useWindowDimensions();
  // The close button, the gaps, and a Save button that grows with its label.
  const titleCap = useHeadingCap(title, 28, 138 + 42 * fontScale);
  const back = useBack();
  const [name, setName] = useState(checklist?.name ?? '');
  const [drafts, setDrafts] = useState(() => toDrafts(checklist?.items ?? []));
  const [saved, setSaved] = useState(false);
  const [discarded, setDiscarded] = useState(false);
  const inputs = useRef<Record<number, TextInputInstance | null>>({});

  const items = toItems(drafts);
  const typed = JSON.stringify([name.trim(), items]);
  const [original] = useState(typed);
  const changed = typed !== original;
  const ready = changed && name.trim() !== '' && items.length > 0;
  const hasChecks = checklist?.items.some(({ status }) => status === 'done');

  const [question, loss] = checklist
    ? ['Discard your changes?', 'The list stays as it was.']
    : ['Discard this list?', 'What you typed will be lost.'];
  usePreventRemove(changed && !saved && !discarded, ({ repeat }) =>
    Alert.alert(question, loss, [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          setDiscarded(true);
          repeat();
        },
      },
    ]),
  );

  // Leaving waits for the render that lifts the discard question.
  useEffect(() => {
    if (saved) back();
  }, [saved, back]);

  const save = () => setSaved(onSave(name.trim(), items));

  const askThenSave = () =>
    Alert.alert('Save and start over?', 'Items on this list are checked. Saving your changes clears every check.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Save and start over', style: 'destructive', onPress: save },
    ]);

  const edit = (key: number, text: string) =>
    setDrafts((before) => {
      const after = before.map((draft) => (draft.key === key ? { ...draft, text } : draft));
      const last = after[after.length - 1];
      return last.text === '' ? after : [...after, blank(newKey(after))];
    });

  const editAnswer = (key: number, answer: string) =>
    setDrafts((before) => before.map((draft) => (draft.key === key ? { ...draft, answer } : draft)));

  // Fast typing can send Return before the next row is on screen, so that row takes the focus once it is.
  const returnedFrom = useRef<number | null>(null);
  useEffect(() => {
    if (returnedFrom.current === null) return;
    const next = drafts[drafts.findIndex(({ key }) => key === returnedFrom.current) + 1];
    if (next) inputs.current[next.key]?.focus();
    returnedFrom.current = null;
  }, [drafts]);

  const goToNext = (key: number, { nativeEvent }: TextInputSubmitEditingEvent) => {
    const index = drafts.findIndex((draft) => draft.key === key);
    const next = drafts[index + 1];
    if (next && (next.text === '' || nativeEvent.text === '')) return inputs.current[next.key]?.focus();
    if (nativeEvent.text === '') return;
    returnedFrom.current = key;
    if (next) setDrafts((rows) => [...rows.slice(0, index + 1), blank(newKey(rows)), ...rows.slice(index + 1)]);
  };

  const field = [styles.field, { color: ink }];

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding" enabled={Platform.OS === 'android'}>
      <Screen
        header={
          <View style={styles.header}>
            <RoundButton icon="x" label="Close" onPress={back} />
            <Text accessibilityRole="header" maxFontSizeMultiplier={titleCap} style={[styles.title, { color: ink }]}>
              {title}
            </Text>
            <PillButton
              label="Save"
              filled
              disabled={!ready || saved}
              onPress={hasChecks ? askThenSave : save}
            />
          </View>
        }
      >
        <StorageNotice />
        <View style={[styles.card, { backgroundColor: surface, borderColor: line }]}>
          <TextInput
            accessibilityLabel="List name"
            autoFocus={!checklist}
            placeholder="List name"
            placeholderTextColor={soft}
            returnKeyType="next"
            submitBehavior="submit"
            value={name}
            onChangeText={setName}
            onSubmitEditing={() => inputs.current[drafts[0].key]?.focus()}
            style={[field, styles.name]}
          />
        </View>
        <View style={[styles.card, { backgroundColor: surface, borderColor: line }]}>
          {drafts.map(({ key, text, answer }, index) => (
            <View key={key} style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: line }]}>
              <View style={styles.words}>
                <TextInput
                  ref={(input) => {
                    inputs.current[key] = input;
                  }}
                  accessibilityLabel={`Item ${index + 1}`}
                  multiline
                  placeholder={index === 0 ? 'First item' : 'Next item'}
                  placeholderTextColor={soft}
                  returnKeyType="next"
                  submitBehavior="submit"
                  value={text}
                  onChangeText={(next) => edit(key, next)}
                  onSubmitEditing={(event) => goToNext(key, event)}
                  style={[field, styles.item]}
                />
                <SlideDown open={text.trim() !== ''}>
                  <View style={styles.answer}>
                    <Text style={[styles.say, { color: soft }]}>Say</Text>
                    <TextInput
                      accessibilityLabel={`Answer for item ${index + 1}`}
                      accessibilityHint="The words that check this item by voice. Separate several with commas."
                      autoCapitalize="none"
                      placeholder="check"
                      placeholderTextColor={soft}
                      returnKeyType="done"
                      value={answer}
                      onChangeText={(next) => editAnswer(key, next)}
                      style={[styles.answerField, { color: ink, borderColor: line }]}
                    />
                  </View>
                </SlideDown>
              </View>
              {index < drafts.length - 1 && (
                <RoundButton
                  quiet
                  icon="x"
                  label={`Remove item ${index + 1}`}
                  onPress={() => setDrafts((before) => before.filter((draft) => draft.key !== key))}
                />
              )}
            </View>
          ))}
        </View>
        <Text style={[styles.hint, { color: soft }]}>
          {'"Say" is what checks the item by voice. Leave it empty for "check" or "complete". Use commas between choices. Return on an item adds one below it.'}
        </Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  title: { flex: 1, fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  card: { borderRadius: 34, borderWidth: 1, paddingLeft: 22, paddingRight: 8, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  hint: { fontSize: 18, lineHeight: 25, paddingHorizontal: 22 },
  words: { flex: 1 },
  answer: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 10 },
  say: { fontSize: 18, fontWeight: '600' },
  answerField: { flex: 1, minWidth: 0, minHeight: 48, borderWidth: 1, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 10, fontSize: 18 },
  field: { flex: 1, minHeight: 60, paddingVertical: 16, fontSize: 20 },
  item: { flex: undefined },
  name: { flex: undefined, fontSize: 24, fontWeight: '600' },
});
