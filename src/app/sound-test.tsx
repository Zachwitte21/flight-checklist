import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';
import { Alert, AppState, Platform, Share, StyleSheet, Text, View } from 'react-native';

import { PillButton } from '@/components/pill-button';
import { RoundButton } from '@/components/round-button';
import { Screen } from '@/components/screen';
import { useHeadingCap } from '@/hooks/use-heading-cap';
import { useSky } from '@/hooks/use-sky';
import { reportText, SETUPS, summaryLines } from '@/voice/report';
import type { Setup } from '@/voice/report';
import { chooseSetup, clearResults, getSoundTest, markMissed, markWrong, start, stop, subscribe } from '@/voice/sound-test';

const PROBLEMS = {
  permission: 'The microphone is off for this app. Turn it on in Settings, then start again.',
  offline:
    'Offline speech is not ready. On an iPad, open Settings, General, Keyboard, turn on Dictation and download English under Dictation Languages. Then start again.',
  audio: 'The sound or microphone stopped. Check the headset connection, then start again.',
  interrupted: 'Stopped by a call, Siri or leaving the app. Your results are kept. Start again when ready.',
  failed: 'Listening failed several times in a row. Your results are kept. Start again to retry.',
} as const;

const PHASES = { off: 'Off', talking: 'Talking', opening: 'Opening the mic', listening: 'Listening', closing: 'Got it' } as const;

export default function SoundTestScreen() {
  useKeepAwake();
  const { ink, soft, surface, line, alert } = useSky();
  const titleCap = useHeadingCap('Sound test', 32, 72);
  const router = useRouter();
  const { phase, mode, setup, item, heard, problem, results } = useSyncExternalStore(subscribe, getSoundTest);
  const on = phase !== 'off';

  useEffect(() => {
    const watch = AppState.addEventListener('change', (next) => next === 'background' && stop('interrupted'));
    return () => {
      watch.remove();
      stop();
    };
  }, []);

  const share = () =>
    Share.share({ message: reportText(results, `${Platform.OS} ${Platform.Version}`) }).catch(() =>
      Alert.alert('Could not share', 'The results are still here. Try again.'),
    );

  const askToClear = () =>
    Alert.alert('Clear all results?', 'This cannot be undone.', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearResults },
    ]);

  const text = [styles.text, { color: ink }];
  const card = [styles.card, { backgroundColor: surface, borderColor: line }];

  return (
    <Screen
      header={
        <View style={styles.header}>
          <RoundButton icon="arrow-left" label="Back to lists" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          <Text accessibilityRole="header" maxFontSizeMultiplier={titleCap} style={[styles.title, { color: ink }]}>
            Sound test
          </Text>
        </View>
      }
    >
      {problem && (
        <View accessibilityRole="alert" style={[card, { borderColor: alert, borderWidth: 2 }]}>
          <Text style={text}>{PROBLEMS[problem]}</Text>
        </View>
      )}

      {on ? (
        <>
          <View style={card}>
            <Text accessibilityLiveRegion="polite" style={[styles.phase, { color: ink }]}>
              {PHASES[phase]}
            </Text>
            {mode === 'run' && <Text style={text}>{`Sample item ${item}. Say "check".`}</Text>}
            {mode === 'listen' && <Text style={text}>{'Talk, use the radio, run the engine. Do not say a lone "check".'}</Text>}
            <Text style={[styles.text, { color: soft }]}>{`Last heard: ${heard || 'nothing yet'}`}</Text>
          </View>
          {mode === 'run' && (
            <>
              <PillButton label="It missed my check" onPress={markMissed} />
              <PillButton label="I did not say check" onPress={markWrong} />
            </>
          )}
          <PillButton icon="x" label="Stop" filled onPress={() => stop()} />
        </>
      ) : (
        <>
          <Text style={text}>Turn on airplane mode, then turn Bluetooth back on for the headset. Never run this test while flying alone.</Text>
          {(Object.keys(SETUPS) as Setup[]).map((id) => (
            <PillButton
              key={id}
              icon={id === setup ? 'check' : undefined}
              label={id === setup ? `${SETUPS[id]}, chosen` : SETUPS[id]}
              onPress={() => chooseSetup(id)}
            />
          ))}
          <PillButton icon="play" label="Start check run" filled onPress={() => start('run')} />
          <PillButton icon="play" label="Start listening only" filled onPress={() => start('listen')} />
        </>
      )}

      <View style={card}>
        <Text style={[styles.text, styles.strong, { color: ink }]}>{SETUPS[setup]}</Text>
        {summaryLines(results, setup).map((words) => (
          <Text key={words} style={text}>
            {words}
          </Text>
        ))}
      </View>
      {!on && (
        <>
          <PillButton label="Share results" onPress={share} />
          <PillButton icon="rotate-ccw" label="Clear results" onPress={askToClear} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  title: { flex: 1, fontSize: 32, fontWeight: '700', letterSpacing: -0.7 },
  card: { borderRadius: 34, borderWidth: 1, padding: 22, gap: 8 },
  phase: { fontSize: 36, fontWeight: '700' },
  text: { fontSize: 20, lineHeight: 28 },
  strong: { fontWeight: '700' },
});
