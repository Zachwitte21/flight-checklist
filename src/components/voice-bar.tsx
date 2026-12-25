import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { MicButton } from '@/components/mic-button';
import { PillButton } from '@/components/pill-button';
import { RoundButton } from '@/components/round-button';
import { VOICE_TEXT_CAP } from '@/constants/layout';
import { useSky } from '@/hooks/use-sky';
import { useVoiceGuard } from '@/hooks/use-voice-guard';
import { useChecklists } from '@/storage/store';
import { startVoice, stopVoice, useVoice } from '@/voice/voice';
import type { Script } from '@/voice/voice';

type Props = { script: () => Script };

const PHASES = { off: '', opening: 'Opening the mic', talking: 'Reading', listening: 'Listening', closing: 'Got it' } as const;

export function VoiceBar({ script }: Props) {
  useVoiceGuard();
  const { ink, soft, surface, line } = useSky();
  const router = useRouter();
  const { mic } = useChecklists();
  const { phase, prompt, heard } = useVoice();

  if (phase === 'off') {
    return (
      <View style={styles.row}>
        <PillButton icon="mic" label="Start voice" onPress={() => startVoice(script(), mic)} />
        <MicButton mic={mic} onPress={() => router.push('/mic')} />
      </View>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: surface, borderColor: line }]}>
      <View style={styles.words}>
        <Text maxFontSizeMultiplier={VOICE_TEXT_CAP} style={[styles.phase, { color: ink }]}>{PHASES[phase]}</Text>
        <Text maxFontSizeMultiplier={VOICE_TEXT_CAP} style={[styles.say, { color: ink }]}>{`Say ${prompt?.answers.map((answer) => `"${answer}"`).join(' or ') ?? ''}`}</Text>
        {heard !== '' && <Text maxFontSizeMultiplier={VOICE_TEXT_CAP} style={[styles.say, { color: soft }]}>{`Heard: ${heard}`}</Text>}
      </View>
      <RoundButton icon="x" label="Stop voice" onPress={() => stopVoice()} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, borderRadius: 34, borderWidth: 1, paddingLeft: 22, paddingRight: 12, paddingVertical: 12 },
  words: { flex: 1, gap: 2 },
  phase: { fontSize: 24, fontWeight: '700' },
  say: { fontSize: 18, lineHeight: 25 },
});
