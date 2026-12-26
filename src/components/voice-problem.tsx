import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { RoundButton } from '@/components/round-button';
import { VOICE_TEXT_CAP } from '@/constants/layout';
import { useSky } from '@/hooks/use-sky';
import { clearProblem, useVoice } from '@/voice/voice';

const MESSAGES = {
  permission: 'The microphone is off for this app. Turn it on in Settings, then start voice again.',
  offline:
    'Offline speech is not ready. On an iPhone or iPad, open Settings, General, Keyboard, turn on Dictation and download English under Dictation Languages. Then start voice again.',
  audio: 'The sound or microphone stopped. Check the headset, then start voice again.',
  interrupted: 'Voice was stopped by a call, Siri or leaving the app. Start it again when ready.',
  failed: 'Listening failed several times in a row, so voice stopped. Start it again to retry.',
  unsaved: 'That check could not be saved, so it was not made and voice stopped.',
} as const;

export function VoiceProblem() {
  const { ink, surface, alert } = useSky();
  const { problem } = useVoice();
  if (!problem) return null;

  return (
    <View style={[styles.box, { backgroundColor: surface, borderColor: alert }]}>
      <Icon name="circle-alert" color={alert} />
      <Text accessibilityRole="alert" maxFontSizeMultiplier={VOICE_TEXT_CAP} style={[styles.text, { color: ink }]}>
        {MESSAGES[problem]}
      </Text>
      <RoundButton quiet icon="x" label="Dismiss" onPress={clearProblem} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, paddingLeft: 16, borderRadius: 24, borderWidth: 2 },
  text: { flex: 1, fontSize: 18, lineHeight: 25 },
});
