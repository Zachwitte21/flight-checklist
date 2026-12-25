import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Alert, Platform, Share, StyleSheet, Text, View } from 'react-native';

import { MicButton } from '@/components/mic-button';
import { PillButton } from '@/components/pill-button';
import { RoundButton } from '@/components/round-button';
import { Screen } from '@/components/screen';
import { VoiceProblem } from '@/components/voice-problem';
import { useHeadingCap } from '@/hooks/use-heading-cap';
import { useSky } from '@/hooks/use-sky';
import { useVoiceGuard } from '@/hooks/use-voice-guard';
import { useChecklists } from '@/storage/store';
import { MICS } from '@/voice/mic';
import { reportText, summaryLines } from '@/voice/report';
import { clearResults, endSoundTest, markMissed, markWrong, startSoundTest, stopSoundTest, useSoundTest } from '@/voice/sound-test';
import { useVoice } from '@/voice/voice';

const PHASES = { off: 'Off', talking: 'Talking', opening: 'Opening the mic', listening: 'Listening', closing: 'Got it' } as const;

export default function SoundTestScreen() {
  useKeepAwake();
  useVoiceGuard();
  const { ink, soft, surface, line } = useSky();
  const titleCap = useHeadingCap('Sound test', 32, 72);
  const router = useRouter();
  const { mic } = useChecklists();
  const { phase, prompt, heard } = useVoice();
  const { mode, results } = useSoundTest();
  const on = phase !== 'off';

  useEffect(() => {
    if (!on) endSoundTest();
  }, [on]);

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
      <VoiceProblem />
      {on ? (
        <>
          <View style={card}>
            <Text accessibilityLiveRegion="polite" style={[styles.phase, { color: ink }]}>
              {PHASES[phase]}
            </Text>
            {mode === 'run' && <Text style={text}>{`${prompt?.speak ?? 'Starting'}. Say "check".`}</Text>}
            {mode === 'listen' && <Text style={text}>{'Talk, use the radio, run the engine. Do not say a lone "check".'}</Text>}
            <Text style={[styles.text, { color: soft }]}>{`Last heard: ${heard || 'nothing yet'}`}</Text>
          </View>
          {mode === 'run' && (
            <>
              <PillButton label="It missed my check" onPress={markMissed} />
              <PillButton label="I did not say check" onPress={markWrong} />
            </>
          )}
          <PillButton icon="x" label="Stop" filled onPress={stopSoundTest} />
        </>
      ) : (
        <>
          <Text style={text}>Turn on airplane mode, then turn Bluetooth back on for the headset. Never run this test while flying alone.</Text>
          <MicButton mic={mic} onPress={() => router.push('/mic')} />
          <PillButton icon="play" label="Start check run" filled onPress={() => startSoundTest('run', mic)} />
          <PillButton icon="play" label="Start listening only" filled onPress={() => startSoundTest('listen', mic)} />
        </>
      )}

      <View style={card}>
        <Text style={[styles.text, styles.strong, { color: ink }]}>{MICS[mic].label}</Text>
        {summaryLines(results, mic).map((words) => (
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
