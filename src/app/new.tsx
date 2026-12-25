import { useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextInputInstance } from 'react-native';

import { StorageNotice } from '@/components/notice';
import { PillButton } from '@/components/pill-button';
import { RoundButton } from '@/components/round-button';
import { Screen } from '@/components/screen';
import { useSky } from '@/hooks/use-sky';
import { createChecklist } from '@/storage/store';

type Draft = { key: number; text: string };

export default function NewListScreen() {
  const { ink, soft, surface, line } = useSky();
  const router = useRouter();
  const navigation = useNavigation();
  const [name, setName] = useState('');
  const [drafts, setDrafts] = useState<Draft[]>([{ key: 0, text: '' }]);
  const [saved, setSaved] = useState(false);
  const inputs = useRef<Record<number, TextInputInstance | null>>({});

  const items = drafts.map(({ text }) => text.trim()).filter(Boolean);
  const started = name.trim() !== '' || items.length > 0;
  const ready = name.trim() !== '' && items.length > 0;

  usePreventRemove(started && !saved, ({ data }) =>
    Alert.alert('Discard this list?', 'What you typed will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]),
  );

  // Leaving waits for the render that lifts the discard question.
  useEffect(() => {
    if (saved) router.back();
  }, [saved, router]);

  // An empty row always waits at the end, so there is no "add item" button to reach for.
  const edit = (key: number, text: string) =>
    setDrafts((before) => {
      const after = before.map((draft) => (draft.key === key ? { key, text } : draft));
      const last = after[after.length - 1];
      return last.text === '' ? after : [...after, { key: last.key + 1, text: '' }];
    });

  const field = [styles.field, { color: ink }];

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding" enabled={Platform.OS === 'android'}>
      <Screen
        header={
          <View style={styles.header}>
            <RoundButton icon="x" label="Close" onPress={() => router.back()} />
            <Text accessibilityRole="header" style={[styles.title, { color: ink }]}>
              New list
            </Text>
            <PillButton
              label="Save"
              filled
              disabled={!ready || saved}
              onPress={() => setSaved(createChecklist(name.trim(), items))}
            />
          </View>
        }
      >
        <StorageNotice />
        <View style={[styles.card, { backgroundColor: surface, borderColor: line }]}>
          <TextInput
            accessibilityLabel="List name"
            autoFocus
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
          {drafts.map(({ key, text }, index) => (
            <View key={key} style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: line }]}>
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
                onSubmitEditing={() => inputs.current[drafts[index + 1]?.key]?.focus()}
                style={field}
              />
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
  field: { flex: 1, minHeight: 60, paddingVertical: 16, fontSize: 20 },
  name: { flex: undefined, fontSize: 24, fontWeight: '600' },
});
