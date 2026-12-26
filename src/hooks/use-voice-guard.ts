import { useEffect } from 'react';
import { AppState } from 'react-native';

import { clearProblem, getVoice, stopVoice } from '@/voice/voice';

// The mic never stays on behind another screen or another app.
export function useVoiceGuard() {
  useEffect(() => {
    clearProblem();
    const watch = AppState.addEventListener('change', (next) => {
      // With no item yet, the permission question is what covers the app on Android.
      if (next === 'background' && getVoice().prompt) stopVoice('interrupted');
    });
    return () => {
      watch.remove();
      stopVoice();
    };
  }, []);
}
