import { requireOptionalNativeModule } from 'expo';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

type AudioDevices = {
  hasHeadset: () => boolean;
  addListener: (event: 'change', listener: () => void) => { remove: () => void };
};

// Only iPhone and iPad have it (modules/audio-devices). The mic choice does nothing on Android.
const devices = requireOptionalNativeModule<AudioDevices>('AudioDevices');

const hasHeadset = () => devices?.hasHeadset() ?? false;

function subscribe(listener: () => void) {
  const change = devices?.addListener('change', listener);
  // A headset can come or go while the app is suspended.
  const app = AppState.addEventListener('change', listener);
  return () => {
    change?.remove();
    app.remove();
  };
}

// True while a headset, earbuds or a Bluetooth speaker is connected.
export const useHeadset = () => useSyncExternalStore(subscribe, hasHeadset);
